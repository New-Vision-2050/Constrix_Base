"use client";

import { ChevronLeft, Loader2, Lock, Megaphone, MessagesSquare, Settings2, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatNumber } from "../utils/format";
import { formatChatTime } from "./time";
import type { ChatForum, ChatGroup, ForumHome } from "./types";

function GroupRow({
  group,
  onOpen,
}: {
  group: ChatGroup;
  onOpen: (group: ChatGroup) => void;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const locked = group.is_locked || group.access?.can_read === false;
  const unread = group.unread_count ?? 0;

  return (
    <button
      type="button"
      disabled={locked}
      onClick={() => onOpen(group)}
      className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-3 py-3 text-start disabled:cursor-default"
    >
      <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-primary">
        {group.icon_url && !locked ? (
          <img src={group.icon_url} alt="" className="size-full object-cover" />
        ) : locked ? (
          <Lock className="size-4" />
        ) : (
          <Users className="size-4" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-foreground">
            {group.name}
          </span>
          {unread > 0 && !locked && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white">
              {formatNumber(unread, locale)}
            </span>
          )}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {locked
            ? t("chat.locked")
            : group.last_message?.preview || group.description || ""}
        </span>
      </span>
      {!locked && (
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className="text-[11px] text-muted-foreground">
            {formatChatTime(group.last_message?.created_at, locale)}
          </span>
          <ChevronLeft className="size-4 text-muted-foreground ltr:rotate-180" />
        </span>
      )}
    </button>
  );
}

export default function ForumHomeView({
  forum,
  home,
  loading,
  error,
  onRetry,
  onBack,
  onOpenGroup,
  onOpenAnnouncements,
  showManage,
  onManage,
}: {
  forum: ChatForum;
  home: ForumHome | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onBack: () => void;
  onOpenGroup: (group: ChatGroup) => void;
  onOpenAnnouncements: () => void;
  showManage?: boolean;
  onManage?: () => void;
}) {
  const t = useTranslations("Forums");
  const myGroups = home?.my_groups ?? [];
  const otherGroups = home?.other_groups ?? [];
  const announcementUnread = home?.announcements?.unread_count ?? 0;
  const title = home?.forum?.name || forum.name;
  const description = home?.forum?.description || forum.description;

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white">
          <MessagesSquare className="size-5" />
        </span>
        <div className="min-w-0 flex-1 text-start">
          <h2 className="truncate text-base font-bold text-foreground">{title}</h2>
          {description && (
            <p className="truncate text-xs text-muted-foreground">{description}</p>
          )}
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

      <div className="flex-1 overflow-y-auto p-3">
        {loading && (
          <div className="flex justify-center py-16 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground">
            <p>{t("chat.loadFailed")}</p>
            <button type="button" onClick={onRetry} className="font-medium text-primary">
              {t("chat.retry")}
            </button>
          </div>
        )}

        {!loading && !error && (
          <div className="flex flex-col gap-4">
            {showManage && onManage && (
              <button
                type="button"
                onClick={onManage}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-primary px-4 py-2.5 text-sm font-semibold text-primary"
              >
                <Settings2 className="size-4" />
                {t("chat.manageTitle")}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAnnouncements}
              className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-3 py-3 text-start"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Megaphone className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">
                  {t("chat.announcements")}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {t("chat.announcementsHint")}
                </span>
              </span>
              {announcementUnread > 0 && (
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-white">
                  {announcementUnread}
                </span>
              )}
              <ChevronLeft className="size-4 text-muted-foreground ltr:rotate-180" />
            </button>

            <section className="flex flex-col gap-2">
              <h3 className="px-1 text-sm font-semibold">{t("chat.myGroups")}</h3>
              {myGroups.length === 0 && (
                <p className="px-1 text-xs text-muted-foreground">{t("chat.noGroups")}</p>
              )}
              {myGroups.map((group) => (
                <GroupRow key={group.id} group={group} onOpen={onOpenGroup} />
              ))}
            </section>

            {otherGroups.length > 0 && (
              <section className="flex flex-col gap-2">
                <h3 className="px-1 text-sm font-semibold">{t("chat.otherGroups")}</h3>
                {otherGroups.map((group) => (
                  <GroupRow key={group.id} group={{ ...group, is_locked: true }} onOpen={onOpenGroup} />
                ))}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
