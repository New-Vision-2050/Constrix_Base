"use client";

import { useState } from "react";
import { IconButton } from "@mui/material";
import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { useForumNotices } from "@/modules/forums/chat/notification-store";

const Notificatione = () => {
  const t = useTranslations("Forums");
  const [open, setOpen] = useState(false);
  const items = useForumNotices((state) => state.items);
  const unread = useForumNotices((state) => state.unread);
  const markAllRead = useForumNotices((state) => state.markAllRead);

  function toggle() {
    setOpen((current) => !current);
    if (!open) markAllRead();
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => undefined);
    }
  }

  function openNotice(notice: (typeof items)[number]) {
    setOpen(false);
    window.dispatchEvent(
      new CustomEvent("constrix-forum-open", {
        detail: {
          forumId: notice.forumId,
          groupId: notice.groupId,
          kind: notice.kind,
          title: notice.title,
        },
      }),
    );
  }

  return (
    <div className="relative">
      <IconButton onClick={toggle} aria-label={t("chat.notifyTitle")}>
        <Bell />
        {unread > 0 && (
          <span className="absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </IconButton>
      {open && (
        <div className="absolute end-0 top-12 z-50 w-80 overflow-hidden rounded-2xl border border-border bg-background shadow-xl">
          <div className="border-b border-border px-4 py-3 text-sm font-semibold">
            {t("chat.notifyTitle")}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                {t("chat.notifyEmpty")}
              </p>
            )}
            {items.map((notice) => (
              <button
                key={notice.id}
                type="button"
                onClick={() => openNotice(notice)}
                className="flex w-full flex-col gap-0.5 border-b border-border px-4 py-3 text-start hover:bg-accent"
              >
                <span className="truncate text-sm font-semibold">{notice.title}</span>
                <span className="truncate text-xs text-muted-foreground">{notice.body}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Notificatione;
