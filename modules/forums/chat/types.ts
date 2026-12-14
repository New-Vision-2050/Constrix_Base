/** Employee chat shapes. These follow the mobile forum API, not the management screens. */

export type ChatSender = { id: string; name: string; avatar_url?: string | null };

export type ChatLastMessage = {
  id?: string;
  group_id?: string;
  group_name?: string;
  type?: string;
  preview?: string | null;
  sender?: ChatSender | null;
  created_at?: string | null;
};

export type ChatForum = {
  id: string;
  name: string;
  description?: string | null;
  logo_url?: string | null;
  unread_count?: number;
  groups_count?: number;
  last_message?: ChatLastMessage | null;
};

export type GroupAccess = {
  group_id?: string;
  is_member?: boolean;
  my_role?: "admin" | "member" | null;
  can_read?: boolean;
  can_send?: boolean;
  allowed_message_types?: Array<"text" | "image" | "voice" | "file">;
  can_manage?: boolean;
};

export type ChatGroup = {
  id: string;
  forum_id?: string;
  name: string;
  description?: string | null;
  icon_url?: string | null;
  members_count?: number;
  unread_count?: number;
  is_locked?: boolean;
  show_name_in_chat?: boolean;
  allow_images?: boolean;
  allow_voice?: boolean;
  allow_files?: boolean;
  allow_reactions?: boolean;
  allow_forward?: boolean;
  allow_polls?: boolean;
  max_pins?: number;
  last_message?: ChatLastMessage | null;
  access?: GroupAccess;
};

/** Role flags from GET /forums, overview, and access. A button is shown only when its flag is true. */
export type ForumCapabilities = {
  can_create: boolean;
  can_update: boolean;
  can_archive: boolean;
  can_restore: boolean;
  can_manage_members: boolean;
  can_manage_admins: boolean;
  can_create_groups: boolean;
  can_update_groups: boolean;
  can_delete_groups: boolean;
  can_archive_groups: boolean;
  can_restore_groups: boolean;
  can_publish_announcements: boolean;
  can_delete_announcements: boolean;
  can_review_reports: boolean;
};

export type ForumHome = {
  forum: {
    id: string;
    name: string;
    description?: string | null;
    logo_url?: string | null;
  };
  capabilities?: ForumCapabilities;
  announcements?: { unread_count?: number; latest?: unknown };
  my_groups?: ChatGroup[];
  other_groups?: ChatGroup[];
};

export type ChatAttachment = {
  id: number | string;
  url: string;
  name?: string;
  mime_type?: string;
  type?: "image" | "file" | "voice";
  size?: number;
};

export type ChatReply = {
  id: string;
  type?: string;
  preview?: string | null;
  sender?: ChatSender | null;
  is_deleted?: boolean;
};

export type ChatPollOption = {
  id: string;
  label: string;
  votes: number;
  user_ids: string[];
};

export type ChatPoll = {
  closes_at?: string | null;
  closed?: boolean;
  total?: number;
  options: ChatPollOption[];
};

export type ChatMessage = {
  id: string;
  forum_id?: string;
  group_id?: string;
  type: "text" | "image" | "voice" | "file" | "poll" | "deleted" | string;
  body?: string | null;
  mentions?: ChatSender[];
  duration_seconds?: string | number | null;
  sender: ChatSender;
  forwarded_from?: { name?: string | null; group?: string | null } | null;
  attachments?: ChatAttachment[];
  reactions?: Array<{ emoji: string; count: number; user_ids: string[] }>;
  poll?: ChatPoll | null;
  pinned_at?: string | null;
  scheduled_for?: string | null;
  reply_to?: ChatReply | null;
  can_see_readers?: boolean;
  is_deleted?: boolean;
  edited_at?: string | null;
  deleted_at?: string | null;
  created_at: string;
};

export type MessagePage = {
  items: ChatMessage[];
  has_more: boolean;
  pins?: ChatMessage[];
};

export type ChatAnnouncement = {
  id: string;
  title: string;
  body?: string | null;
  status?: string;
  author?: ChatSender | null;
  attachments?: ChatAttachment[];
  is_read?: boolean;
  requires_ack?: boolean;
  ack_count?: number;
  ack_total?: number;
  acknowledged?: boolean;
  scheduled_for?: string | null;
  replies_count?: number;
  reactions?: Array<{ emoji: string; count: number; user_ids: string[] }>;
  created_at: string;
};

export type AnnouncementReply = {
  id: string;
  announcement_id?: string;
  body: string;
  author?: ChatSender | null;
  created_at?: string | null;
};

export type SendMessageInput = {
  type: "text" | "image" | "voice" | "file" | "poll";
  body?: string;
  attachment?: File;
  attachments?: File[];
  duration_seconds?: string;
  reply_to_id?: string;
  mentions?: string[];
  options?: string[];
  scheduled_for?: string;
};
