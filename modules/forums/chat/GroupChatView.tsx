"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type ReactNode } from "react";
import {
  Ban,
  Check,
  ChevronLeft,
  Eye,
  BarChart3,
  Bell,
  FileText,
  Forward,
  Pin,
  Loader2,
  Mail,
  Mic,
  MoreHorizontal,
  Paperclip,
  Pause,
  Pencil,
  Play,
  Reply,
  Send,
  Smile,
  SmilePlus,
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
  useCreateTask,
  useDeleteMessage,
  useEditMessage,
  useGroupMentions,
  useChatGroup,
  useGroupMessages,
  useEmailGroupMessages,
  useMarkGroupRead,
  useMinutes,
  usePinMessage,
  useRemindMessage,
  useSendMessage,
  useToggleReaction,
  useForumHome,
  useForwardMessage,
  useVotePoll,
} from "./hooks";
import { getMessageReaders } from "./api";
import GroupInfoView from "./GroupInfoView";
import { formatChatTime, isSameDay, isToday } from "./time";
import type { ChatAttachment, ChatGroup, ChatMessage, ChatSender } from "./types";

const EMOJIS = ["😀", "😂", "❤️", "👍", "🙏", "🔥", "🎉", "✅"];
const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const IMAGE_LIMIT = 10 * 1024 * 1024;
const FILE_LIMIT = 20 * 1024 * 1024;
const FILE_BATCH_LIMIT = 10;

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
  const [forwarding, setForwarding] = useState<ChatMessage | null>(null);
  const [selectingEmail, setSelectingEmail] = useState(false);
  const [emailIds, setEmailIds] = useState<string[]>([]);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailCc, setEmailCc] = useState("");
  const [emailMentions, setEmailMentions] = useState<ChatSender[]>([]);
  const [emailMentionQuery, setEmailMentionQuery] = useState<string | null>(null);
  const [scheduleAt, setScheduleAt] = useState("");
  const [pollOpen, setPollOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskBody, setTaskBody] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [minutesOpen, setMinutesOpen] = useState(false);
  const [minutesSubject, setMinutesSubject] = useState("");
  const [minutesBody, setMinutesBody] = useState("");
  const [reminding, setReminding] = useState<ChatMessage | null>(null);
  const [readersOf, setReadersOf] = useState<ChatMessage | null>(null);
  const [readers, setReaders] = useState<Array<{ id: string; name?: string | null; seen_at?: string | null }>>([]);
  const [readersLoading, setReadersLoading] = useState(false);
  const [remindUser, setRemindUser] = useState("");
  const [remindAt, setRemindAt] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);

  const detail = useChatGroup(group.id);
  const liveGroup = detail.data ?? group;
  const messagesQuery = useGroupMessages(forumId, group.id);
  const send = useSendMessage(forumId, group.id);
  const sendEmail = useEmailGroupMessages(forumId, group.id);
  const react = useToggleReaction(forumId, group.id);
  const allowReactions = group.allow_reactions !== false;
  const allowForward = group.allow_forward !== false;
  const allowPolls = group.allow_polls !== false;
  const canManage = liveGroup.access?.can_manage === true;
  const pinMessage = usePinMessage(forumId, group.id);
  const votePoll = useVotePoll(forumId, group.id);
  const remindMessage = useRemindMessage(group.id);
  const createTask = useCreateTask(group.id);
  const minutes = useMinutes(group.id);
  const forward = useForwardMessage(forumId, group.id);
  const home = useForumHome(forumId, forwarding !== null);
  const forwardGroups = (home.data?.my_groups ?? []).filter(
    (item) => item.id !== group.id && item.access?.can_send !== false && !item.is_locked,
  );
  const editMessage = useEditMessage(forumId, group.id);
  const removeMessage = useDeleteMessage(forumId, group.id);
  const markRead = useMarkGroupRead(forumId, group.id);
  const canSend = group.access?.can_send !== false && !group.is_locked;
  const mentionPeople = useGroupMentions(group.id, canSend || selectingEmail || emailOpen);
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

  function toggleEmail(id: string) {
    setEmailIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function beginEmail(message?: ChatMessage) {
    if (message) {
      setEmailIds([message.id]);
      setSelectingEmail(false);
      setEmailOpen(true);
      return;
    }
    setSelectingEmail(true);
  }

  function submitEmail() {
    const subject = emailSubject.trim();
    const body = emailBody.trim();
    if (!subject || !body || emailIds.length === 0 || sendEmail.isPending) {
      if (emailIds.length === 0) toast.error(t("chat.emailNeedMessages"));
      return;
    }
    const mentions = emailMentions
      .filter((person) => emailCc.includes(`@${person.name}`))
      .map((person) => person.id);
    sendEmail.mutate(
      { subject, body, message_ids: emailIds, mentions },
      {
        onSuccess: () => {
          toast.success(t("chat.emailSent"));
          setEmailOpen(false);
          setSelectingEmail(false);
          setEmailIds([]);
          setEmailSubject("");
          setEmailBody("");
          setEmailCc("");
          setEmailMentions([]);
        },
        onError: () => toast.error(t("chat.emailFailed")),
      },
    );
  }

  const emailSuggestions = useMemo(() => {
    if (emailMentionQuery === null) return [];
    const query = emailMentionQuery.trim().toLocaleLowerCase();
    return (mentionPeople.data ?? [])
      .filter((person) => person.name.toLocaleLowerCase().includes(query))
      .slice(0, 8);
  }, [emailMentionQuery, mentionPeople.data]);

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
      {
        type: "text",
        body,
        reply_to_id: replyTo?.id,
        mentions: mentionIdsIn(body),
        scheduled_for: scheduleAt ? new Date(scheduleAt).toISOString() : undefined,
      },
      {
        onSuccess: () => {
          if (scheduleAt) toast.success(t("chat.scheduled"));
          setScheduleAt("");
          setText("");
          setReplyTo(null);
          setPickedMentions([]);
          setMentionQuery(null);
        },
        onError: failSend,
      },
    );
  }

  function pastedFiles(event: ClipboardEvent): File[] {
    const fromItems = Array.from(event.clipboardData.items)
      .filter((item) => item.kind === "file")
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);
    const fromList = Array.from(event.clipboardData.files);
    const files = fromItems.length > 0 ? fromItems : fromList;
    return files.map((file, index) => {
      if (file.name) return file;
      const extension = file.type.split("/")[1] || "bin";
      return new File([file], `paste-${Date.now()}-${index}.${extension}`, { type: file.type });
    });
  }

  function onComposerPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    if (editing || send.isPending) return;
    const files = pastedFiles(event);
    if (files.length === 0) return;
    event.preventDefault();
    submitFiles(files);
  }

  function submitFiles(files: File[]) {
    if (files.length === 0 || send.isPending) return;
    if (files.length > FILE_BATCH_LIMIT) {
      toast.error(t("chat.tooManyFiles"));
      return;
    }

    const imagesOnly = files.every((file) => file.type.startsWith("image/"));
    const type = imagesOnly && allowed.has("image") ? "image" : "file";
    if (type === "file" && !allowed.has("file")) return;
    if (type === "image" && !allowed.has("image")) return;

    for (const file of files) {
      const isImage = file.type.startsWith("image/");
      if (isImage && file.size > IMAGE_LIMIT) {
        toast.error(t("chat.fileTooLarge"));
        return;
      }
      if (!isImage && file.size > FILE_LIMIT) {
        toast.error(t("chat.fileTooLarge"));
        return;
      }
    }

    const caption = editing ? "" : text.trim();
    stickToBottom.current = true;
    const replyId = editing ? undefined : replyTo?.id;
    send.mutate(
      {
        type,
        attachments: files,
        body: caption || undefined,
        reply_to_id: replyId,
      },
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

  const showName = liveGroup.show_name_in_chat !== false;

  return (
    <div data-chat-root className="relative flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3">
        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          className="flex min-w-0 flex-1 items-center gap-3 text-start"
          aria-label={t("chat.groupInfo")}
        >
          <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary text-white">
            {liveGroup.icon_url ? (
              <img src={liveGroup.icon_url} alt="" className="size-full object-cover" />
            ) : (
              <Users className="size-4" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-base font-bold">{liveGroup.name}</span>
            <span className="block text-xs text-muted-foreground">
              {t("chat.membersCount", {
                count: formatNumber(liveGroup.members_count ?? 0, locale),
              })}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            setSelectingEmail((current) => !current);
            setEmailIds([]);
          }}
          aria-label={t("chat.emailSelect")}
          className={cn(
            "flex size-8 items-center justify-center rounded-full hover:bg-accent",
            selectingEmail ? "bg-primary text-white" : "text-muted-foreground",
          )}
        >
          <Mail className="size-4" />
        </button>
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
        data-chat-scroll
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
        {(messagesQuery.data?.pages?.[0]?.pins ?? []).length > 0 && (
          <div className="flex flex-col gap-1 rounded-xl bg-background p-2">
            {(messagesQuery.data?.pages?.[0]?.pins ?? []).map((message) => (
              <button
                key={message.id}
                type="button"
                onClick={() => jumpTo(message.id)}
                className="flex items-center gap-2 rounded-lg px-2 py-1 text-start text-xs hover:bg-accent"
              >
                <Pin className="size-3 shrink-0 text-primary" />
                <span className="truncate">{message.body || message.sender?.name}</span>
              </button>
            ))}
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
                selecting={selectingEmail}
                selected={emailIds.includes(message.id)}
                onToggleSelect={() => toggleEmail(message.id)}
                onReply={beginReply}
                onEdit={beginEdit}
                onDelete={setPendingDelete}
                onEmail={() => beginEmail(message)}
                canForward={allowForward}
                onForward={() => setForwarding(message)}
                onJump={jumpTo}
                userId={userId}
                allowReactions={allowReactions}
                onReact={(emoji) => react.mutate({ messageId: message.id, emoji })}
                canPin={canManage}
                onPin={() =>
                  pinMessage.mutate(
                    { messageId: message.id, pinned: Boolean(message.pinned_at) },
                    { onError: () => toast.error(t("common.saveFailed")) },
                  )
                }
                onRemind={() => {
                  setReminding(message);
                  setRemindUser(userId);
                }}
                canSeeReaders={
                  message.can_see_readers === true ||
                  message.sender?.id === userId ||
                  group.access?.my_role === "admin" ||
                  group.access?.can_manage === true
                }
                onSeen={() => {
                  setReadersOf(message);
                  setReaders([]);
                  setReadersLoading(true);
                  getMessageReaders(group.id, message.id)
                    .then((result) => setReaders(result.readers))
                    .catch(() => {
                      toast.error(t("common.saveFailed"));
                      setReadersOf(null);
                    })
                    .finally(() => setReadersLoading(false));
                }}
                onVote={(optionId) =>
                  votePoll.mutate(
                    { messageId: message.id, optionId },
                    { onError: () => toast.error(t("common.saveFailed")) },
                  )
                }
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

      {selectingEmail && (
        <div className="flex items-center justify-between gap-2 border-t border-border bg-background px-3 py-2">
          <span className="text-sm">{t("chat.emailSelected", { count: emailIds.length })}</span>
          <button
            type="button"
            onClick={() => {
              if (emailIds.length === 0) {
                toast.error(t("chat.emailNeedMessages"));
                return;
              }
              setEmailOpen(true);
            }}
            className="rounded-full bg-primary px-4 py-1.5 text-sm text-white"
          >
            {t("chat.emailSend")}
          </button>
          <button
            type="button"
            onClick={() => {
              if (emailIds.length === 0) {
                toast.error(t("chat.emailNeedMessages"));
                return;
              }
              setTaskOpen(true);
            }}
            className="rounded-full border border-border px-4 py-1.5 text-sm"
          >
            {t("chat.task")}
          </button>
          <button
            type="button"
            onClick={() => {
              if (emailIds.length === 0) {
                toast.error(t("chat.emailNeedMessages"));
                return;
              }
              setMinutesOpen(true);
            }}
            className="rounded-full border border-border px-4 py-1.5 text-sm"
          >
            {t("chat.minutes")}
          </button>
        </div>
      )}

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
          <div className="mb-2 flex items-center gap-2 px-1">
            <input
              type="datetime-local"
              value={scheduleAt}
              onChange={(event) => setScheduleAt(event.target.value)}
              aria-label={t("chat.schedule")}
              className="h-8 min-w-0 flex-1 rounded-xl border border-border bg-sidebar px-2 text-xs"
            />
            {allowPolls && (
              <button
                type="button"
                aria-label={t("chat.poll")}
                onClick={() => setPollOpen(true)}
                className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
              >
                <BarChart3 className="size-4" />
              </button>
            )}
          </div>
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
                  multiple
                  className="sr-only"
                  accept={
                    allowed.has("file")
                      ? undefined
                      : "image/*"
                  }
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    submitFiles(files);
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
              onPaste={onComposerPaste}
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
      {forwarding && (
        <div className="absolute inset-0 z-20 flex items-end bg-black/40 p-3">
          <div className="flex max-h-[70%] w-full flex-col gap-2 rounded-2xl bg-background p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{t("chat.forwardTo")}</h3>
              <button type="button" aria-label={t("chat.cancel")} onClick={() => setForwarding(null)}>
                <X className="size-4" />
              </button>
            </div>
            <div className="flex flex-col gap-1 overflow-y-auto">
              {forwardGroups.length === 0 && (
                <p className="py-4 text-sm text-muted-foreground">{t("chat.noForwardGroups")}</p>
              )}
              {forwardGroups.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={forward.isPending}
                  onClick={() => {
                    forward.mutate(
                      { messageId: forwarding.id, targetGroupId: item.id },
                      {
                        onSuccess: () => {
                          toast.success(t("chat.forwarded"));
                          setForwarding(null);
                        },
                        onError: () => toast.error(t("chat.sendFailed")),
                      },
                    );
                  }}
                  className="rounded-xl px-3 py-2 text-start text-sm hover:bg-accent"
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {emailOpen && (
        <EmailDialog
          subject={emailSubject}
          body={emailBody}
          cc={emailCc}
          suggestions={emailSuggestions}
          sending={sendEmail.isPending}
          onSubject={setEmailSubject}
          onBody={setEmailBody}
          onCc={(value, cursor) => {
            setEmailCc(value);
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
          onClose={() => setEmailOpen(false)}
          onSend={submitEmail}
        />
      )}
      {pollOpen && (
        <Sheet title={t("chat.poll")} onClose={() => setPollOpen(false)}>
          <input
            value={pollQuestion}
            onChange={(event) => setPollQuestion(event.target.value)}
            placeholder={t("chat.pollQuestion")}
            className="rounded-xl border border-border px-3 py-2 text-sm"
          />
          {pollOptions.map((option, index) => (
            <input
              key={index}
              value={option}
              onChange={(event) =>
                setPollOptions((current) =>
                  current.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)),
                )
              }
              placeholder={t("chat.pollOption")}
              className="rounded-xl border border-border px-3 py-2 text-sm"
            />
          ))}
          {pollOptions.length < 6 && (
            <button
              type="button"
              onClick={() => setPollOptions((current) => [...current, ""])}
              className="text-sm text-primary"
            >
              {t("chat.pollAdd")}
            </button>
          )}
          <button
            type="button"
            disabled={send.isPending || !pollQuestion.trim() || pollOptions.filter((item) => item.trim()).length < 2}
            onClick={() => {
              send.mutate(
                {
                  type: "poll",
                  body: pollQuestion.trim(),
                  options: pollOptions.map((item) => item.trim()).filter(Boolean),
                },
                {
                  onSuccess: () => {
                    setPollOpen(false);
                    setPollQuestion("");
                    setPollOptions(["", ""]);
                  },
                  onError: () => toast.error(t("chat.sendFailed")),
                },
              );
            }}
            className="rounded-full bg-primary py-2 text-sm text-white disabled:opacity-60"
          >
            {t("chat.pollSend")}
          </button>
        </Sheet>
      )}
      {taskOpen && (
        <Sheet title={t("chat.task")} onClose={() => setTaskOpen(false)}>
          <input
            value={taskTitle}
            onChange={(event) => setTaskTitle(event.target.value)}
            placeholder={t("chat.taskTitle")}
            className="rounded-xl border border-border px-3 py-2 text-sm"
          />
          <textarea
            value={taskBody}
            onChange={(event) => setTaskBody(event.target.value)}
            placeholder={t("chat.emailBody")}
            rows={3}
            className="rounded-xl border border-border px-3 py-2 text-sm"
          />
          <select
            value={taskAssignee}
            onChange={(event) => setTaskAssignee(event.target.value)}
            className="rounded-xl border border-border px-3 py-2 text-sm"
          >
            <option value="">{t("chat.taskAssignee")}</option>
            {(mentionPeople.data ?? []).map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
          <input
            type="datetime-local"
            value={taskDue}
            onChange={(event) => setTaskDue(event.target.value)}
            aria-label={t("chat.taskDue")}
            className="rounded-xl border border-border px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={createTask.isPending || !taskTitle.trim() || !taskAssignee}
            onClick={() => {
              createTask.mutate(
                {
                  title: taskTitle.trim(),
                  body: taskBody.trim() || undefined,
                  assignee_id: taskAssignee,
                  message_ids: emailIds,
                  due_at: taskDue ? new Date(taskDue).toISOString() : undefined,
                },
                {
                  onSuccess: () => {
                    toast.success(t("chat.taskCreated"));
                    setTaskOpen(false);
                    setSelectingEmail(false);
                    setEmailIds([]);
                    setTaskTitle("");
                    setTaskBody("");
                    setTaskAssignee("");
                    setTaskDue("");
                  },
                  onError: () => toast.error(t("common.saveFailed")),
                },
              );
            }}
            className="rounded-full bg-primary py-2 text-sm text-white disabled:opacity-60"
          >
            {t("chat.taskCreate")}
          </button>
        </Sheet>
      )}
      {minutesOpen && (
        <Sheet title={t("chat.minutes")} onClose={() => setMinutesOpen(false)}>
          <input
            value={minutesSubject}
            onChange={(event) => setMinutesSubject(event.target.value)}
            placeholder={t("chat.emailSubject")}
            className="rounded-xl border border-border px-3 py-2 text-sm"
          />
          <textarea
            value={minutesBody}
            onChange={(event) => setMinutesBody(event.target.value)}
            placeholder={t("chat.emailBody")}
            rows={4}
            className="rounded-xl border border-border px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={minutes.isPending || !minutesSubject.trim() || !minutesBody.trim()}
              onClick={() =>
                minutes.mutate(
                  {
                    subject: minutesSubject.trim(),
                    body: minutesBody.trim(),
                    message_ids: emailIds,
                    mentions: [],
                    delivery: "email",
                  },
                  {
                    onSuccess: () => {
                      toast.success(t("chat.emailSent"));
                      setMinutesOpen(false);
                      setSelectingEmail(false);
                      setEmailIds([]);
                    },
                    onError: () => toast.error(t("chat.emailFailed")),
                  },
                )
              }
              className="flex-1 rounded-full bg-primary py-2 text-sm text-white disabled:opacity-60"
            >
              {t("chat.emailSend")}
            </button>
            <button
              type="button"
              disabled={minutes.isPending || !minutesSubject.trim() || !minutesBody.trim()}
              onClick={() =>
                minutes.mutate(
                  {
                    subject: minutesSubject.trim(),
                    body: minutesBody.trim(),
                    message_ids: emailIds,
                    mentions: [],
                    delivery: "download",
                  },
                  {
                    onSuccess: () => {
                      setMinutesOpen(false);
                      setSelectingEmail(false);
                      setEmailIds([]);
                    },
                    onError: () => toast.error(t("common.saveFailed")),
                  },
                )
              }
              className="flex-1 rounded-full border border-border py-2 text-sm disabled:opacity-60"
            >
              {t("chat.minutesDownload")}
            </button>
          </div>
        </Sheet>
      )}
      {reminding && (
        <Sheet title={t("chat.reminder")} onClose={() => setReminding(null)}>
          <select
            value={remindUser}
            onChange={(event) => setRemindUser(event.target.value)}
            className="rounded-xl border border-border px-3 py-2 text-sm"
          >
            {(mentionPeople.data ?? []).map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
          <input
            type="datetime-local"
            value={remindAt}
            onChange={(event) => setRemindAt(event.target.value)}
            className="rounded-xl border border-border px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={remindMessage.isPending || !remindUser || !remindAt}
            onClick={() => {
              remindMessage.mutate(
                {
                  messageId: reminding.id,
                  user_id: remindUser,
                  remind_at: new Date(remindAt).toISOString(),
                },
                {
                  onSuccess: () => {
                    toast.success(t("chat.reminderSet"));
                    setReminding(null);
                    setRemindAt("");
                  },
                  onError: () => toast.error(t("common.saveFailed")),
                },
              );
            }}
            className="rounded-full bg-primary py-2 text-sm text-white disabled:opacity-60"
          >
            {t("chat.reminderSetAction")}
          </button>
        </Sheet>
      )}
      {readersOf && (
        <Sheet title={t("chat.seenBy")} onClose={() => setReadersOf(null)}>
          {readersLoading && (
            <div className="flex justify-center py-6 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
            </div>
          )}
          {!readersLoading && readers.length === 0 && (
            <p className="py-4 text-sm text-muted-foreground">{t("chat.seenNone")}</p>
          )}
          {!readersLoading &&
            readers.map((reader) => (
              <div key={reader.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate font-medium">{reader.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {reader.seen_at ? formatChatTime(reader.seen_at, locale) : ""}
                </span>
              </div>
            ))}
        </Sheet>
      )}
      {infoOpen && (
        <GroupInfoView
          forumId={forumId}
          group={liveGroup}
          onClose={() => setInfoOpen(false)}
        />
      )}
    </div>
  );
}

function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="absolute inset-0 z-20 flex items-end bg-black/40 p-3">
      <div className="flex max-h-[80%] w-full flex-col gap-3 overflow-y-auto rounded-2xl bg-background p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">{title}</h3>
          <button type="button" onClick={onClose}>
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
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
  selecting,
  selected,
  onToggleSelect,
  onReply,
  onEdit,
  onDelete,
  onEmail,
  canForward,
  onForward,
  onJump,
  userId,
  allowReactions,
  onReact,
  canPin,
  onPin,
  onRemind,
  onVote,
  canSeeReaders,
  onSeen,
}: {
  message: ChatMessage;
  mine: boolean;
  showName: boolean;
  locale: string;
  canReply: boolean;
  selecting: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
  onEmail: () => void;
  canForward: boolean;
  onForward: () => void;
  onJump: (messageId: string) => void;
  userId: string;
  allowReactions: boolean;
  onReact: (emoji: string) => void;
  canPin: boolean;
  onPin: () => void;
  onRemind: () => void;
  onVote: (optionId: string) => void;
  canSeeReaders: boolean;
  onSeen: () => void;
}) {
  const t = useTranslations("Forums");
  const [menuOpen, setMenuOpen] = useState(false);
  const [reactionOpen, setReactionOpen] = useState(false);
  const removed = isRemoved(message);
  const attachments = message.attachments ?? [];
  const fallback = previewKind(message.type, {
    image: t("chat.image"),
    voice: t("chat.voice"),
    file: t("chat.file"),
  });
  const canEdit = mine && !removed && message.type === "text";
  const canDelete = mine && !removed;
  const showMenu = !removed;

  return (
    <div
      id={`chat-message-${message.id}`}
      role={selecting ? "checkbox" : undefined}
      aria-checked={selecting ? selected : undefined}
      onClick={
        selecting && !removed
          ? (event) => {
              event.preventDefault();
              onToggleSelect();
            }
          : undefined
      }
      className={cn(
        "group flex w-full items-center gap-2",
        mine ? "justify-end" : "justify-start",
        selecting && !removed && "cursor-pointer",
      )}
    >
      {selecting && !removed && (
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full border-2",
            selected
              ? "border-primary bg-primary text-white"
              : "border-white/70 bg-transparent",
          )}
        >
          {selected && <Check className="size-4" />}
        </span>
      )}
      {!selecting && mine && showMenu && (
        <MessageMenu
          open={menuOpen}
          onToggle={() => setMenuOpen((open) => !open)}
          onClose={() => setMenuOpen(false)}
          canReply={canReply}
          canEdit={canEdit}
          canDelete={canDelete}
          canEmail={!removed}
          canForward={canForward && !removed}
          onReply={() => onReply(message)}
          onEdit={() => onEdit(message)}
          onDelete={() => onDelete(message)}
          onEmail={onEmail}
          onForward={onForward}
          canPin={canPin && !removed}
          pinned={Boolean(message.pinned_at)}
          onPin={onPin}
          canRemind={!removed}
          onRemind={onRemind}
          canSeeReaders={canSeeReaders && !removed}
          onSeen={onSeen}
        />
      )}
      {!mine && !removed && (
        <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
          {message.sender?.avatar_url ? (
            <img src={message.sender.avatar_url} alt="" className="size-full object-cover" />
          ) : (
            (message.sender?.name || "?").slice(0, 1)
          )}
        </span>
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
            {message.forwarded_from?.name && (
              <p className={cn("text-[11px] font-semibold", mine ? "text-white/80" : "text-primary")}>
                {t("chat.forwarded")}
                {message.forwarded_from.group ? ` · ${message.forwarded_from.group}` : ""}
                {` · ${message.forwarded_from.name}`}
              </p>
            )}
            {attachments.map((attachment) => (
              <AttachmentView
                key={attachment.id}
                attachment={attachment}
                mine={mine}
                messageType={message.type}
                duration={message.duration_seconds}
              />
            ))}
            {message.pinned_at && !removed && (
              <p className="flex items-center gap-1 text-[10px] opacity-80">
                <Pin className="size-3" />
                {t("chat.pinned")}
              </p>
            )}
            {message.body && message.type !== "voice" && message.type !== "poll" && (
              <MentionText body={message.body} mentions={message.mentions} mine={mine} />
            )}
            {message.type === "poll" && message.poll && (
              <div className="mt-1 flex flex-col gap-1">
                <p className="font-semibold">{message.body}</p>
                {message.poll.options.map((option) => {
                  const total = message.poll?.total || 0;
                  const width = total > 0 ? Math.round((option.votes / total) * 100) : 0;
                  const voted = option.user_ids.includes(userId);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={message.poll?.closed}
                      onClick={(event) => {
                        event.stopPropagation();
                        onVote(option.id);
                      }}
                      className={cn(
                        "relative overflow-hidden rounded-lg border px-2 py-1 text-start text-xs",
                        voted ? "border-primary" : "border-current/20",
                      )}
                    >
                      <span
                        className="absolute inset-y-0 start-0 bg-primary/20"
                        style={{ width: `${width}%` }}
                      />
                      <span className="relative flex justify-between gap-2">
                        <span>{option.label}</span>
                        <span>{option.votes}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {!message.body && attachments.length === 0 && fallback && (
              <p>{fallback}</p>
            )}
            {allowReactions && (
              <div className="mt-1 flex flex-wrap items-center gap-1">
                {(message.reactions ?? []).map((reaction) => {
                  const mine = reaction.user_ids.includes(userId);
                  return (
                    <button
                      key={reaction.emoji}
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onReact(reaction.emoji);
                      }}
                      className={cn(
                        "rounded-full border px-1.5 py-0.5 text-xs",
                        mine ? "border-primary bg-primary/15" : "border-border bg-background/80",
                      )}
                    >
                      {reaction.emoji} {reaction.count}
                    </button>
                  );
                })}
                <AnchoredPopover
                  open={reactionOpen}
                  onClose={() => setReactionOpen(false)}
                  panel={
                    <div className="flex gap-1 rounded-xl border border-border bg-background p-1.5 shadow-md">
                      {REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          className="rounded-md px-1 text-base hover:bg-accent"
                          onClick={(event) => {
                            event.stopPropagation();
                            setReactionOpen(false);
                            onReact(emoji);
                          }}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  }
                >
                  <button
                    type="button"
                    aria-label={t("chat.react")}
                    onClick={(event) => {
                      event.stopPropagation();
                      setReactionOpen((open) => !open);
                    }}
                    className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
                  >
                    <SmilePlus className="size-3.5" />
                  </button>
                </AnchoredPopover>
              </div>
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
      {!selecting && !mine && showMenu && (
        <MessageMenu
          open={menuOpen}
          onToggle={() => setMenuOpen((open) => !open)}
          onClose={() => setMenuOpen(false)}
          canReply={canReply}
          canEdit={false}
          canDelete={false}
          canEmail={!removed}
          canForward={canForward && !removed}
          onReply={() => onReply(message)}
          onEdit={() => onEdit(message)}
          onDelete={() => onDelete(message)}
          onEmail={onEmail}
          onForward={onForward}
          canPin={canPin && !removed}
          pinned={Boolean(message.pinned_at)}
          onPin={onPin}
          canRemind={!removed}
          onRemind={onRemind}
          canSeeReaders={canSeeReaders && !removed}
          onSeen={onSeen}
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
  canEmail,
  canForward,
  onReply,
  onEdit,
  onDelete,
  onEmail,
  onForward,
  canPin,
  pinned,
  onPin,
  canRemind,
  onRemind,
  canSeeReaders,
  onSeen,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  canReply: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canEmail: boolean;
  canForward: boolean;
  canPin: boolean;
  pinned: boolean;
  canRemind: boolean;
  canSeeReaders: boolean;
  onReply: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onEmail: () => void;
  onForward: () => void;
  onPin: () => void;
  onRemind: () => void;
  onSeen: () => void;
}) {
  const t = useTranslations("Forums");

  return (
    <AnchoredPopover
      open={open}
      onClose={onClose}
      panel={
        <div className="flex max-h-64 min-w-36 flex-col overflow-y-auto rounded-xl border border-border bg-background py-1 text-sm shadow-md">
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
          {canForward && (
            <MenuItem
              icon={<Forward className="size-3.5" />}
              label={t("chat.forward")}
              onClick={() => {
                onClose();
                onForward();
              }}
            />
          )}
          {canPin && (
            <MenuItem
              icon={<Pin className="size-3.5" />}
              label={pinned ? t("chat.unpin") : t("chat.pin")}
              onClick={() => {
                onClose();
                onPin();
              }}
            />
          )}
          {canSeeReaders && (
            <MenuItem
              icon={<Eye className="size-3.5" />}
              label={t("chat.seenBy")}
              onClick={() => {
                onClose();
                onSeen();
              }}
            />
          )}
          {canRemind && (
            <MenuItem
              icon={<Bell className="size-3.5" />}
              label={t("chat.reminder")}
              onClick={() => {
                onClose();
                onRemind();
              }}
            />
          )}
          {canEmail && (
            <MenuItem
              icon={<Mail className="size-3.5" />}
              label={t("chat.email")}
              onClick={() => {
                onClose();
                onEmail();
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
      }
    >
      <button
        type="button"
        aria-label={t("chat.reply")}
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
        className={cn(
          "flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-accent",
          open ? "opacity-100" : "opacity-80 md:opacity-0 md:group-hover:opacity-100",
        )}
      >
        <MoreHorizontal className="size-4" />
      </button>
    </AnchoredPopover>
  );
}

function AnchoredPopover({
  open,
  onClose,
  panel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  panel: ReactNode;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ top: number; left: number } | null>(null);

  const place = () => {
    const trigger = rootRef.current;
    const pop = panelRef.current;
    if (!trigger || !pop) return;
    const bounds =
      trigger.closest("[data-chat-root]")?.getBoundingClientRect() ??
      new DOMRect(8, 8, window.innerWidth - 16, window.innerHeight - 16);
    const triggerRect = trigger.getBoundingClientRect();
    const width = pop.offsetWidth;
    const height = pop.offsetHeight;
    const gap = 6;
    let top = triggerRect.top - height - gap;
    if (top < bounds.top + 4) top = triggerRect.bottom + gap;
    if (top + height > bounds.bottom - 4) {
      top = Math.max(bounds.top + 4, bounds.bottom - height - 4);
    }
    let left = triggerRect.left + triggerRect.width / 2 - width / 2;
    if (left < bounds.left + 4) left = bounds.left + 4;
    if (left + width > bounds.right - 4) left = Math.max(bounds.left + 4, bounds.right - width - 4);
    setBox({ top, left });
  };

  useLayoutEffect(() => {
    if (!open) return;
    place();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      onClose();
    };
    const scroller = rootRef.current?.closest("[data-chat-root]")?.querySelector("[data-chat-scroll]");
    const onScroll = () => onClose();
    document.addEventListener("mousedown", onPointer);
    scroller?.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onPointer);
      scroller?.removeEventListener("scroll", onScroll);
    };
  }, [open, onClose]);

  return (
    <div ref={rootRef} className="relative">
      {children}
      {open && (
        <div
          ref={panelRef}
          style={
            box
              ? { position: "fixed", top: box.top, left: box.left, zIndex: 80 }
              : { position: "fixed", visibility: "hidden", zIndex: 80 }
          }
        >
          {panel}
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

function EmailDialog({
  subject,
  body,
  cc,
  suggestions,
  sending,
  onSubject,
  onBody,
  onCc,
  onPick,
  onClose,
  onSend,
}: {
  subject: string;
  body: string;
  cc: string;
  suggestions: ChatSender[];
  sending: boolean;
  onSubject: (value: string) => void;
  onBody: (value: string) => void;
  onCc: (value: string, cursor: number) => void;
  onPick: (person: ChatSender) => void;
  onClose: () => void;
  onSend: () => void;
}) {
  const t = useTranslations("Forums");

  return (
    <div className="absolute inset-0 z-20 flex items-end bg-black/40 p-3 sm:items-center sm:justify-center">
      <div className="flex w-full max-w-md flex-col gap-3 rounded-2xl bg-background p-4 shadow-lg">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">{t("chat.emailTitle")}</h3>
          <button type="button" aria-label={t("chat.cancel")} onClick={onClose}>
            <X className="size-4" />
          </button>
        </div>
        <input
          value={subject}
          onChange={(event) => onSubject(event.target.value)}
          placeholder={t("chat.emailSubject")}
          className="rounded-xl border border-border px-3 py-2 text-sm"
        />
        <textarea
          value={body}
          onChange={(event) => onBody(event.target.value)}
          placeholder={t("chat.emailBody")}
          rows={4}
          className="rounded-xl border border-border px-3 py-2 text-sm"
        />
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
                  {person.name}
                </button>
              ))}
            </div>
          )}
          <input
            value={cc}
            onChange={(event) => onCc(event.target.value, event.target.selectionStart ?? event.target.value.length)}
            placeholder={t("chat.emailCc")}
            className="w-full rounded-xl border border-border px-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={onSend}
          disabled={sending || !subject.trim() || !body.trim()}
          className="rounded-full bg-primary py-2 text-sm text-white disabled:opacity-60"
        >
          {sending ? <Loader2 className="mx-auto size-4 animate-spin" /> : t("chat.emailSend")}
        </button>
      </div>
    </div>
  );
}
