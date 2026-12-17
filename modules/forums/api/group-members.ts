import { forumClient, readList } from "./client";
import type { GroupMember, GroupMemberRole, SendSettingsBody } from "../types";

export async function getGroupMembers(_forumId: string, groupId: string) {
  const response = await forumClient.get(`/groups/${groupId}/members`);
  return readList<GroupMember>(response);
}

export async function putGroupMembers(
  _forumId: string,
  groupId: string,
  members: { user_id: string; role: GroupMemberRole }[],
) {
  await forumClient.put(`/groups/${groupId}/members`, { members });
}

/** Adds people and leaves everyone already in the group. */
export async function addGroupMembers(
  _forumId: string,
  groupId: string,
  userIds: string[],
) {
  const response = await forumClient.post(`/groups/${groupId}/members`, {
    user_ids: userIds,
  });
  return readList<GroupMember>(response);
}

export async function putSendSettings(
  _forumId: string,
  groupId: string,
  body: SendSettingsBody,
) {
  await forumClient.put(`/groups/${groupId}/send-settings`, body);
}
