import type { ForumCapabilities } from "./types";

const KEYS: (keyof ForumCapabilities)[] = [
  "can_create",
  "can_update",
  "can_archive",
  "can_restore",
  "can_manage_members",
  "can_manage_admins",
  "can_create_groups",
  "can_update_groups",
  "can_delete_groups",
  "can_archive_groups",
  "can_restore_groups",
  "can_publish_announcements",
  "can_delete_announcements",
  "can_review_reports",
];

export function emptyCapabilities(): ForumCapabilities {
  return {
    can_create: false,
    can_update: false,
    can_archive: false,
    can_restore: false,
    can_manage_members: false,
    can_manage_admins: false,
    can_create_groups: false,
    can_update_groups: false,
    can_delete_groups: false,
    can_archive_groups: false,
    can_restore_groups: false,
    can_publish_announcements: false,
    can_delete_announcements: false,
    can_review_reports: false,
  };
}

export function readCapabilities(value: unknown): ForumCapabilities {
  const source =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const caps = emptyCapabilities();
  for (const key of KEYS) caps[key] = Boolean(source[key]);
  return caps;
}

/** Either the API flag or the dashboard permission key is enough to show the action. */
export function mergeCapabilities(
  apiCaps: ForumCapabilities | undefined,
  permissionCaps: ForumCapabilities,
): ForumCapabilities {
  const merged = emptyCapabilities();
  for (const key of KEYS) {
    if (key === "can_publish_announcements" || key === "can_delete_announcements") {
      merged[key] = Boolean(apiCaps?.[key]);
      continue;
    }
    merged[key] = Boolean(apiCaps?.[key] || permissionCaps[key]);
  }
  return merged;
}

export function canManageForum(caps: ForumCapabilities) {
  return (
    caps.can_update ||
    caps.can_archive ||
    caps.can_restore ||
    caps.can_manage_admins ||
    caps.can_create_groups ||
    caps.can_update_groups ||
    caps.can_delete_groups ||
    caps.can_archive_groups ||
    caps.can_restore_groups
  );
}

export function canSeeGroups(caps: ForumCapabilities) {
  return (
    caps.can_create_groups ||
    caps.can_update_groups ||
    caps.can_delete_groups ||
    caps.can_archive_groups ||
    caps.can_restore_groups
  );
}
