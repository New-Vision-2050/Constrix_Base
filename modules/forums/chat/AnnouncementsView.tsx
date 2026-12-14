"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, Loader2, Mail, Megaphone, Plus, Send, SmilePlus, Trash2, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatChatTime } from "./time";
import {
  useAcknowledgeAnnouncement,
  useAnnouncementReplies,
  useChatAnnouncements,
  useDeleteAnnouncementReply,
  useReactToAnnouncement,
  useReplyToAnnouncement,
  useEmailAnnouncements,
  useForumMentions,
  useMarkAnnouncementsRead,
  usePublishChatAnnouncement,
} from "./hooks";
import type { ChatAnnouncement, ChatSender } from "./types";

export default function AnnouncementsView({
  forumId,
  userId,
  onBack,
}: {
  forumId: string;
  userId: string;
  onBack: () => void;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const { data, isLoading, isError, refetch } = useChatAnnouncements(forumId);
  const markRead = useMarkAnnouncementsRead(forumId);
  const publish = usePublishChatAnnouncement(forumId);
  const [composing, setComposing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [requiresAck, setRequiresAck] = useState(false);
  const [scheduledFor, setScheduledFor] = useState("");
  const acknowledge = useAcknowledgeAnnouncement(forumId);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailTo, setEmailTo] = useState("");
  const [emailToMentions, setEmailToMentions] = useState<ChatSender[]>([]);
  const [emailCc, setEmailCc] = useState("");
  const [emailMentions, setEmailMentions] = useState<ChatSender[]>([]);
  const [emailField, setEmailField] = useState<"to" | "cc" | null>(null);
  const [emailMentionQuery, setEmailMentionQuery] = useState<string | null>(null);
  const sendEmail = useEmailAnnouncements(forumId);
  const mentions = useForumMentions(forumId, selecting || emailOpen);
  const canCreate = Boolean(data?.can_create);

  useEffect(() => {
    markRead.mutate();
    // Mark the open list as read once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forumId]);

  const items = (data?.items ?? []).filter(
    (item) =>
      !item.status ||
      item.status === "published" ||
      (item.status === "scheduled" && item.author?.id === userId),
  );
  const ownsAny = items.some((item) => item.author?.id === userId);
  const emailSuggestions = useMemo(() => {
    if (emailMentionQuery === null) return [];
    const query = emailMentionQuery.trim().toLocaleLowerCase();
    const people = (mentions.data ?? [])
      .filter((person) => person.name.toLocaleLowerCase().includes(query))
      .slice(0, 8);
    if (emailField === "to" && (query === "" || "all".startsWith(query))) {
      return [{ id: "__all__", name: "all" }, ...people];
    }
    return people;
  }, [emailMentionQuery, emailField, mentions.data]);

  function toggle(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function submitEmail() {
    const subject = emailSubject.trim();
    const text = emailBody.trim();
    if (!subject || !text || selectedIds.length === 0 || sendEmail.isPending) {
      if (selectedIds.length === 0) toast.error(t("chat.emailNeedMessages"));
      return;
    }
    const toAll = /(^|\s)@all(\s|$)/.test(emailTo);
    const toIds = toAll
      ? []
      : emailToMentions
          .filter((person) => emailTo.includes(`@${person.name}`))
          .map((person) => person.id);
    if (!toAll && toIds.length === 0) {
      toast.error(t("chat.emailNeedMessages"));
      return;
    }
    const picked = emailMentions
      .filter((person) => emailCc.includes(`@${person.name}`))
      .map((person) => person.id);
    sendEmail.mutate(
      { subject, body: text, announcement_ids: selectedIds, to: toIds, to_all: toAll, mentions: picked },
      {
        onSuccess: () => {
          toast.success(t("chat.emailSent"));
          setEmailOpen(false);
          setSelecting(false);
          setSelectedIds([]);
          setEmailSubject("");
          setEmailBody("");
          setEmailTo("");
          setEmailToMentions([]);
          setEmailCc("");
          setEmailMentions([]);
        },
        onError: () => toast.error(t("chat.emailFailed")),
      },
    );
  }

  return (
    <div className="relative flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Megaphone className="size-4" />
        </span>
        <h2 className="min-w-0 flex-1 truncate text-start text-base font-bold">
          {t("chat.announcements")}
        </h2>
        {ownsAny && (
          <button
            type="button"
            onClick={() => {
              setSelecting((current) => !current);
              setSelectedIds([]);
            }}
            aria-label={t("chat.emailSelect")}
            className={cn(
              "flex size-8 items-center justify-center rounded-full",
              selecting ? "bg-primary text-white" : "text-muted-foreground hover:bg-accent",
            )}
          >
            <Mail className="size-4" />
          </button>
        )}
        {canCreate && (
          <button
            type="button"
            onClick={() => setComposing((open) => !open)}
            aria-label={t("announcements.form.publish")}
            className="flex size-10 items-center justify-center rounded-2xl bg-primary text-white"
          >
            <Plus className="size-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onBack}
          aria-label={t("chat.back")}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
        >
          <ChevronLeft className="size-5 ltr:rotate-180" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-3">
        {isLoading && (
          <div className="flex justify-center py-16 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}
        {isError && !isLoading && (
          <div className="flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground">
            <p>{t("chat.loadFailed")}</p>
            <button type="button" onClick={() => refetch()} className="font-medium text-primary">
              {t("chat.retry")}
            </button>
          </div>
        )}
        {!isLoading && !isError && items.length === 0 && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {t("chat.noAnnouncements")}
          </p>
        )}
        <div className="flex flex-col gap-2">
          {items.map((item) => {
            const mine = item.author?.id === userId;
            const selected = selectedIds.includes(item.id);
            return (
            <article
              key={item.id}
              onClick={selecting && mine ? () => toggle(item.id) : undefined}
              className={cn(
                "flex items-start gap-2 rounded-2xl border border-border bg-background p-3 text-start",
                selecting && mine && "cursor-pointer",
              )}
            >
              {selecting && mine && (
                <span
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                    selected ? "border-primary bg-primary text-white" : "border-border",
                  )}
                >
                  {selected && <Check className="size-4" />}
                </span>
              )}
              <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
              {item.body && (
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                  {item.body}
                </p>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground">
                {[item.author?.name, formatChatTime(item.created_at, locale)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {item.requires_ack && (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {t("chat.acknowledged", {
                    count: item.ack_count ?? 0,
                    total: item.ack_total ?? 0,
                  })}
                </p>
              )}
              {item.scheduled_for && (
                <p className="mt-1 text-[11px] text-primary">{t("chat.scheduled")}</p>
              )}
              {!selecting && (!item.status || item.status === "published") && (
                <AnnouncementInteraction forumId={forumId} item={item} userId={userId} />
              )}
              {item.requires_ack && !mine && !item.acknowledged && (
                <button
                  type="button"
                  disabled={acknowledge.isPending}
                  onClick={() =>
                    acknowledge.mutate(item.id, {
                      onError: () => toast.error(t("common.saveFailed")),
                    })
                  }
                  className="mt-2 rounded-full bg-primary px-3 py-1 text-xs text-white"
                >
                  {t("chat.acknowledge")}
                </button>
              )}
              </div>
            </article>
            );
          })}
        </div>
      </div>

      {selecting && (
        <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2">
          <span className="text-sm">{t("chat.emailSelected", { count: selectedIds.length })}</span>
          <button
            type="button"
            onClick={() => {
              if (selectedIds.length === 0) {
                toast.error(t("chat.emailNeedMessages"));
                return;
              }
              setEmailOpen(true);
            }}
            className="rounded-full bg-primary px-4 py-1.5 text-sm text-white"
          >
            {t("chat.emailSend")}
          </button>
        </div>
      )}

      {emailOpen && (
        <div className="absolute inset-0 z-20 flex items-end bg-black/40 p-3">
          <div className="flex w-full flex-col gap-3 rounded-2xl bg-background p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{t("chat.emailTitle")}</h3>
              <button type="button" aria-label={t("chat.cancel")} onClick={() => setEmailOpen(false)}>
                <X className="size-4" />
              </button>
            </div>
            <input
              value={emailSubject}
              onChange={(event) => setEmailSubject(event.target.value)}
              placeholder={t("chat.emailSubject")}
              className="rounded-xl border border-border px-3 py-2 text-sm"
            />
            <textarea
              value={emailBody}
              onChange={(event) => setEmailBody(event.target.value)}
              placeholder={t("chat.emailBody")}
              rows={4}
              className="rounded-xl border border-border px-3 py-2 text-sm"
            />
            <MentionField
              value={emailTo}
              placeholder={t("chat.emailTo")}
              suggestions={emailField === "to" ? emailSuggestions : []}
              onChange={(value, cursor) => {
                setEmailTo(value);
                setEmailField("to");
                const before = value.slice(0, cursor);
                const match = before.match(/(^|\s)@([^\n@]*)$/);
                setEmailMentionQuery(match ? match[2] : null);
              }}
              onPick={(person) => {
                setEmailTo((current) => current.replace(/@([^\n@]*)$/, `@${person.name} `));
                if (person.id !== "__all__") {
                  setEmailToMentions((current) =>
                    current.some((item) => item.id === person.id) ? current : [...current, person],
                  );
                }
                setEmailMentionQuery(null);
              }}
            />
            <MentionField
              value={emailCc}
              placeholder={t("chat.emailCc")}
              suggestions={emailField === "cc" ? emailSuggestions : []}
              onChange={(value, cursor) => {
                setEmailCc(value);
                setEmailField("cc");
                const before = value.slice(0, cursor);
                const match = before.match(/(^|\s)@([^\n@]*)$/);
                setEmailMentionQuery(match ? match[2] : null);
              }}
              onPick={(person) => {
                setEmailCc((current) => current.replace(/@([^\n@]*)$/, `@${person.name} `));
                setEmailMentions((current) =>
                  current.some((item) => item.id === person.id) ? current : [...current, person],
                );
                setEmailMentionQuery(null);
              }}
            />
            <button
              type="button"
              onClick={submitEmail}
              disabled={sendEmail.isPending || !emailSubject.trim() || !emailBody.trim()}
              className="rounded-full bg-primary py-2 text-sm text-white disabled:opacity-60"
            >
              {sendEmail.isPending ? <Loader2 className="mx-auto size-4 animate-spin" /> : t("chat.emailSend")}
            </button>
          </div>
        </div>
      )}

      {composing && (
        <form
          className="flex flex-col gap-2 border-t border-border p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const text = body.trim();
            if (!text || publish.isPending) return;
            publish.mutate(
              {
                title: title.trim(),
                body: text,
                requires_ack: requiresAck,
                ack_all: requiresAck,
                scheduled_for: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
              },
              {
                onSuccess: () => {
                  setTitle("");
                  setBody("");
                  setRequiresAck(false);
                  setScheduledFor("");
                  setComposing(false);
                  toast.success(scheduledFor ? t("chat.scheduled") : t("announcements.form.published"));
                },
                onError: () => toast.error(t("common.saveFailed")),
              },
            );
          }}
        >
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t("announcements.form.title")}
            className="h-9 rounded-xl border border-border bg-sidebar px-3 text-sm outline-none focus:border-primary"
          />
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            required
            placeholder={t("announcements.form.body")}
            className="resize-none rounded-xl border border-border bg-sidebar px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={requiresAck}
              onChange={(event) => setRequiresAck(event.target.checked)}
            />
            {t("chat.acknowledge")}
          </label>
          <input
            type="datetime-local"
            value={scheduledFor}
            onChange={(event) => setScheduledFor(event.target.value)}
            aria-label={t("chat.schedule")}
            className="h-9 rounded-xl border border-border bg-sidebar px-3 text-sm"
          />
          <button
            type="submit"
            disabled={!body.trim() || publish.isPending}
            className="flex h-10 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white disabled:opacity-60"
          >
            {publish.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4 rtl:rotate-180" />}
            {t("announcements.form.publish")}
          </button>
        </form>
      )}
    </div>
  );
}

const ANNOUNCEMENT_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

function AnnouncementInteraction({
  forumId,
  item,
  userId,
}: {
  forumId: string;
  item: ChatAnnouncement;
  userId: string;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [picker, setPicker] = useState(false);
  const replies = useAnnouncementReplies(forumId, item.id, open);
  const send = useReplyToAnnouncement(forumId);
  const remove = useDeleteAnnouncementReply(forumId);
  const react = useReactToAnnouncement(forumId);

  return (
    <div className="mt-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1">
        {(item.reactions ?? []).map((reaction) => {
          const mine = reaction.user_ids.includes(userId);
          return (
            <button
              key={reaction.emoji}
              type="button"
              onClick={() =>
                react.mutate(
                  { announcementId: item.id, emoji: reaction.emoji },
                  { onError: () => toast.error(t("common.saveFailed")) },
                )
              }
              className={cn(
                "rounded-full border px-1.5 py-0.5 text-xs",
                mine ? "border-primary bg-primary/15" : "border-border",
              )}
            >
              {reaction.emoji} {reaction.count}
            </button>
          );
        })}
        <div className="relative">
          <button
            type="button"
            aria-label={t("chat.react")}
            onClick={() => setPicker((current) => !current)}
            className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
          >
            <SmilePlus className="size-3.5" />
          </button>
          {picker && (
            <div className="absolute bottom-7 z-10 flex gap-1 rounded-xl border border-border bg-background p-1.5 shadow-md">
              {ANNOUNCEMENT_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="rounded-md px-1 text-base hover:bg-accent"
                  onClick={() => {
                    setPicker(false);
                    react.mutate(
                      { announcementId: item.id, emoji },
                      { onError: () => toast.error(t("common.saveFailed")) },
                    );
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="ms-1 text-xs font-semibold text-primary"
        >
          {t("chat.replies")} · {item.replies_count ?? replies.data?.length ?? 0}
        </button>
      </div>
      {open && (
        <div className="flex flex-col gap-2 rounded-xl bg-muted/40 p-2">
          {replies.isLoading && (
            <Loader2 className="mx-auto size-4 animate-spin text-muted-foreground" />
          )}
          {(replies.data ?? []).map((reply) => (
            <div key={reply.id} className="flex items-start gap-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-primary">{reply.author?.name}</p>
                <p className="whitespace-pre-wrap">{reply.body}</p>
                <p className="text-[11px] text-muted-foreground">
                  {reply.created_at ? formatChatTime(reply.created_at, locale) : ""}
                </p>
              </div>
              {reply.author?.id === userId && (
                <button
                  type="button"
                  aria-label={t("chat.delete")}
                  onClick={() =>
                    remove.mutate(
                      { announcementId: item.id, replyId: reply.id },
                      { onError: () => toast.error(t("common.saveFailed")) },
                    )
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          ))}
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const body = text.trim();
              if (!body || send.isPending) return;
              send.mutate(
                { announcementId: item.id, body },
                {
                  onSuccess: () => {
                    setText("");
                    toast.success(t("chat.replySent"));
                  },
                  onError: () => toast.error(t("common.saveFailed")),
                },
              );
            }}
          >
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={t("chat.writeReply")}
              className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={!text.trim() || send.isPending}
              aria-label={t("chat.reply")}
              className="flex size-9 items-center justify-center rounded-full bg-primary text-white disabled:opacity-60"
            >
              <Send className="size-4 rtl:rotate-180" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function MentionField({
  value,
  placeholder,
  suggestions,
  onChange,
  onPick,
}: {
  value: string;
  placeholder: string;
  suggestions: ChatSender[];
  onChange: (value: string, cursor: number) => void;
  onPick: (person: ChatSender) => void;
}) {
  return (
    <div className="relative">
      {suggestions.length > 0 && (
        <div className="absolute bottom-full z-10 mb-1 max-h-40 w-full overflow-y-auto rounded-xl border border-border bg-background py-1 shadow-md">
          {suggestions.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => onPick(person)}
              className="block w-full px-3 py-1.5 text-start text-sm hover:bg-accent"
            >
              @{person.name}
            </button>
          ))}
        </div>
      )}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value, event.target.selectionStart ?? event.target.value.length)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-border px-3 py-2 text-sm"
      />
    </div>
  );
}
