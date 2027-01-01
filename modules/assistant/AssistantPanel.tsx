"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, FileText, History, SendHorizontal, Square, SquarePen, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import AssistantCard from "./AssistantCard";
import AssistantHistory from "./AssistantHistory";
import AttachMenu from "./AttachMenu";
import type { FileRules } from "./api";
import type { useAssistantChat } from "./use-assistant-chat";

type Props = {
  chat: ReturnType<typeof useAssistantChat>;
  remainingToday: number;
  fileRules: FileRules | null;
  onClose: () => void;
};

const TOOL_LABELS = {
  search_employees: "toolEmployees",
  get_attendance: "toolAttendance",
  get_leaves: "toolLeaves",
  search_projects: "toolProjects",
  search_tasks: "toolTasks",
  search_client_requests: "toolClientRequests",
  request_leave: "toolPrepare",
  change_record: "toolPrepare",
  read_files: "toolReadFiles",
  understand_files: "toolUnderstandFiles",
  fill_profiles: "toolPrepare",
} as const;

const EXAMPLES = ["exampleAbsent", "exampleLate", "exampleLeaves"] as const;

/** The model answers one question at a time, so a busy minute can make anyone wait. */
const SLOW_AFTER_MS = 12_000;

const ICON_BUTTON =
  "flex size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground";

export default function AssistantPanel({ chat, remainingToday, fileRules, onClose }: Props) {
  const t = useTranslations("Assistant");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileProblem, setFileProblem] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [slow, setSlow] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const { messages, busy, tool, problem } = chat;
  const lastText = messages.at(-1)?.text;
  const waiting = busy && (tool !== null || messages.at(-1)?.role === "user");

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [waiting]);

  useEffect(() => {
    if (!showHistory) input.current?.focus();
  }, [showHistory]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, lastText, waiting, problem]);

  function submit(question: string) {
    const trimmed = question.trim();
    if ((!trimmed && files.length === 0) || busy) return;
    setText("");
    setFiles([]);
    setFileProblem(null);
    void chat.send(trimmed, files);
  }

  function attach(picked: File[], rules: FileRules) {
    const isKnown = (file: File) => rules.extensions.includes(file.name.split(".").at(-1)!.toLowerCase());
    const isSmall = (file: File) => file.size <= rules.max_kilobytes * 1024;
    // A folder has hidden files that nobody meant to send.
    const shown = picked.filter((file) => !file.name.startsWith("."));
    const usable = shown.filter((file) => isKnown(file) && isSmall(file));
    const names = (left: File[]) => left.map((file) => file.name).join("، ");
    const problems = [
      shown.some((file) => !isKnown(file)) && t("fileUnknown", { names: names(shown.filter((file) => !isKnown(file))) }),
      shown.some((file) => !isSmall(file)) &&
        t("fileTooBig", { names: names(shown.filter((file) => !isSmall(file))), size: Math.floor(rules.max_kilobytes / 1024) }),
      files.length + usable.length > rules.max && t("tooManyFiles", { max: rules.max }),
    ];
    setFiles([...files, ...usable].slice(0, rules.max));
    setFileProblem(problems.filter(Boolean).join(" ") || null);
    input.current?.focus();
  }

  return (
    <section
      role="dialog"
      aria-label={t("title")}
      // An open menu takes the key for itself.
      onKeyDown={(event) => event.key === "Escape" && !event.defaultPrevented && onClose()}
      className="fixed bottom-4 end-4 z-50 flex h-[min(720px,calc(100dvh-5.5rem))] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl"
    >
      <header className="flex items-center gap-1 border-b border-border p-2 ps-4">
        <h2 className="flex-1 text-base font-semibold">
          {showHistory ? t("history") : t("title")}
        </h2>
        {showHistory ? (
          <button type="button" className={ICON_BUTTON} aria-label={t("back")} onClick={() => setShowHistory(false)}>
            <ArrowRight className="size-5 ltr:rotate-180" />
          </button>
        ) : (
          <>
            {messages.length > 0 && (
              <button type="button" className={ICON_BUTTON} aria-label={t("newChat")} title={t("newChat")} onClick={chat.reset}>
                <SquarePen className="size-5" />
              </button>
            )}
            <button type="button" className={ICON_BUTTON} aria-label={t("history")} title={t("history")} onClick={() => setShowHistory(true)}>
              <History className="size-5" />
            </button>
          </>
        )}
        <button type="button" className={ICON_BUTTON} aria-label={t("close")} onClick={onClose}>
          <X className="size-5" />
        </button>
      </header>

      {showHistory ? (
        <AssistantHistory
          currentId={chat.conversationId}
          onOpen={async (id) => {
            await chat.openConversation(id);
            setShowHistory(false);
          }}
          onDeleted={(id) => id === chat.conversationId && chat.reset()}
        />
      ) : (
        <>
          <div className="flex-1 overflow-y-auto p-4" aria-live="polite" aria-busy={busy}>
            {messages.length === 0 ? (
              <div className="space-y-5">
                <p className="text-sm leading-7 text-muted-foreground">{t("intro")}</p>
                {fileRules && <p className="text-sm leading-7 text-muted-foreground">{t("introFiles")}</p>}
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">{t("tryAsking")}</h3>
                  {EXAMPLES.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => submit(t(example))}
                      className="block min-h-11 w-full rounded-xl border border-border px-4 text-start text-sm hover:bg-muted"
                    >
                      {t(example)}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ol className="space-y-5">
                {messages.map((message) => (
                  <li key={message.id} className={message.role === "user" ? "flex justify-end" : ""}>
                    <span className="sr-only">{message.role === "user" ? t("you") : t("title")}</span>
                    <p
                      dir="auto"
                      className={`whitespace-pre-wrap break-words text-sm leading-7 ${
                        message.role === "user" ? "max-w-[85%] rounded-2xl bg-muted px-4 py-2" : ""
                      }`}
                    >
                      {[message.text, message.files?.length && t("filesSent", { names: message.files.join("، ") })].filter(Boolean).join("\n")}
                    </p>
                    {message.card && (
                      <div className="mt-3">
                        <AssistantCard card={message.card} onChange={chat.updateCard} />
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            )}
            {waiting && (
              <p className="mt-5 animate-pulse text-sm text-muted-foreground motion-reduce:animate-none">
                {tool ? t(TOOL_LABELS[tool as keyof typeof TOOL_LABELS] ?? "toolOther") : slow ? t("stillThinking") : t("thinking")}
              </p>
            )}
            {problem && (
              <div role="alert" className="mt-5 space-y-2 text-sm">
                <p className={problem.kind === "failed" ? "text-destructive" : "text-muted-foreground"}>
                  {problem.kind === "limit" ? problem.message : t(problem.kind)}
                </p>
                {problem.kind !== "limit" && (
                  <Button variant="outline" size="sm" onClick={chat.retry}>
                    {t("retry")}
                  </Button>
                )}
              </div>
            )}
            <div ref={end} />
          </div>

          <form
            className="border-t border-border p-3"
            onSubmit={(event) => {
              event.preventDefault();
              submit(text);
            }}
          >
            {files.length > 0 && (
              <ul aria-label={t("attached")} className="mb-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                {files.map((file, at) => (
                  <li key={`${at}-${file.name}`} className="flex max-w-full items-center gap-1.5 rounded-xl bg-muted ps-3 text-xs">
                    <FileText className="size-4 shrink-0 text-muted-foreground" />
                    <bdi className="truncate">{file.name}</bdi>
                    <button
                      type="button"
                      aria-label={t("removeFile", { name: file.name })}
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
                      onClick={() => setFiles(files.filter((_, other) => other !== at))}
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {fileProblem && (
              <p role="alert" className="mb-2 max-h-20 overflow-y-auto break-words px-1 text-xs leading-5 text-destructive">
                {fileProblem}
              </p>
            )}
            <div className="flex items-end gap-2 rounded-2xl border border-input p-1.5 focus-within:ring-2 focus-within:ring-ring">
              {fileRules && <AttachMenu extensions={fileRules.extensions} disabled={busy} onPick={(picked) => attach(picked, fileRules)} />}
              <textarea
                ref={input}
                value={text}
                rows={1}
                maxLength={2000}
                dir="auto"
                aria-label={t("inputLabel")}
                placeholder={t("placeholder")}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    submit(text);
                  }
                }}
                className="field-sizing-content max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2.5 py-2 text-sm leading-6 outline-none"
              />
              {busy ? (
                <Button type="button" size="icon" variant="outline" className="size-10 rounded-xl" aria-label={t("stop")} onClick={chat.stop}>
                  <Square className="size-4" />
                </Button>
              ) : (
                <Button type="submit" size="icon" className="size-10 rounded-xl" aria-label={t("send")} disabled={!text.trim() && files.length === 0}>
                  <SendHorizontal className="size-4 rtl:-scale-x-100" />
                </Button>
              )}
            </div>
            <p className="flex flex-wrap justify-between gap-x-3 px-1 pt-2 text-xs text-muted-foreground">
              <span>{t("canBeWrong")}</span>
              <span>{t("remaining", { count: remainingToday })}</span>
            </p>
          </form>
        </>
      )}
    </section>
  );
}
