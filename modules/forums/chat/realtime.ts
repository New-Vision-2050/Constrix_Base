"use client";

import { useEffect, useRef } from "react";
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { getCookie } from "cookies-next";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { baseURL } from "@/config/axios-config";
import { getCurrentHost } from "@/utils/get-current-host";
import { forumKeys } from "../query-keys";
import { markGroupRead } from "./api";
import { appendChatMessage, replaceChatMessage } from "./hooks";
import type { ChatMessage, MessagePage } from "./types";

type MembershipEvent = {
  forum_id?: string;
  group_id?: string;
  change?: "joined" | "removed" | "updated" | "group_deleted";
};

type CreatedEvent = {
  forum_id?: string;
  group_id?: string;
  message?: ChatMessage;
};

type DeletedEvent = {
  forum_id?: string;
  group_id?: string;
  message_id?: string;
  message?: ChatMessage;
};

/**
 * Private forum channels while the chat panel is open.
 * The shared company Echo has no forum auth endpoint, so this connection is separate.
 */
export function useForumChatRealtime({
  enabled,
  userId,
  forumId,
  groupId,
  onKicked,
}: {
  enabled: boolean;
  userId: string;
  forumId: string | null;
  groupId: string | null;
  onKicked: (groupId: string) => void;
}) {
  const queryClient = useQueryClient();
  const onKickedRef = useRef(onKicked);
  onKickedRef.current = onKicked;

  useEffect(() => {
    if (!enabled || !process.env.NEXT_PUBLIC_REVERB_KEY) return;

    let stopped = false;
    const holder: { echo: Echo<"reverb"> | null } = { echo: null };
    const openGroupId = groupId;
    const openForumId = forumId;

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

      if (userId) {
        echo
          .private(`forum.user.${userId}`)
          .listen(".forum.list.changed", () => {
            queryClient.invalidateQueries({
              queryKey: forumKeys.visibleForums(),
            });
          })
          .listen(".forum.group.activity", () => {
            queryClient.invalidateQueries({
              queryKey: forumKeys.visibleForums(),
            });
            if (openForumId) {
              queryClient.invalidateQueries({
                queryKey: forumKeys.overview(openForumId),
              });
            }
          })
          .listen(".forum.membership.changed", (event: MembershipEvent) => {
            if (openForumId) {
              queryClient.invalidateQueries({
                queryKey: forumKeys.overview(openForumId),
              });
            }
            if (event.group_id) {
              queryClient.invalidateQueries({
                queryKey: forumKeys.chatGroup(event.group_id),
              });
              if (openForumId) {
                queryClient.invalidateQueries({
                  queryKey: forumKeys.groupMembers(openForumId, event.group_id),
                });
              }
            }
            const kicked =
              event.change === "removed" || event.change === "group_deleted";
            if (kicked && event.group_id && event.group_id === openGroupId) {
              onKickedRef.current(event.group_id);
            }
          });
      }

      if (openForumId && openGroupId) {
        echo
          .private(`forum.group.${openGroupId}`)
          .listen(".forum.message.created", (event: CreatedEvent) => {
            const message = event.message;
            if (!message?.id) return;
            queryClient.setQueryData<InfiniteData<MessagePage>>(
              forumKeys.chatMessages(openForumId, openGroupId),
              (current) => appendChatMessage(current, message),
            );
            markGroupRead(openForumId, openGroupId).catch(() => undefined);
          })
          .listen(".forum.message.updated", (event: CreatedEvent) => {
            const message = event.message;
            if (!message?.id) return;
            queryClient.setQueryData<InfiniteData<MessagePage>>(
              forumKeys.chatMessages(openForumId, openGroupId),
              (current) => replaceChatMessage(current, message),
            );
          })
          .listen(".forum.message.reacted", (event: CreatedEvent) => {
            const message = event.message;
            if (!message?.id) return;
            queryClient.setQueryData<InfiniteData<MessagePage>>(
              forumKeys.chatMessages(openForumId, openGroupId),
              (current) => replaceChatMessage(current, message),
            );
          })
          .listen(".forum.message.deleted", (event: DeletedEvent) => {
            const message = event.message;
            if (!message?.id) return;
            queryClient.setQueryData<InfiniteData<MessagePage>>(
              forumKeys.chatMessages(openForumId, openGroupId),
              (current) => replaceChatMessage(current, message),
            );
          });
      }
    })();

    return () => {
      stopped = true;
      holder.echo?.disconnect();
    };
  }, [enabled, userId, forumId, groupId, queryClient]);
}
