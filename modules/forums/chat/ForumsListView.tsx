"use client";

import { Loader2, MessagesSquare, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatNumber } from "../utils/format";
import { formatChatTime } from "./time";
import type { ChatForum } from "./types";

export default function ForumsListView({
  forums,
  loading,
  error,
  onRetry,
  onOpen,
  onClose,
}: {
  forums: ChatForum[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onOpen: (forum: ChatForum) => void;
  onClose: () => void;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();

  return (
    <div className="flex h-full flex-col">
      <header className="relative flex items-center justify-center border-b border-border px-4 py-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-primary">
          <MessagesSquare className="size-5" />
          {t("chat.title")}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("chat.close")}
          className="absolute start-3 flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground hover:bg-accent"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-3">
        {loading && (
          <div className="flex justify-center py-16 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground">
            <p>{t("chat.loadFailed")}</p>
            <button
              type="button"
              onClick={onRetry}
              className="text-sm font-medium text-primary"
            >
              {t("chat.retry")}
            </button>
          </div>
        )}

        {!loading && !error && forums.length === 0 && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {t("chat.emptyForums")}
          </p>
        )}

        <div className="flex flex-col gap-2">
          {!loading &&
            !error &&
            forums.map((forum) => {
              const unread = forum.unread_count ?? 0;
              return (
                <button
                  key={forum.id}
                  type="button"
                  onClick={() => onOpen(forum)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-3 py-3 text-start hover:border-primary/40"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <MessagesSquare className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-primary">
                      {forum.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {t("chat.groupsCount", {
                        count: formatNumber(forum.groups_count ?? 0, locale),
                      })}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-center gap-1">
                    <span className="text-[11px] text-muted-foreground">
                      {formatChatTime(forum.last_message?.created_at, locale)}
                    </span>
                    {unread > 0 && (
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-white">
                        {formatNumber(unread, locale)}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}
