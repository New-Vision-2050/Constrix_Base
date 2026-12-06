"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Ban,
  ChevronLeft,
  FileText,
  Loader2,
  Mic,
  MoreHorizontal,
  Paperclip,
  Pause,
  Pencil,
  Play,
  Reply,
  Send,
  Smile,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatDuration, formatNumber } from "../utils/format";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import {
  useDeleteMessage,
  useEditMessage,
  useGroupMentions,
  useGroupMessages,
  useMarkGroupRead,
  useSendMessage,
} from "./hooks";
import { formatChatTime, isSameDay, isToday } from "./time";
import type { ChatAttachment, ChatGroup, ChatMessage, ChatSender } from "./types";

const EMOJIS = ["😀", "😂", "❤️", "👍", "🙏", "🔥", "🎉", "✅"];
const IMAGE_LIMIT = 10 * 1024 * 1024;
const FILE_LIMIT = 20 * 1024 * 1024;

function previewKind(
  type: string | undefined,
  labels: { image: string; voice: string; file: string },
) {
  if (type === "image") return labels.image;
  if (type === "voice") return labels.voice;
  if (type === "file") return labels.file;
  return "";
}

const AUDIO_NAME = /\.(m4a|aac|mp3|ogg|wav|webm|caf|mp4)$/i;

function isVoiceAttachment(messageType: string, attachment: ChatAttachment) {
  if (messageType === "voice" || attachment.type === "voice") return true;
  const mime = attachment.mime_type ?? "";
  if (mime.startsWith("audio/")) return true;
  if (mime === "video/webm") return true;
  return AUDIO_NAME.test(attachment.name ?? "");
}

function voiceClock(value: string | number | null | undefined) {
  if (typeof value === "number" || (typeof value === "string" && /^\d+(\.\d+)?$/.test(value))) {
    return formatDuration(Number(value));
  }
  if (typeof value === "string" && value.includes(":")) return value;
  return "";
}

/** One voice plays at a time. A second tap pauses it, and it never leaves the chat. */
let activeVoice: HTMLAudioElement | null = null;

function VoicePlayer({
  src,
  duration,
  mine,
}: {
  src: string;
  duration?: string | number | null;
  mine: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState(voiceClock(duration));

  useEffect(() => {
    const audio = new Audio(src);
    audio.preload = "metadata";
    audioRef.current = audio;

    const onTime = () => {
      if (audio.duration) setProgress(audio.currentTime / audio.duration);
    };
    const onMeta = () => {
      if (!voiceClock(duration) && Number.isFinite(audio.duration)) {
        setLabel(formatDuration(audio.duration));
      }
    };
    const onEnd = () => {
      setPlaying(false);
      setProgress(0);
      if (activeVoice === audio) activeVoice = null;
    };
    const onPause = () => setPlaying(false);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("ended", onEnd);
    audio.addEventListener("pause", onPause);
    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("pause", onPause);
      if (activeVoice === audio) activeVoice = null;
    };
  }, [src, duration]);

  async function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    if (activeVoice && activeVoice !== audio) {
      activeVoice.pause();
    }
    activeVoice = audio;
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      try {
        const response = await fetch(src);
        const blob = await response.blob();
        const type =
          blob.type.startsWith("audio/") || blob.type.startsWith("video/")
            ? blob.type
            : "audio/mp4";
        audio.src = URL.createObjectURL(new Blob([await blob.arrayBuffer()], { type }));
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex w-44 items-center gap-2 text-start"
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          mine ? "bg-white/20" : "bg-primary text-white",
        )}
      >
        {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={cn("h-1 overflow-hidden rounded-full", mine ? "bg-white/30" : "bg-primary/20")}>
          <span
            className={cn("block h-full", mine ? "bg-white" : "bg-primary")}
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </span>
        <span className={cn("text-[11px]", mine ? "text-white/80" : "text-muted-foreground")}>
          {label || "0:00"}
        </span>
      </span>
    </button>
  );
}

function AttachmentView({
  attachment,
  mine,
  messageType,
  duration,
}: {
  attachment: ChatAttachment;
  mine: boolean;
  messageType: string;
  duration?: string | number | null;
}) {
  if (isVoiceAttachment(messageType, attachment)) {
    return <VoicePlayer src={attachment.url} duration={duration} mine={mine} />;
  }

  if (attachment.type === "image" || attachment.mime_type?.startsWith("image/")) {
    return (
      <a href={attachment.url} target="_blank" rel="noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={attachment.url}
          alt={attachment.name || ""}
          className="max-h-52 w-full rounded-xl object-cover"
        />
      </a>
    );
  }

  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs underline",
        mine ? "bg-white/15" : "bg-muted",
      )}
    >
      <FileText className="size-4 shrink-0" />
      <span className="truncate">{attachment.name || attachment.url}</span>
    </a>
  );
}

export default function GroupChatView({
  forumId,
  group,
  userId,
  onBack,
}: {
  forumId: string;
  group: ChatGroup;
  userId: string;
  onBack: () => void;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const scroller = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordingStream = useRef<MediaStream | null>(null);
  const loadingOlder = useRef(false);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const stickToBottom = useRef(true);
  const didInitialScroll = useRef(false);
  const preserveHeight = useRef<number | null>(null);

  const [text, setText] = useState("");
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [pickedMentions, setPickedMentions] = useState<ChatSender[]>([]);
  const [recording, setRecording] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ChatMessage | null>(null);

  const messagesQuery = useGroupMessages(forumId, group.id);
  const send = useSendMessage(forumId, group.id);
  const editMessage = useEditMessage(forumId, group.id);
  const removeMessage = useDeleteMessage(forumId, group.id);
  const markRead = useMarkGroupRead(forumId, group.id);
  const canSend = group.access?.can_send !== false && !group.is_locked;
  const mentionPeople = useGroupMentions(group.id, canSend);
  const allowed = new Set(
    group.access?.allowed_message_types ?? ["text", "image", "voice", "file"],
  );
  // Group settings are the source of truth when the access list omitted a type.
  if (group.allow_images) allowed.add("image");
  if (group.allow_voice) allowed.add("voice");
  if (group.allow_files) allowed.add("file");

  const messages = useMemo(
    () =>
      [...(messagesQuery.data?.pages ?? [])]
        .reverse()
        .flatMap((page) => page.items),
    [messagesQuery.data],
  );

  useEffect(() => {
    didInitialScroll.current = false;
    markRead.mutate();
    // Reset the unread badge when this chat opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forumId, group.id]);

  useEffect(() => {
    return () => {
      const active = recorder.current;
      if (active && active.state !== "inactive") {
        active.onstop = null;
        active.stop();
      }
      recordingStream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (preserveHeight.current != null) {
      el.scrollTop = el.scrollHeight - preserveHeight.current;
      preserveHeight.current = null;
      return;
    }
    if (!didInitialScroll.current && messages.length > 0) {
      el.scrollTop = el.scrollHeight;
      didInitialScroll.current = true;
      return;
    }
    if (stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  function onScroll() {
    const el = scroller.current;
    if (!el) return;
    stickToBottom.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (
      el.scrollTop < 48 &&
      messagesQuery.hasNextPage &&
      !messagesQuery.isFetchingNextPage &&
      !loadingOlder.current
    ) {
      loadingOlder.current = true;
      preserveHeight.current = el.scrollHeight;
      messagesQuery.fetchNextPage().finally(() => {
        loadingOlder.current = false;
      });
    }
  }

  function failSend() {
    toast.error(t("chat.sendFailed"));
  }

  function clearComposerAction() {
    setReplyTo(null);
    setEditing(null);
  }

  function beginReply(message: ChatMessage) {
    setEditing(null);
    setReplyTo(message);
    setText("");
  }

  function beginEdit(message: ChatMessage) {
    setReplyTo(null);
    setEditing(message);
    setText(message.body ?? "");
    setPickedMentions(message.mentions ?? []);
    setMentionQuery(null);
  }

  const suggestions = useMemo(() => {
    if (mentionQuery === null) return [];
    const query = mentionQuery.trim().toLocaleLowerCase();
    return (mentionPeople.data ?? [])
      .filter((person) => person.name.toLocaleLowerCase().includes(query))
      .slice(0, 8);
  }, [mentionQuery, mentionPeople.data]);

  function mentionIdsIn(body: string) {
    return pickedMentions
      .filter((person) => body.includes(`@${person.name}`))
      .map((person) => person.id);
  }

  function onComposerChange(value: string, cursor: number) {
    setText(value);
    const before = value.slice(0, cursor);
    const match = before.match(/(^|\s)@([^\n@]*)$/);
    setMentionQuery(match ? match[2] : null);
    setMentionIndex(0);
  }

  function chooseMention(person: ChatSender) {
    const cursor = composerRef.current?.selectionStart ?? text.length;
    const before = text.slice(0, cursor);
    const after = text.slice(cursor);
    const nextBefore = before.replace(/@([^\n@]*)$/, `@${person.name} `);
    setText(nextBefore + after);
    setPickedMentions((current) =>
      current.some((item) => item.id === person.id) ? current : [...current, person],
    );
    setMentionQuery(null);
    requestAnimationFrame(() => {
      const field = composerRef.current;
      if (!field) return;
      field.focus();
      field.setSelectionRange(nextBefore.length, nextBefore.length);
    });
  }

  function jumpTo(messageId: string) {
    document
      .getElementById(`chat-message-${messageId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function submitText() {
    const body = text.trim();
    if (!body || send.isPending || editMessage.isPending) return;
    if (editing) {
      editMessage.mutate(
        { messageId: editing.id, body, mentions: mentionIdsIn(body) },
        {
          onSuccess: () => {
            setText("");
            setEditing(null);
            setPickedMentions([]);
          },
          onError: () => toast.error(t("chat.editFailed")),
        },
      );
      return;
    }
    stickToBottom.current = true;
    send.mutate(
      { type: "text", body, reply_to_id: replyTo?.id, mentions: mentionIdsIn(body) },
      {
        onSuccess: () => {
          setText("");
          setReplyTo(null);
          setPickedMentions([]);
          setMentionQuery(null);
        },
        onError: failSend,
      },
    );
  }

  function submitFile(file: File) {
    const isImage = file.type.startsWith("image/");
    const isAudio = file.type.startsWith("audio/");
    if (isImage && !allowed.has("image")) return;
    if (!isImage && !isAudio && !allowed.has("file")) return;
    if (isImage && file.size > IMAGE_LIMIT) {
      toast.error(t("chat.fileTooLarge"));
      return;
    }
    if (!isImage && file.size > FILE_LIMIT) {
      toast.error(t("chat.fileTooLarge"));
      return;
    }
    const caption = editing ? "" : text.trim();
    stickToBottom.current = true;
    const replyId = editing ? undefined : replyTo?.id;
    if (isImage) {
      send.mutate(
        { type: "image", attachment: file, body: caption || undefined, reply_to_id: replyId },
        { onSuccess: () => { setText(""); setReplyTo(null); }, onError: failSend },
      );
      return;
    }
    send.mutate(
      { type: "file", attachment: file, body: caption || undefined, reply_to_id: replyId },
      { onSuccess: () => { setText(""); setReplyTo(null); }, onError: failSend },
    );
  }

  async function toggleRecording() {
    if (!allowed.has("voice") || send.isPending) return;
    const active = recorder.current;
    if (active && active.state === "recording") {
      active.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      chunks.current = [];
      startedAt.current = Date.now();
      rec.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.current.push(event.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunks.current, { type: mime });
        if (blob.size === 0) return;
        if (blob.size > FILE_LIMIT) {
          toast.error(t("chat.fileTooLarge"));
          return;
        }
        const extension = mime.includes("webm") ? "webm" : "m4a";
        const file = new File([blob], `voice.${extension}`, { type: mime });
        const seconds = Math.max(
          1,
          Math.round((Date.now() - startedAt.current) / 1000),
        );
        stickToBottom.current = true;
        send.mutate(
          {
            type: "voice",
            attachment: file,
            duration_seconds: formatDuration(seconds) || "0:01",
            reply_to_id: editing ? undefined : replyTo?.id,
          },
          {
            onSuccess: () => setReplyTo(null),
            onError: failSend,
          },
        );
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
    } catch {
      toast.error(t("chat.micDenied"));
    }
  }

  const showName = group.show_name_in_chat !== false;

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white">
          <Users className="size-4" />
        </span>
        <div className="min-w-0 flex-1 text-start">
          <h2 className="truncate text-base font-bold">{group.name}</h2>
          <p className="text-xs text-muted-foreground">
            {t("chat.membersCount", {
              count: formatNumber(group.members_count ?? 0, locale),
            })}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          aria-label={t("chat.back")}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
        >
          <ChevronLeft className="size-5 ltr:rotate-180" />
        </button>
      </header>

      <div
        ref={scroller}
        onScroll={onScroll}
        className="flex flex-1 flex-col gap-2 overflow-y-auto bg-muted/30 px-3 py-3"
      >
        {messagesQuery.isLoading && (
          <div className="flex flex-1 items-center justify-center text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}
        {messagesQuery.isError && !messagesQuery.isLoading && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
            <p>{t("chat.loadFailed")}</p>
            <button
              type="button"
              onClick={() => messagesQuery.refetch()}
              className="font-medium text-primary"
            >
              {t("chat.retry")}
            </button>
          </div>
        )}
        {!messagesQuery.isLoading && !messagesQuery.isError && messages.length === 0 && (
          <p className="m-auto text-sm text-muted-foreground">{t("chat.noMessages")}</p>
        )}

        {messages.map((message, index) => {
          const previous = messages[index - 1];
          const showDay =
            !previous || !isSameDay(previous.created_at, message.created_at);
          return (
            <div key={message.id} className="flex flex-col gap-2">
              {showDay && (
                <span className="mx-auto rounded-full bg-background px-3 py-1 text-[11px] text-muted-foreground">
                  {isToday(message.created_at)
                    ? t("chat.today")
                    : formatChatTime(message.created_at, locale)}
                </span>
              )}
              <MessageBubble
                message={message}
                mine={message.sender?.id === userId}
                showName={showName}
                locale={locale}
                canReply={canSend}
                onReply={beginReply}
                onEdit={beginEdit}
                onDelete={setPendingDelete}
                onJump={jumpTo}
              />
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={t("chat.deleteTitle")}
        body={t("chat.deleteBody")}
        confirmLabel={t("chat.delete")}
        destructive
        loading={removeMessage.isPending}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          removeMessage.mutate(pendingDelete.id, {
            onSuccess: () => setPendingDelete(null),
            onError: () => toast.error(t("chat.deleteFailed")),
          });
        }}
      />

      {canSend ? (
        <div className="relative border-t border-border bg-background p-2">
          {(replyTo || editing) && (
            <div className="mb-2 flex items-center gap-2 rounded-xl border-s-2 border-primary bg-primary/5 px-3 py-2">
              <div className="min-w-0 flex-1 text-start">
                <p className="text-xs font-semibold text-primary">
                  {editing
                    ? t("chat.editing")
                    : t("chat.replyingTo", {
                        name: replyTo?.sender?.name || "",
                      })}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {editing ? editing.body : quoteText(replyTo, t)}
                </p>
              </div>
              <button
                type="button"
                aria-label={t("chat.cancel")}
                onClick={() => {
                  clearComposerAction();
                  if (editing) setText("");
                }}
                className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
              >
                <X className="size-4" />
              </button>
            </div>
          )}
          {emojiOpen && (
            <div className="absolute bottom-16 start-14 z-10 flex gap-1 rounded-xl border border-border bg-background p-2 shadow-md">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="rounded-md px-1 text-lg hover:bg-accent"
                  onClick={() => {
                    setText((current) => current + emoji);
                    setEmojiOpen(false);
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-end gap-2">
            {(allowed.has("image") || allowed.has("file")) && (
              <label
                aria-label={t("chat.file")}
                className="flex size-10 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
              >
                {send.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Paperclip className="size-4" />
                )}
                <input
                  ref={fileRef}
                  type="file"
                  className="sr-only"
                  accept={
                    allowed.has("file")
                      ? undefined
                      : "image/*"
                  }
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) submitFile(file);
                  }}
                />
              </label>
            )}
            <div className="relative min-w-0 flex-1">
              {mentionQuery !== null && (
                <div className="absolute bottom-full z-20 mb-2 max-h-52 w-full overflow-y-auto rounded-xl border border-border bg-background py-1 shadow-md">
                  {suggestions.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-muted-foreground">{t("chat.noMentions")}</p>
                  ) : (
                    suggestions.map((person, index) => (
                      <button
                        key={person.id}
                        type="button"
                        onMouseDown={(event) => {
                          event.preventDefault();
                          chooseMention(person);
                        }}
                        className={cn(
                          "block w-full px-3 py-2 text-start text-sm",
                          index === mentionIndex ? "bg-primary/10 text-primary" : "hover:bg-accent",
                        )}
                      >
                        {person.name}
                      </button>
                    ))
                  )}
                </div>
              )}
            <textarea
              ref={composerRef}
              value={recording ? "" : text}
              readOnly={recording}
              rows={1}
              placeholder={recording ? t("chat.recording") : t("chat.writeMessage")}
              onChange={(event) => onComposerChange(event.target.value, event.target.selectionStart)}
              onKeyDown={(event) => {
                if (mentionQuery !== null && suggestions.length > 0) {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setMentionIndex((current) => (current + 1) % suggestions.length);
                    return;
                  }
                  if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setMentionIndex((current) => (current - 1 + suggestions.length) % suggestions.length);
                    return;
                  }
                  if (event.key === "Enter" || event.key === "Tab") {
                    event.preventDefault();
                    const person = suggestions[mentionIndex] ?? suggestions[0];
                    if (person) chooseMention(person);
                    return;
                  }
                  if (event.key === "Escape") {
                    event.preventDefault();
                    setMentionQuery(null);
                    return;
                  }
                }
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submitText();
                }
              }}
              className="max-h-24 min-h-10 w-full resize-none rounded-2xl border border-border bg-sidebar px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
            />
            </div>
            <button
              type="button"
              aria-label="emoji"
              onClick={() => setEmojiOpen((open) => !open)}
              className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
            >
              <Smile className="size-4" />
            </button>
            {text.trim() ? (
              <button
                type="button"
                onClick={submitText}
                disabled={send.isPending}
                className="flex size-10 items-center justify-center rounded-full bg-primary text-white disabled:opacity-60"
              >
                {send.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4 rtl:rotate-180" />
                )}
              </button>
            ) : (
              allowed.has("voice") && (
                <button
                  type="button"
                  onClick={toggleRecording}
                  aria-label={t("chat.voice")}
                  className={cn(
                    "flex size-10 items-center justify-center rounded-full text-white",
                    recording ? "bg-destructive" : "bg-primary",
                  )}
                >
                  <Mic className="size-4" />
                </button>
              )
            )}
          </div>
        </div>
      ) : (
        <p className="border-t border-border px-4 py-3 text-center text-xs text-muted-foreground">
          {t("chat.readOnly")}
        </p>
      )}
    </div>
  );
}

function quoteText(
  message: ChatMessage | null,
  t: ReturnType<typeof useTranslations>,
) {
  if (!message) return "";
  if (message.is_deleted || message.deleted_at || message.type === "deleted") {
    return t("chat.deleted");
  }
  if (message.reply_to?.is_deleted) return t("chat.deleted");
  if (message.body) return message.body;
  return previewKind(message.type, {
    image: t("chat.image"),
    voice: t("chat.voice"),
    file: t("chat.file"),
  });
}

function MentionText({
  body,
  mentions,
  mine,
}: {
  body: string;
  mentions?: ChatSender[];
  mine: boolean;
}) {
  const names = (mentions ?? [])
    .map((person) => person.name)
    .filter(Boolean)
    .sort((left, right) => right.length - left.length);
  if (names.length === 0) {
    return <p className="whitespace-pre-wrap break-words">{body}</p>;
  }
  const pattern = new RegExp(
    `(${names.map((name) => `@${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).join("|")})`,
    "g",
  );
  const parts = body.split(pattern);
  return (
    <p className="whitespace-pre-wrap break-words">
      {parts.map((part, index) =>
        names.some((name) => part === `@${name}`) ? (
          <span
            key={index}
            className={mine ? "font-semibold underline" : "font-semibold text-primary"}
          >
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </p>
  );
}

function isRemoved(message: ChatMessage) {
  return Boolean(message.is_deleted || message.deleted_at || message.type === "deleted");
}

function MessageBubble({
  message,
  mine,
  showName,
  locale,
  canReply,
  onReply,
  onEdit,
  onDelete,
  onJump,
}: {
  message: ChatMessage;
  mine: boolean;
  showName: boolean;
  locale: string;
  canReply: boolean;
  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
  onJump: (messageId: string) => void;
}) {
  const t = useTranslations("Forums");
  const [menuOpen, setMenuOpen] = useState(false);
  const removed = isRemoved(message);
  const attachments = message.attachments ?? [];
  const fallback = previewKind(message.type, {
    image: t("chat.image"),
    voice: t("chat.voice"),
    file: t("chat.file"),
  });
  const canEdit = mine && !removed && message.type === "text";
  const canDelete = mine && !removed;
  const showMenu = !removed && (canReply || canEdit || canDelete);

  return (
    <div
      id={`chat-message-${message.id}`}
      className={cn("group flex w-full items-center gap-1", mine ? "justify-end" : "justify-start")}
    >
      {mine && showMenu && (
        <MessageMenu
          open={menuOpen}
          onToggle={() => setMenuOpen((open) => !open)}
          onClose={() => setMenuOpen(false)}
          canReply={canReply}
          canEdit={canEdit}
          canDelete={canDelete}
          align="end"
          onReply={() => onReply(message)}
          onEdit={() => onEdit(message)}
          onDelete={() => onDelete(message)}
        />
      )}
      <div
        className={cn(
          "flex max-w-[80%] flex-col gap-1 rounded-2xl px-3 py-2 text-sm",
          removed
            ? "rounded-md border border-dashed border-border bg-background text-muted-foreground"
            : mine
              ? "rounded-ee-md bg-primary text-white"
              : "rounded-es-md border border-border bg-background text-foreground",
        )}
      >
        {!mine && showName && message.sender?.name && !removed && (
          <span className="text-xs font-semibold text-primary">
            {message.sender.name}
          </span>
        )}
        {message.reply_to && !removed && (
          <button
            type="button"
            onClick={() => onJump(message.reply_to!.id)}
            className={cn(
              "rounded-lg border-s-2 px-2 py-1 text-start",
              mine ? "border-white/80 bg-white/15" : "border-primary bg-primary/10",
            )}
          >
            <span className={cn("block text-xs font-semibold", mine ? "text-white" : "text-primary")}>
              {message.reply_to.sender?.name}
            </span>
            <span className={cn("block truncate text-xs", mine ? "text-white/80" : "text-muted-foreground")}>
              {message.reply_to.is_deleted ? t("chat.deleted") : message.reply_to.preview}
            </span>
          </button>
        )}
        {removed ? (
          <p className="flex items-center gap-1 italic">
            <Ban className="size-3.5" />
            {t("chat.deleted")}
          </p>
        ) : (
          <>
            {attachments.map((attachment) => (
              <AttachmentView
                key={attachment.id}
                attachment={attachment}
                mine={mine}
                messageType={message.type}
                duration={message.duration_seconds}
              />
            ))}
            {message.body && message.type !== "voice" && (
              <MentionText body={message.body} mentions={message.mentions} mine={mine} />
            )}
            {!message.body && attachments.length === 0 && fallback && (
              <p>{fallback}</p>
            )}
          </>
        )}
        <span
          className={cn(
            "text-[10px]",
            removed || !mine ? "text-muted-foreground" : "text-white/70",
          )}
        >
          {message.edited_at && !removed ? `${t("chat.edited")} · ` : ""}
          {formatChatTime(message.created_at, locale)}
        </span>
      </div>
      {!mine && showMenu && (
        <MessageMenu
          open={menuOpen}
          onToggle={() => setMenuOpen((open) => !open)}
          onClose={() => setMenuOpen(false)}
          canReply={canReply}
          canEdit={false}
          canDelete={false}
          align="start"
          onReply={() => onReply(message)}
          onEdit={() => onEdit(message)}
          onDelete={() => onDelete(message)}
        />
      )}
    </div>
  );
}

function MessageMenu({
  open,
  onToggle,
  onClose,
  canReply,
  canEdit,
  canDelete,
  align,
  onReply,
  onEdit,
  onDelete,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  canReply: boolean;
  canEdit: boolean;
  canDelete: boolean;
  align: "start" | "end";
  onReply: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("Forums");

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={t("chat.reply")}
        onClick={onToggle}
        className="flex size-7 items-center justify-center rounded-full text-muted-foreground opacity-80 hover:bg-accent md:opacity-0 md:group-hover:opacity-100"
      >
        <MoreHorizontal className="size-4" />
      </button>
      {open && (
        <div
          className={cn(
            "absolute bottom-8 z-10 flex min-w-32 flex-col rounded-xl border border-border bg-background py-1 text-sm shadow-md",
            align === "end" ? "end-0" : "start-0",
          )}
        >
          {canReply && (
            <MenuItem
              icon={<Reply className="size-3.5" />}
              label={t("chat.reply")}
              onClick={() => {
                onClose();
                onReply();
              }}
            />
          )}
          {canEdit && (
            <MenuItem
              icon={<Pencil className="size-3.5" />}
              label={t("chat.edit")}
              onClick={() => {
                onClose();
                onEdit();
              }}
            />
          )}
          {canDelete && (
            <MenuItem
              icon={<Trash2 className="size-3.5" />}
              label={t("chat.delete")}
              danger
              onClick={() => {
                onClose();
                onDelete();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

function MenuItem({
  icon,
  label,
  danger,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 text-start hover:bg-accent",
        danger && "text-destructive",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
