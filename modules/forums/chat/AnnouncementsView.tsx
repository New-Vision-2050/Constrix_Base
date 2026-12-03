"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, Loader2, Megaphone, Plus, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { formatChatTime } from "./time";
import { useChatAnnouncements, useMarkAnnouncementsRead, usePublishChatAnnouncement } from "./hooks";

export default function AnnouncementsView({
  forumId,
  onBack,
}: {
  forumId: string;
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
  const canCreate = Boolean(data?.can_create);

  useEffect(() => {
    markRead.mutate();
    // Mark the open list as read once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forumId]);

  const items = (data?.items ?? []).filter(
    (item) => !item.status || item.status === "published",
  );

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Megaphone className="size-4" />
        </span>
        <h2 className="min-w-0 flex-1 truncate text-start text-base font-bold">
          {t("chat.announcements")}
        </h2>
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
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-border bg-background p-3 text-start"
            >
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
            </article>
          ))}
        </div>
      </div>

      {composing && (
        <form
          className="flex flex-col gap-2 border-t border-border p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const text = body.trim();
            if (!text || publish.isPending) return;
            publish.mutate(
              { title: title.trim(), body: text },
              {
                onSuccess: () => {
                  setTitle("");
                  setBody("");
                  setComposing(false);
                  toast.success(t("announcements.form.published"));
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
