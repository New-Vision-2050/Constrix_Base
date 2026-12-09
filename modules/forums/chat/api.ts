import type { AxiosResponse } from "axios";
import { forumClient, readList, readPayload } from "../api/client";
import { readCapabilities } from "./capabilities";
import type {
  ChatAnnouncement,
  ChatForum,
  ChatMessage,
  ChatSender,
  ForumCapabilities,
  ForumHome,
  MessagePage,
  SendMessageInput,
} from "./types";

export async function getVisibleForums() {
  const response = await forumClient.get("/forums", {
    params: { scope: "visible", per_page: 50 },
  });
  return {
    ...readList<ChatForum>(response),
    capabilities: readCapabilities(response.data?.capabilities),
  };
}

export async function getForumHome(forumId: string): Promise<ForumHome> {
  const response = await forumClient.get(`/forums/${forumId}/overview`);
  const home = readPayload<ForumHome>(response) ?? {
    forum: { id: forumId, name: "" },
  };
  const raw = (home.capabilities ??
    response.data?.capabilities) as ForumCapabilities | undefined;
  return { ...home, capabilities: readCapabilities(raw) };
}

function readMessages(response: AxiosResponse): MessagePage {
  const data = response?.data ?? {};
  const payload = data.payload;
  let items: ChatMessage[] = [];
  let hasMore = Boolean(data.has_more);

  if (Array.isArray(payload)) {
    items = payload;
  } else if (payload && typeof payload === "object") {
    const record = payload as {
      messages?: ChatMessage[];
      data?: ChatMessage[];
      has_more?: boolean;
    };
    if (Array.isArray(record.messages)) items = record.messages;
    else if (Array.isArray(record.data)) items = record.data;
    if (typeof record.has_more === "boolean") hasMore = record.has_more;
  }

  if (data.pagination?.next_page) hasMore = true;
  return { items, has_more: hasMore };
}

/**
 * Messages and read use `/groups/{groupId}/...`.
 * The nested `/forums/{forumId}/groups/{groupId}/...` route passes the forum id
 * into the group argument, so the API looks up a group that does not exist.
 */
export async function getGroupMessages(
  _forumId: string,
  groupId: string,
  beforeId?: string,
) {
  const response = await forumClient.get(`/groups/${groupId}/messages`, {
    params: { limit: 30, before_id: beforeId || undefined },
  });
  return readMessages(response);
}

export async function sendGroupMessage(
  _forumId: string,
  groupId: string,
  input: SendMessageInput,
) {
  const body = new FormData();
  body.append("type", input.type);
  if (input.body) body.append("body", input.body);
  if (input.attachments?.length) {
    for (const file of input.attachments) body.append("attachments[]", file);
  } else if (input.attachment) {
    body.append("attachment", input.attachment);
  }
  if (input.duration_seconds) {
    body.append("duration_seconds", input.duration_seconds);
  }
  if (input.reply_to_id) body.append("reply_to_id", input.reply_to_id);
  if (input.mentions?.length) body.append("mentions", JSON.stringify(input.mentions));
  const response = await forumClient.post(`/groups/${groupId}/messages`, body);
  return readPayload<ChatMessage>(response);
}

export async function emailGroupMessages(
  _forumId: string,
  groupId: string,
  input: { subject: string; body: string; message_ids: string[]; mentions: string[] },
) {
  const response = await forumClient.post(`/groups/${groupId}/messages/email`, input);
  return readPayload<{ subject: string; to: string[]; cc: string[]; message_ids: string[] }>(response);
}

export async function forwardGroupMessage(
  _forumId: string,
  groupId: string,
  messageId: string,
  targetGroupId: string,
) {
  const response = await forumClient.post(
    `/groups/${groupId}/messages/${messageId}/forward`,
    { target_group_id: targetGroupId },
  );
  return readPayload<ChatMessage>(response);
}

export async function toggleMessageReaction(
  _forumId: string,
  groupId: string,
  messageId: string,
  emoji: string,
) {
  const response = await forumClient.post(
    `/groups/${groupId}/messages/${messageId}/reactions`,
    { emoji },
  );
  return readPayload<ChatMessage>(response);
}

export async function editGroupMessage(
  _forumId: string,
  groupId: string,
  messageId: string,
  body: string,
  mentions: string[] = [],
) {
  const response = await forumClient.put(
    `/groups/${groupId}/messages/${messageId}`,
    { body, mentions },
  );
  return readPayload<ChatMessage>(response);
}

export async function getGroupMentions(groupId: string, search?: string) {
  const response = await forumClient.get(`/groups/${groupId}/mentions`, {
    params: search ? { search } : undefined,
  });
  const list = readList<ChatSender>(response);
  return list.items;
}

export async function deleteGroupMessage(
  _forumId: string,
  groupId: string,
  messageId: string,
) {
  const response = await forumClient.delete(
    `/groups/${groupId}/messages/${messageId}`,
  );
  return readPayload<ChatMessage>(response);
}

export async function markGroupRead(_forumId: string, groupId: string) {
  await forumClient.post(`/groups/${groupId}/read`);
}

export async function getChatAnnouncements(forumId: string) {
  const response = await forumClient.get(
    `/forums/${forumId}/announcements`,
    { params: { per_page: 30 } },
  );
  const list = readList<ChatAnnouncement>(response);
  return {
    ...list,
    unread_count: Number(response.data?.unread_count ?? 0),
  };
}

export async function markAnnouncementsRead(forumId: string) {
  await forumClient.post(`/forums/${forumId}/announcements/read`, {});
}

export async function getForumMentions(forumId: string) {
  const response = await forumClient.get(`/forums/${forumId}/mentions`);
  return readList<ChatSender>(response).items;
}

export async function emailForumAnnouncements(
  forumId: string,
  input: {
    subject: string;
    body: string;
    announcement_ids: string[];
    to?: string[];
    to_all?: boolean;
    mentions: string[];
  },
) {
  const response = await forumClient.post(`/forums/${forumId}/announcements/email`, input);
  return readPayload<{ subject: string; to: string[]; cc: string[]; announcement_ids: string[] }>(response);
}

export async function publishChatAnnouncement(
  forumId: string,
  input: { title?: string; body: string },
) {
  const response = await forumClient.post(`/forums/${forumId}/announcements`, {
    title: input.title?.trim() || null,
    body: input.body,
    status: "published",
    notify: true,
  });
  return readPayload<ChatAnnouncement>(response);
}
