"use client";

import { useEffect } from "react";
import { ChevronLeft, Loader2, Megaphone } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatChatTime } from "./time";
import { useChatAnnouncements, useMarkAnnouncementsRead } from "./hooks";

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
    </div>
  );
}
