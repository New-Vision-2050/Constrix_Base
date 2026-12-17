import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { forumKeys } from "../query-keys";
import {
  acknowledgeAnnouncement,
  deleteAnnouncementReply,
  getAnnouncementReplies,
  reactToAnnouncement,
  replyToAnnouncement,
  createGroupTask,
  emailOrDownloadMinutes,
  getChatAnnouncements,
  getForumMentions,
  emailForumAnnouncements,
  pinGroupMessage,
  remindGroupMessage,
  voteGroupPoll,
  getChatGroup,
  getForumHome,
  deleteGroupMessage,
  editGroupMessage,
  getGroupMentions,
  getGroupMessages,
  getVisibleForums,
  markAnnouncementsRead,
  markGroupRead,
  publishChatAnnouncement,
  sendGroupMessage,
  emailGroupMessages,
  toggleMessageReaction,
  forwardGroupMessage,
} from "./api";
import type { ChatAnnouncement, ChatMessage, MessagePage, SendMessageInput } from "./types";

export function useVisibleForums() {
  return useQuery({
    queryKey: forumKeys.visibleForums(),
    queryFn: getVisibleForums,
    refetchOnWindowFocus: false,
  });
}

export function useForumHome(forumId: string, enabled = true) {
  return useQuery({
    queryKey: forumKeys.overview(forumId),
    queryFn: () => getForumHome(forumId),
    enabled: Boolean(forumId) && enabled,
    refetchOnWindowFocus: false,
  });
}

export function useChatGroup(groupId: string) {
  return useQuery({
    queryKey: forumKeys.chatGroup(groupId),
    queryFn: () => getChatGroup(groupId),
    enabled: Boolean(groupId),
    refetchOnWindowFocus: false,
  });
}

export function useGroupMessages(forumId: string, groupId: string) {
  return useInfiniteQuery({
    queryKey: forumKeys.chatMessages(forumId, groupId),
    queryFn: ({ pageParam }) =>
      getGroupMessages(forumId, groupId, pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => {
      if (!last.has_more || last.items.length === 0) return undefined;
      return last.items[0]?.id;
    },
    enabled: Boolean(forumId && groupId),
    refetchOnWindowFocus: false,
  });
}

export function appendChatMessage(
  current: InfiniteData<MessagePage> | undefined,
  message: ChatMessage,
): InfiniteData<MessagePage> {
  if (!message?.id) return current ?? { pages: [], pageParams: [] };
  if (!current || current.pages.length === 0) {
    return {
      pages: [{ items: [message], has_more: false }],
      pageParams: [undefined],
    };
  }
  const already = current.pages.some((page) =>
    page.items.some((item) => item.id === message.id),
  );
  if (already) return current;
  const [latest, ...older] = current.pages;
  return {
    ...current,
    pages: [{ ...latest, items: [...latest.items, message] }, ...older],
  };
}

export function replaceChatMessage(
  current: InfiniteData<MessagePage> | undefined,
  message: ChatMessage,
) {
  if (!current || !message?.id) return current;
  return {
    ...current,
    pages: current.pages.map((page) => ({
      ...page,
      items: page.items.map((item) => (item.id === message.id ? message : item)),
    })),
  };
}

export function dropChatMessage(
  current: InfiniteData<MessagePage> | undefined,
  messageId: string,
) {
  if (!current) return current;
  return {
    ...current,
    pages: current.pages.map((page) => ({
      ...page,
      items: page.items.filter((item) => item.id !== messageId),
    })),
  };
}

export function useGroupMentions(groupId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...forumKeys.root, groupId, "mentions"],
    queryFn: () => getGroupMentions(groupId),
    enabled: Boolean(groupId) && enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useSendMessage(forumId: string, groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SendMessageInput) =>
      sendGroupMessage(forumId, groupId, input),
    onSuccess: (message) => {
      if (!message?.id) {
        queryClient.invalidateQueries({
          queryKey: forumKeys.chatMessages(forumId, groupId),
        });
        return;
      }
      if (message.scheduled_for) return;
      queryClient.setQueryData<InfiniteData<MessagePage>>(
        forumKeys.chatMessages(forumId, groupId),
        (current) => appendChatMessage(current, message),
      );
    },
  });
}

export function useEditMessage(forumId: string, groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { messageId: string; body: string; mentions?: string[] }) =>
      editGroupMessage(forumId, groupId, input.messageId, input.body, input.mentions ?? []),
    onSuccess: (message) => {
      if (!message?.id) return;
      queryClient.setQueryData<InfiniteData<MessagePage>>(
        forumKeys.chatMessages(forumId, groupId),
        (current) => replaceChatMessage(current, message),
      );
    },
  });
}

export function useDeleteMessage(forumId: string, groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: string) =>
      deleteGroupMessage(forumId, groupId, messageId),
    onSuccess: (message) => {
      if (!message?.id) return;
      queryClient.setQueryData<InfiniteData<MessagePage>>(
        forumKeys.chatMessages(forumId, groupId),
        (current) => replaceChatMessage(current, message),
      );
    },
  });
}

export function useForwardMessage(forumId: string, groupId: string) {
  return useMutation({
    mutationFn: (input: { messageId: string; targetGroupId: string }) =>
      forwardGroupMessage(forumId, groupId, input.messageId, input.targetGroupId),
  });
}

export function useToggleReaction(forumId: string, groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { messageId: string; emoji: string }) =>
      toggleMessageReaction(forumId, groupId, input.messageId, input.emoji),
    onSuccess: (message) => {
      if (!message?.id) return;
      queryClient.setQueryData<InfiniteData<MessagePage>>(
        forumKeys.chatMessages(forumId, groupId),
        (current) => replaceChatMessage(current, message),
      );
    },
  });
}

export function useEmailGroupMessages(forumId: string, groupId: string) {
  return useMutation({
    mutationFn: (input: { subject: string; body: string; message_ids: string[]; mentions: string[] }) =>
      emailGroupMessages(forumId, groupId, input),
  });
}

export function useMarkGroupRead(forumId: string, groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markGroupRead(forumId, groupId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: forumKeys.visibleForums() });
      queryClient.invalidateQueries({ queryKey: forumKeys.overview(forumId) });
    },
  });
}

export function useChatAnnouncements(forumId: string) {
  return useQuery({
    queryKey: forumKeys.chatAnnouncements(forumId),
    queryFn: () => getChatAnnouncements(forumId),
    enabled: Boolean(forumId),
    refetchOnWindowFocus: false,
  });
}

export function useForumMentions(forumId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...forumKeys.root, forumId, "mentions"],
    queryFn: () => getForumMentions(forumId),
    enabled: Boolean(forumId) && enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useEmailAnnouncements(forumId: string) {
  return useMutation({
    mutationFn: (input: {
      subject: string;
      body: string;
      announcement_ids: string[];
      to?: string[];
      to_all?: boolean;
      mentions: string[];
    }) => emailForumAnnouncements(forumId, input),
  });
}

export function usePinMessage(forumId: string, groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { messageId: string; pinned: boolean }) =>
      pinGroupMessage(groupId, input.messageId, input.pinned),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: forumKeys.chatMessages(forumId, groupId),
      });
    },
  });
}

export function useVotePoll(forumId: string, groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { messageId: string; optionId: string }) =>
      voteGroupPoll(groupId, input.messageId, input.optionId),
    onSuccess: (message) => {
      if (!message?.id) return;
      queryClient.setQueryData<InfiniteData<MessagePage>>(
        forumKeys.chatMessages(forumId, groupId),
        (current) => replaceChatMessage(current, message),
      );
    },
  });
}

export function useRemindMessage(groupId: string) {
  return useMutation({
    mutationFn: (input: { messageId: string; user_id: string; remind_at: string }) =>
      remindGroupMessage(groupId, input.messageId, {
        user_id: input.user_id,
        remind_at: input.remind_at,
      }),
  });
}

export function useCreateTask(groupId: string) {
  return useMutation({
    mutationFn: (input: {
      title: string;
      body?: string;
      assignee_id: string;
      message_ids: string[];
      due_at?: string;
    }) => createGroupTask(groupId, input),
  });
}

export function useMinutes(groupId: string) {
  return useMutation({
    mutationFn: (input: {
      subject: string;
      body: string;
      message_ids: string[];
      mentions: string[];
      delivery: "email" | "download";
    }) => emailOrDownloadMinutes(groupId, input),
  });
}

export function useAnnouncementReplies(forumId: string, announcementId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...forumKeys.chatAnnouncements(forumId), announcementId, "replies"],
    queryFn: () => getAnnouncementReplies(forumId, announcementId),
    enabled: Boolean(forumId && announcementId) && enabled,
    refetchOnWindowFocus: false,
  });
}

export function useReplyToAnnouncement(forumId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { announcementId: string; body: string }) =>
      replyToAnnouncement(forumId, input.announcementId, input.body),
    onSuccess: (_reply, input) => {
      queryClient.invalidateQueries({ queryKey: forumKeys.chatAnnouncements(forumId) });
      queryClient.invalidateQueries({
        queryKey: [...forumKeys.chatAnnouncements(forumId), input.announcementId, "replies"],
      });
    },
  });
}

export function useDeleteAnnouncementReply(forumId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { announcementId: string; replyId: string }) =>
      deleteAnnouncementReply(forumId, input.announcementId, input.replyId),
    onSuccess: (_result, input) => {
      queryClient.invalidateQueries({ queryKey: forumKeys.chatAnnouncements(forumId) });
      queryClient.invalidateQueries({
        queryKey: [...forumKeys.chatAnnouncements(forumId), input.announcementId, "replies"],
      });
    },
  });
}

export function useReactToAnnouncement(forumId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { announcementId: string; emoji: string }) =>
      reactToAnnouncement(forumId, input.announcementId, input.emoji),
    onSuccess: (announcement) => {
      if (!announcement?.id) {
        queryClient.invalidateQueries({ queryKey: forumKeys.chatAnnouncements(forumId) });
        return;
      }
      queryClient.setQueryData(
        forumKeys.chatAnnouncements(forumId),
        (current: { items?: ChatAnnouncement[]; unread_count?: number } | undefined) => {
          if (!current?.items) return current;
          return {
            ...current,
            items: current.items.map((item) =>
              item.id === announcement.id ? { ...item, ...announcement } : item,
            ),
          };
        },
      );
    },
  });
}

export function useAcknowledgeAnnouncement(forumId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (announcementId: string) => acknowledgeAnnouncement(forumId, announcementId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: forumKeys.chatAnnouncements(forumId),
      });
    },
  });
}

export function usePublishChatAnnouncement(forumId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      title?: string;
      body: string;
      requires_ack?: boolean;
      ack_all?: boolean;
      scheduled_for?: string;
    }) => publishChatAnnouncement(forumId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: forumKeys.chatAnnouncements(forumId),
      });
      queryClient.invalidateQueries({ queryKey: forumKeys.overview(forumId) });
      queryClient.invalidateQueries({ queryKey: forumKeys.announcementsRoot });
    },
  });
}

export function useMarkAnnouncementsRead(forumId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAnnouncementsRead(forumId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: forumKeys.chatAnnouncements(forumId),
      });
      queryClient.invalidateQueries({ queryKey: forumKeys.overview(forumId) });
      queryClient.invalidateQueries({ queryKey: forumKeys.visibleForums() });
    },
  });
}
