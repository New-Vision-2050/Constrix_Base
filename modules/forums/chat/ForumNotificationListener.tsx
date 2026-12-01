"use client";

import { useEffect } from "react";
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { getCookie } from "cookies-next";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { baseURL } from "@/config/axios-config";
import { getCurrentHost } from "@/utils/get-current-host";
import useUserData from "@/hooks/use-user-data";
import { useEcho } from "@/hooks/use-echo";
import { forumKeys } from "../query-keys";
import { isForumGroupOpen, useForumNotices } from "./notification-store";

type ActivityEvent = {
  forum_id?: string;
  group_id?: string;
  group_name?: string;
  last_message?: {
    type?: string;
    preview?: string;
    sender?: { id?: string; name?: string };
  };
};

type AnnouncementEvent = {
  forum_id?: string;
  announcement?: {
    id?: string;
    title?: string;
    body?: string;
    author?: { id?: string; name?: string };
  };
};

type ListEvent = {
  forum_id?: string;
  forum_name?: string;
  change?: string;
};

function previewText(event: ActivityEvent) {
  const message = event.last_message;
  if (message?.preview) return message.preview;
  if (message?.type === "image") return "صورة";
  if (message?.type === "voice") return "رسالة صوتية";
  if (message?.type === "file") return "مستند";
  return "رسالة جديدة";
}

function chromeNotify(title: string, body: string) {
  if (typeof window === "undefined" || typeof Notification === "undefined") return;
  if (Notification.permission !== "granted" || !document.hidden) return;
  const notice = new Notification(title, { body });
  notice.onclick = () => {
    window.focus();
    notice.close();
  };
}

/**
 * Stays connected to Reverb after login.
 * Group messages arrive on forum.user.{userId}. Announcements arrive on
 * forum.announcements.{companyId}. The sender is not in the recipient list.
 */
export default function ForumNotificationListener() {
  const { data: me } = useUserData();
  const echoContext = useEcho();
  const queryClient = useQueryClient();
  const push = useForumNotices((state) => state.push);
  const userId = me?.payload?.id ?? "";
  const companyId = echoContext?.companyId ?? "";

  useEffect(() => {
    if (!userId || !process.env.NEXT_PUBLIC_REVERB_KEY) return;

    let stopped = false;
    const holder: { echo: Echo<"reverb"> | null } = { echo: null };

    (async () => {
      const token = getCookie("new-vision-token");
      if (!token || stopped) return;
      const host = await getCurrentHost();
      if (stopped) return;

      (window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher;
      const wsHost = process.env.NEXT_PUBLIC_API_BASE_URL
        ? new URL(process.env.NEXT_PUBLIC_API_BASE_URL).hostname
        : window.location.hostname;

      const echo = new Echo({
        broadcaster: "reverb",
        key: process.env.NEXT_PUBLIC_REVERB_KEY,
        wsHost,
        wsPort: process.env.NEXT_PUBLIC_REVERB_PORT
          ? Number(process.env.NEXT_PUBLIC_REVERB_PORT)
          : 80,
        wssPort: process.env.NEXT_PUBLIC_REVERB_WSS_PORT
          ? Number(process.env.NEXT_PUBLIC_REVERB_WSS_PORT)
          : 443,
        forceTLS: (process.env.NEXT_PUBLIC_REVERB_FORCE_TLS ?? "true") === "true",
        enabledTransports: ["ws", "wss"],
        authEndpoint: `${baseURL}/forum/broadcasting/auth`,
        auth: {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            ...(host ? { "X-Domain": host } : {}),
          },
        },
      });
      holder.echo = echo;
      if (stopped) {
        echo.disconnect();
        return;
      }

      const deliver = (
        notice: Omit<Parameters<typeof push>[0], never>,
        skipBecauseOpen: boolean,
      ) => {
        queryClient.invalidateQueries({ queryKey: forumKeys.visibleForums() });
        if (skipBecauseOpen) return;
        push(notice);
        toast.info(notice.title, { description: notice.body });
        chromeNotify(notice.title, notice.body);
      };

      echo.private(`forum.user.${userId}`).listen(
        ".forum.group.activity",
        (event: ActivityEvent) => {
          const sender = event.last_message?.sender?.name || "رسالة جديدة";
          const groupName = event.group_name ? ` · ${event.group_name}` : "";
          deliver(
            {
              kind: "message",
              title: `${sender}${groupName}`,
              body: previewText(event),
              forumId: event.forum_id,
              groupId: event.group_id,
            },
            isForumGroupOpen(event.group_id),
          );
        },
      ).listen(".forum.list.changed", (event: ListEvent) => {
        if (event.change !== "published") {
          queryClient.invalidateQueries({ queryKey: forumKeys.visibleForums() });
          return;
        }
        deliver(
          {
            kind: "forum",
            title: event.forum_name || "منتدى جديد",
            body: "تم نشر منتدى يمكنك فتحه",
            forumId: event.forum_id,
          },
          false,
        );
      });

      if (companyId) {
        echo.private(`forum.announcements.${companyId}`).listen(
          ".forum.announcement.published",
          (event: AnnouncementEvent) => {
            const authorId = event.announcement?.author?.id;
            if (authorId && authorId === userId) return;
            deliver(
              {
                kind: "announcement",
                title: event.announcement?.author?.name || "إعلان جديد",
                body: event.announcement?.title || "إعلان جديد",
                forumId: event.forum_id,
              },
              false,
            );
          },
        );
      }
    })();

    return () => {
      stopped = true;
      holder.echo?.disconnect();
    };
  }, [userId, companyId, push, queryClient]);

  return null;
}
