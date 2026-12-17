"use client";

import { useEffect, useMemo, useState } from "react";
import { MessagesSquare } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import useUserData from "@/hooks/use-user-data";
import { PERMISSIONS } from "@/lib/permissions/permission-names";
import { usePermissions } from "@/lib/permissions/client/permissions-provider";
import { isForbidden } from "../api/client";
import { formatNumber } from "../utils/format";
import type { ForumGroup } from "../types";
import AnnouncementsView from "./AnnouncementsView";
import { canManageForum, mergeCapabilities } from "./capabilities";
import ChatAdminsView from "./ChatAdminsView";
import ChatEditForumView from "./ChatEditForumView";
import ChatGroupEditor from "./ChatGroupEditor";
import ChatManageView from "./ChatManageView";
import ForumHomeView from "./ForumHomeView";
import ForumsListView from "./ForumsListView";
import GroupChatView from "./GroupChatView";
import { useForumHome, useVisibleForums } from "./hooks";
import { setOpenForumGroup } from "./notification-store";
import { useForumChatRealtime } from "./realtime";
import type { ChatForum, ChatGroup, ForumCapabilities } from "./types";

type Screen =
  | { name: "forums" }
  | { name: "forum"; forum: ChatForum }
  | { name: "announcements"; forum: ChatForum }
  | { name: "chat"; forum: ChatForum; group: ChatGroup }
  | { name: "manage"; forum: ChatForum }
  | { name: "editForum"; forum: ChatForum }
  | { name: "admins"; forum: ChatForum }
  | { name: "groupForm"; forum: ChatForum; group: ForumGroup | null };

/**
 * Employee forum chat. Fixed on every logged-in page.
 * Opens the forums this person can see, then a group, then the messages.
 * Forum management stays on its own screens.
 */
export default function ForumChatWidget() {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const { can } = usePermissions();
  const { data: me } = useUserData();
  const userId = me?.payload?.id ?? "";
  const [open, setOpen] = useState(false);
  const [screen, setScreen] = useState<Screen>({ name: "forums" });

  useEffect(() => {
    setOpenForumGroup(open && screen.name === "chat" ? screen.group.id : null);
  }, [open, screen]);

  useEffect(() => {
    function onOpenNotice(event: Event) {
      const detail = (event as CustomEvent<{
        forumId?: string;
        groupId?: string;
        kind?: string;
        title?: string;
      }>).detail;
      setOpen(true);
      if (!detail?.forumId) {
        setScreen({ name: "forums" });
        return;
      }
      const forum = { id: detail.forumId, name: detail.title || "" };
      if (detail.groupId) {
        setScreen({
          name: "chat",
          forum,
          group: { id: detail.groupId, name: detail.title || "" },
        });
        return;
      }
      setScreen({
        name: detail.kind === "announcement" ? "announcements" : "forum",
        forum,
      });
    }
    window.addEventListener("constrix-forum-open", onOpenNotice);
    return () => window.removeEventListener("constrix-forum-open", onOpenNotice);
  }, []);

  const forumsQuery = useVisibleForums();
  const forumsDenied =
    forumsQuery.isError && isForbidden(forumsQuery.error);
  const forums = forumsDenied ? [] : (forumsQuery.data?.items ?? []);
  const unread = forums.reduce(
    (sum, forum) => sum + (forum.unread_count ?? 0),
    0,
  );

  const openForumId =
    screen.name === "forums" ? null : screen.forum.id;
  const openGroupId = screen.name === "chat" ? screen.group.id : null;
  const homeQuery = useForumHome(
    openForumId ?? "",
    open && screen.name !== "forums",
  );

  const kickedForumId = openForumId;
  useForumChatRealtime({
    enabled: open,
    userId,
    forumId: openForumId,
    groupId: openGroupId,
    onKicked: () => {
      if (!kickedForumId) return;
      const forum = screen.name === "forums" ? null : screen.forum;
      if (!forum) return;
      toast.info(t("chat.removed"));
      setScreen({ name: "forum", forum });
    },
  });

  const permissionCaps: ForumCapabilities = {
    can_create: can(PERMISSIONS.forum.create),
    can_update: can(PERMISSIONS.forum.update),
    can_archive: can(PERMISSIONS.forum.archive),
    can_restore: can(PERMISSIONS.forum.restore),
    can_manage_members: can(PERMISSIONS.forum.member.update),
    can_manage_admins: can(PERMISSIONS.forum.admin.update),
    can_create_groups: can(PERMISSIONS.forum.group.create),
    can_update_groups: can(PERMISSIONS.forum.group.update),
    can_delete_groups: can(PERMISSIONS.forum.group.delete),
    can_archive_groups: can(PERMISSIONS.forum.group.archive),
    can_restore_groups: can(PERMISSIONS.forum.group.restore),
    can_publish_announcements: can(PERMISSIONS.forum.announcement.create),
    can_delete_announcements: can(PERMISSIONS.forum.announcement.delete),
    can_review_reports: can(PERMISSIONS.forum.report.update),
  };
  const capabilities = mergeCapabilities(
    homeQuery.data?.capabilities ?? forumsQuery.data?.capabilities,
    permissionCaps,
  );
  const showManage = canManageForum(capabilities);

  const activeForum = useMemo(() => {
    if (screen.name === "forums") return null;
    return forums.find((forum) => forum.id === screen.forum.id) ?? screen.forum;
  }, [forums, screen]);

  function close() {
    setOpen(false);
    setScreen({ name: "forums" });
  }

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-label={t("chat.title")}
          className="fixed bottom-4 end-4 z-40 flex h-[min(720px,calc(100dvh-5.5rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl"
        >
          {screen.name === "forums" && (
            <ForumsListView
              forums={forums}
              loading={forumsQuery.isLoading}
              error={forumsQuery.isError && !forumsDenied}
              onRetry={() => forumsQuery.refetch()}
              onOpen={(forum) => setScreen({ name: "forum", forum })}
              onClose={close}
            />
          )}

          {screen.name === "forum" && activeForum && (
            <ForumHomeView
              forum={activeForum}
              home={homeQuery.data ?? null}
              loading={homeQuery.isLoading}
              error={homeQuery.isError}
              onRetry={() => homeQuery.refetch()}
              onBack={() => setScreen({ name: "forums" })}
              onOpenGroup={(group) =>
                setScreen({ name: "chat", forum: activeForum, group })
              }
              onOpenAnnouncements={() =>
                setScreen({ name: "announcements", forum: activeForum })
              }
              showManage={showManage}
              onManage={() => setScreen({ name: "manage", forum: activeForum })}
            />
          )}

          {screen.name === "manage" && (
            <ChatManageView
              forumId={screen.forum.id}
              caps={capabilities}
              onBack={() => setScreen({ name: "forum", forum: screen.forum })}
              onEditForum={() =>
                setScreen({ name: "editForum", forum: screen.forum })
              }
              onAdmins={() => setScreen({ name: "admins", forum: screen.forum })}
              onCreateGroup={() =>
                setScreen({ name: "groupForm", forum: screen.forum, group: null })
              }
              onEditGroup={(group) =>
                setScreen({ name: "groupForm", forum: screen.forum, group })
              }
            />
          )}

          {screen.name === "editForum" && (
            <ChatEditForumView
              forumId={screen.forum.id}
              initialName={screen.forum.name}
              initialDescription={screen.forum.description ?? ""}
              onBack={() => setScreen({ name: "manage", forum: screen.forum })}
            />
          )}

          {screen.name === "admins" && (
            <ChatAdminsView
              forumId={screen.forum.id}
              onBack={() => setScreen({ name: "manage", forum: screen.forum })}
            />
          )}

          {screen.name === "groupForm" && (
            <ChatGroupEditor
              forumId={screen.forum.id}
              group={screen.group}
              caps={capabilities}
              onBack={() => setScreen({ name: "manage", forum: screen.forum })}
            />
          )}

          {screen.name === "announcements" && (
            <AnnouncementsView
              forumId={screen.forum.id}
              userId={userId}
              onBack={() => setScreen({ name: "forum", forum: screen.forum })}
            />
          )}

          {screen.name === "chat" && (
            <GroupChatView
              forumId={screen.forum.id}
              group={screen.group}
              userId={userId}
              onBack={() => setScreen({ name: "forum", forum: screen.forum })}
            />
          )}
        </section>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("chat.open")}
          className="fixed bottom-6 end-4 z-40 flex size-14 items-center justify-center rounded-full bg-primary-solid text-white shadow-lg shadow-primary/25 hover:bg-primary-solid/90 sm:end-6"
        >
          <MessagesSquare className="size-6" />
          {unread > 0 && (
            <span className="absolute -top-1 -start-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold text-white">
              {unread > 99 ? "99+" : formatNumber(unread, locale)}
            </span>
          )}
        </button>
      )}
    </>
  );
}
