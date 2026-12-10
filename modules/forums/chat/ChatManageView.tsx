"use client";

import { useState, type ReactNode } from "react";
import {
  Archive,
  ChevronLeft,
  Loader2,
  Pencil,
  Plus,
  Search,
  Settings2,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { formatNumber } from "../utils/format";
import { useForum, useArchiveForum, useRestoreForum } from "../hooks/use-forums";
import { useGroupStatusActions, useGroupsList } from "../hooks/use-groups";
import { useDebounced } from "../hooks/use-lookups";
import { forumKeys } from "../query-keys";
import { canSeeGroups } from "./capabilities";
import PanelHeader from "./PanelHeader";
import type { ForumCapabilities } from "./types";
import type { ForumGroup } from "../types";

export default function ChatManageView({
  forumId,
  caps,
  onBack,
  onEditForum,
  onAdmins,
  onCreateGroup,
  onEditGroup,
}: {
  forumId: string;
  caps: ForumCapabilities;
  onBack: () => void;
  onEditForum: () => void;
  onAdmins: () => void;
  onCreateGroup: () => void;
  onEditGroup: (group: ForumGroup) => void;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounced(searchInput);
  const [pending, setPending] = useState<
    | { kind: "archive-forum" }
    | { kind: "archive-group" | "delete-group"; group: ForumGroup }
    | null
  >(null);

  const forum = useForum(forumId);
  const showGroups = canSeeGroups(caps);
  const groups = useGroupsList(showGroups ? forumId : "", {
    search,
    status: "active",
    per_page: 50,
  });
  const groupActions = useGroupStatusActions(forumId);
  const archiveForum = useArchiveForum();
  const restoreForum = useRestoreForum();

  const archived = forum.data?.status === "archived";
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: forumKeys.overview(forumId) });
    queryClient.invalidateQueries({ queryKey: forumKeys.visibleForums() });
    queryClient.invalidateQueries({ queryKey: forumKeys.groupsRoot(forumId) });
  };

  function confirm() {
    if (!pending) return;
    const done = () => {
      toast.success(t("chat.saved"));
      setPending(null);
      refresh();
    };
    const fail = () => toast.error(t("common.saveFailed"));
    if (pending.kind === "archive-forum") {
      archiveForum.mutate(forumId, { onSuccess: done, onError: fail });
      return;
    }
    if (pending.kind === "archive-group") {
      groupActions.archive.mutate(pending.group.id, { onSuccess: done, onError: fail });
      return;
    }
    groupActions.remove.mutate(pending.group.id, { onSuccess: done, onError: fail });
  }

  const busy =
    archiveForum.isPending ||
    restoreForum.isPending ||
    groupActions.archive.isPending ||
    groupActions.remove.isPending;

  return (
    <div className="flex h-full flex-col">
      <PanelHeader
        title={t("chat.manageTitle")}
        subtitle={t("chat.manageSubtitle")}
        icon={<Settings2 className="size-5" />}
        onBack={onBack}
      />

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
        {caps.can_manage_admins && (
          <HubRow
            icon={<Shield className="size-4" />}
            label={t("chat.assignAdmins")}
            onClick={onAdmins}
          />
        )}
        {caps.can_update && (
          <HubRow
            icon={<Pencil className="size-4" />}
            label={t("chat.editForum")}
            onClick={onEditForum}
          />
        )}
        {archived && caps.can_restore && (
          <HubRow
            icon={<Archive className="size-4" />}
            label={t("chat.restoreForum")}
            onClick={() =>
              restoreForum.mutate(forumId, {
                onSuccess: () => {
                  toast.success(t("chat.saved"));
                  refresh();
                },
                onError: () => toast.error(t("common.saveFailed")),
              })
            }
          />
        )}
        {!archived && caps.can_archive && (
          <HubRow
            icon={<Archive className="size-4" />}
            label={t("chat.archiveForum")}
            onClick={() => setPending({ kind: "archive-forum" })}
          />
        )}

        {showGroups && (
          <section className="flex flex-col gap-2">
            <h3 className="px-1 pt-2 text-sm font-semibold">
              {t("chat.currentGroups")}
            </h3>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground end-3" />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={t("chat.searchGroups")}
                className="h-11 w-full rounded-2xl border border-border bg-background px-3 pe-9 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
              />
            </div>
            {groups.isLoading && (
              <div className="flex justify-center py-6 text-muted-foreground">
                <Loader2 className="size-5 animate-spin" />
              </div>
            )}
            {groups.isError && (
              <p className="px-1 text-xs text-muted-foreground">{t("chat.loadFailed")}</p>
            )}
            {!groups.isLoading && (groups.data?.items.length ?? 0) === 0 && (
              <p className="px-1 text-xs text-muted-foreground">
                {t("forum.groups.empty")}
              </p>
            )}
            {groups.data?.items.map((group) => (
              <div
                key={group.id}
                className="flex items-center gap-2 rounded-2xl border border-border bg-background px-3 py-3"
              >
                <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-primary">
                  {group.icon_url ? (
                    <img src={group.icon_url} alt="" className="size-full object-cover" />
                  ) : (
                    <Users className="size-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1 text-start">
                  <span className="block truncate text-sm font-semibold">
                    {group.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {t("chat.membersCount", {
                      count: formatNumber(group.members_count ?? 0, locale),
                    })}
                  </span>
                </span>
                {caps.can_update_groups && (
                  <IconButton label={t("common.edit")} onClick={() => onEditGroup(group)}>
                    <Pencil className="size-4" />
                  </IconButton>
                )}
                {caps.can_archive_groups && (
                  <IconButton
                    label={t("common.archive")}
                    onClick={() => setPending({ kind: "archive-group", group })}
                  >
                    <Archive className="size-4" />
                  </IconButton>
                )}
                {caps.can_delete_groups && (
                  <IconButton
                    label={t("common.delete")}
                    danger
                    onClick={() => setPending({ kind: "delete-group", group })}
                  >
                    <Trash2 className="size-4" />
                  </IconButton>
                )}
              </div>
            ))}
          </section>
        )}
      </div>

      {caps.can_create_groups && (
        <div className="border-t border-border p-3">
          <button
            type="button"
            onClick={onCreateGroup}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-semibold text-white"
          >
            <Plus className="size-4" />
            {t("chat.createGroup")}
          </button>
        </div>
      )}

      {pending && (
        <div className="border-t border-border bg-background p-3">
          <p className="text-sm font-semibold">
            {pending.kind === "delete-group"
              ? t("forum.groups.menu.delete")
              : t("list.archiveConfirmTitle")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {pending.kind === "delete-group"
              ? t("forum.groups.deleteConfirm")
              : pending.kind === "archive-group"
                ? t("forum.groups.archiveConfirm")
                : t("list.archiveConfirmBody")}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setPending(null)}
              className="h-10 flex-1 rounded-xl border border-border text-sm"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={confirm}
              className="h-10 flex-1 rounded-xl bg-primary text-sm font-semibold text-white disabled:opacity-60"
            >
              {t("common.confirm")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function HubRow({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-3 py-3 text-start"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-sm font-semibold text-primary">{label}</span>
      <ChevronLeft className="size-4 text-muted-foreground ltr:rotate-180" />
    </button>
  );
}

function IconButton({
  label,
  danger,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={
        danger
          ? "flex size-8 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10"
          : "flex size-8 items-center justify-center rounded-lg text-primary hover:bg-primary/10"
      }
    >
      {children}
    </button>
  );
}
