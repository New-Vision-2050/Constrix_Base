"use client";

import { useEffect, useMemo, useState } from "react";
import { Camera, ChevronLeft, Loader2, Search, UserPlus, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { isForbidden, readValidationErrors } from "../api/client";
import { updateGroup } from "../api/groups";
import { useAddGroupMembers, useGroupMembers } from "../hooks/use-groups";
import { useDebounced, useEmployeeSearch } from "../hooks/use-lookups";
import { forumKeys } from "../query-keys";
import { formatNumber } from "../utils/format";
import { getChatGroup } from "./api";
import type { ChatGroup } from "./types";
import type { GroupMember } from "../types";

const ICON_LIMIT = 5 * 1024 * 1024;

export default function GroupInfoView({
  forumId,
  group,
  onClose,
}: {
  forumId: string;
  group: ChatGroup;
  onClose: () => void;
}) {
  const t = useTranslations("Forums");
  const [page, setPage] = useState<"info" | "add">("info");

  if (page === "add") {
    return (
      <AddMembersPage
        forumId={forumId}
        groupId={group.id}
        onBack={() => setPage("info")}
      />
    );
  }

  return (
    <InfoPage
      forumId={forumId}
      group={group}
      title={t("chat.groupInfo")}
      onClose={onClose}
      onAdd={() => setPage("add")}
    />
  );
}

function InfoPage({
  forumId,
  group,
  title,
  onClose,
  onAdd,
}: {
  forumId: string;
  group: ChatGroup;
  title: string;
  onClose: () => void;
  onAdd: () => void;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const canManage = group.access?.can_manage === true;
  const members = useGroupMembers(forumId, group.id);
  const [name, setName] = useState(group.name);
  const [nameTouched, setNameTouched] = useState(false);
  const [nameError, setNameError] = useState("");
  const [icon, setIcon] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState(group.icon_url ?? "");

  useEffect(() => {
    setNameTouched(false);
    setNameError("");
    setIcon(null);
  }, [group.id]);

  useEffect(() => {
    if (nameTouched || icon) return;
    setName(group.name);
    setIconPreview(group.icon_url ?? "");
  }, [group.id, group.name, group.icon_url, nameTouched, icon]);

  const dirty = name.trim() !== group.name || icon !== null;

  const save = useMutation({
    mutationFn: async () => {
      await updateGroup(forumId, group.id, { name: name.trim(), icon });
      return getChatGroup(group.id);
    },
    onSuccess: (fresh) => {
      queryClient.setQueryData(forumKeys.chatGroup(group.id), fresh);
      queryClient.invalidateQueries({ queryKey: forumKeys.overview(forumId) });
      queryClient.invalidateQueries({ queryKey: forumKeys.groupsRoot(forumId) });
      queryClient.invalidateQueries({ queryKey: forumKeys.visibleForums() });
      setNameTouched(false);
      setName(fresh.name);
      setIcon(null);
      setIconPreview(fresh.icon_url ?? "");
      toast.success(t("chat.saved"));
    },
    onError: (error) => {
      const fields = readValidationErrors(error);
      if (fields?.name?.[0]) {
        setNameError(fields.name[0]);
        return;
      }
      toast.error(t("common.saveFailed"));
    },
  });

  function pickIcon(file: File | undefined) {
    if (!file) return;
    if (file.size > ICON_LIMIT) {
      toast.error(t("chat.fileTooLarge"));
      return;
    }
    setIcon(file);
    setIconPreview((current) => {
      if (current.startsWith("blob:")) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  function saveProfile() {
    if (!name.trim()) {
      setNameError(t("common.requiredField"));
      return;
    }
    setNameError("");
    save.mutate();
  }

  const rows = members.data?.items ?? [];

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-background">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3">
        <h2 className="min-w-0 flex-1 truncate text-base font-bold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("chat.back")}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
        >
          <ChevronLeft className="size-5 ltr:rotate-180" />
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <PhotoButton
            preview={iconPreview}
            editable={canManage}
            label={t("chat.changeGroupPhoto")}
            onPick={pickIcon}
          />
          {canManage ? (
            <label className="w-full">
              <span className="sr-only">{t("chat.groupName")}</span>
              <input
                value={name}
                onChange={(event) => {
                  setNameTouched(true);
                  setName(event.target.value);
                }}
                placeholder={t("chat.groupName")}
                className="h-11 w-full rounded-2xl border border-border bg-background px-3 text-center text-base font-bold outline-none focus:border-primary"
              />
              {nameError ? (
                <span className="mt-1 block text-xs text-destructive">{nameError}</span>
              ) : null}
            </label>
          ) : (
            <h3 className="text-lg font-bold">{group.name}</h3>
          )}
          <p className="text-xs text-muted-foreground">
            {t("chat.membersCount", {
              count: formatNumber(rows.length || group.members_count || 0, locale),
            })}
          </p>
          {canManage && dirty && (
            <button
              type="button"
              disabled={save.isPending}
              onClick={saveProfile}
              className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {save.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                t("chat.saveForum")
              )}
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">{t("chat.membersAndAdmins")}</h3>
          {canManage && (
            <button
              type="button"
              onClick={onAdd}
              className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"
            >
              <UserPlus className="size-3.5" />
              {t("chat.addMembers")}
            </button>
          )}
        </div>

        {members.isLoading && (
          <div className="flex justify-center py-8 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}
        {members.isError && !members.isLoading && (
          <button
            type="button"
            onClick={() => members.refetch()}
            className="text-sm font-medium text-primary"
          >
            {t("chat.retry")}
          </button>
        )}
        {!members.isLoading && !members.isError && rows.length === 0 && (
          <p className="text-sm text-muted-foreground">{t("chat.noMembers")}</p>
        )}
        <ul className="flex flex-col gap-2">
          {rows.map((member) => (
            <MemberRow key={member.user_id} member={member} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function AddMembersPage({
  forumId,
  groupId,
  onBack,
}: {
  forumId: string;
  groupId: string;
  onBack: () => void;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const members = useGroupMembers(forumId, groupId);
  const add = useAddGroupMembers(forumId, groupId);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounced(searchInput);
  const employees = useEmployeeSearch({ search, forum_id: forumId });
  const [picked, setPicked] = useState<Record<string, string>>({});

  const memberIds = useMemo(
    () => new Set((members.data?.items ?? []).map((member) => member.user_id)),
    [members.data?.items],
  );

  const results = employees.data?.items ?? [];

  function toggle(id: string, name: string) {
    if (memberIds.has(id)) return;
    setPicked((current) => {
      const next = { ...current };
      if (next[id]) delete next[id];
      else next[id] = name;
      return next;
    });
  }

  const pickedIds = Object.keys(picked);

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-background">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3">
        <h2 className="min-w-0 flex-1 truncate text-base font-bold">{t("chat.addMembers")}</h2>
        <button
          type="button"
          onClick={onBack}
          aria-label={t("chat.back")}
          className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
        >
          <ChevronLeft className="size-5 ltr:rotate-180" />
        </button>
      </header>
      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground end-3" />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t("chat.searchEmployee")}
            className="h-11 w-full rounded-2xl border border-border bg-background px-3 pe-9 text-sm outline-none focus:border-primary"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {employees.isLoading && (
          <div className="flex justify-center py-8 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}
        {employees.isError && !isForbidden(employees.error) && (
          <button
            type="button"
            onClick={() => employees.refetch()}
            className="text-sm font-medium text-primary"
          >
            {t("chat.retry")}
          </button>
        )}
        <div className="flex flex-col gap-2">
          {results.map((employee) => {
            const already = memberIds.has(employee.id);
            const selected = Boolean(picked[employee.id]);
            return (
              <button
                key={employee.id}
                type="button"
                disabled={already}
                onClick={() => toggle(employee.id, employee.name)}
                className="flex items-center gap-3 rounded-2xl border border-border px-3 py-3 text-start disabled:opacity-60"
              >
                <Avatar name={employee.name} url={employee.avatar_url} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{employee.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {already
                      ? t("chat.alreadyInGroup")
                      : employee.job_title || employee.branch_name || employee.email}
                  </span>
                </span>
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded border",
                    selected || already
                      ? "border-primary bg-primary text-white"
                      : "border-border",
                  )}
                >
                  {(selected || already) && <span className="text-[10px]">✓</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="border-t border-border p-3">
        <button
          type="button"
          disabled={add.isPending || pickedIds.length === 0}
          onClick={() =>
            add.mutate(pickedIds, {
              onSuccess: () => {
                toast.success(t("chat.membersAdded"));
                onBack();
              },
              onError: () => toast.error(t("common.saveFailed")),
            })
          }
          className="h-12 w-full rounded-2xl bg-primary text-sm font-semibold text-white disabled:opacity-60"
        >
          {add.isPending ? (
            <Loader2 className="mx-auto size-4 animate-spin" />
          ) : (
            t("chat.addSelected", { count: formatNumber(pickedIds.length, locale) })
          )}
        </button>
      </div>
    </div>
  );
}

function MemberRow({ member }: { member: GroupMember }) {
  const t = useTranslations("Forums");
  const subtitle = member.job_title || member.branch_name || member.email;

  return (
    <li className="flex items-center gap-3 rounded-2xl px-1 py-1.5">
      <Avatar name={member.name} url={member.avatar_url} />
      <span className="min-w-0 flex-1 text-start">
        <span className="block truncate text-sm font-semibold">{member.name}</span>
        {subtitle ? (
          <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>
        ) : null}
      </span>
      <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
        {member.role === "admin" ? t("chat.groupAdmin") : t("chat.groupMember")}
      </span>
    </li>
  );
}

function PhotoButton({
  preview,
  editable,
  label,
  onPick,
}: {
  preview: string;
  editable: boolean;
  label: string;
  onPick: (file: File | undefined) => void;
}) {
  const face = (
    <span className="relative flex size-24 items-center justify-center overflow-hidden rounded-full bg-primary text-white">
      {preview ? (
        <img src={preview} alt="" className="size-full object-cover" />
      ) : (
        <Users className="size-8" />
      )}
      {editable && (
        <span className="absolute inset-x-0 bottom-0 flex h-7 items-center justify-center bg-black/45">
          <Camera className="size-3.5" />
        </span>
      )}
    </span>
  );

  if (!editable) return face;

  return (
    <label className="cursor-pointer">
      {face}
      <span className="sr-only">{label}</span>
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          onPick(file);
        }}
      />
    </label>
  );
}

function Avatar({ name, url }: { name: string; url?: string | null }) {
  const letter = name.trim().charAt(0) || "?";
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-bold text-primary">
      {url ? <img src={url} alt="" className="size-full object-cover" /> : letter}
    </span>
  );
}
