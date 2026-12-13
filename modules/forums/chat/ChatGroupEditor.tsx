"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, ChevronLeft, Info, Loader2, Search, UserPlus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { createGroup, updateGroup } from "../api/groups";
import { putGroupMembers, putSendSettings } from "../api/group-members";
import { readValidationErrors } from "../api/client";
import { useGroupMembers } from "../hooks/use-groups";
import { useDebounced, useEmployeeSearch } from "../hooks/use-lookups";
import { forumKeys } from "../query-keys";
import { formatNumber } from "../utils/format";
import SwitchRow from "../components/ui/SwitchRow";
import PanelHeader from "./PanelHeader";
import type { ForumCapabilities } from "./types";
import type { ForumGroup, GroupMemberRole, SendPermission } from "../types";

type DraftMember = {
  user_id: string;
  name: string;
  email?: string;
  role: GroupMemberRole;
};

type Page = "form" | "members" | "send";

export default function ChatGroupEditor({
  forumId,
  group,
  caps,
  onBack,
}: {
  forumId: string;
  group: ForumGroup | null;
  caps: ForumCapabilities;
  onBack: () => void;
}) {
  const t = useTranslations("Forums");
  const queryClient = useQueryClient();
  const [page, setPage] = useState<Page>("form");
  const [name, setName] = useState(group?.name ?? "");
  const [description, setDescription] = useState(group?.description ?? "");
  const [showName, setShowName] = useState(group?.show_name_in_chat ?? true);
  const [sendPermission, setSendPermission] = useState<SendPermission>(
    group?.send_permission ?? "all_members",
  );
  const [allowImages, setAllowImages] = useState(group?.allow_images ?? true);
  const [allowVoice, setAllowVoice] = useState(group?.allow_voice ?? true);
  const [allowFiles, setAllowFiles] = useState(group?.allow_files ?? true);
  const [allowReactions, setAllowReactions] = useState(group?.allow_reactions !== false);
  const [allowForward, setAllowForward] = useState(group?.allow_forward !== false);
  const [allowPolls, setAllowPolls] = useState(group?.allow_polls !== false);
  const [members, setMembers] = useState<DraftMember[]>([]);
  const [membersReady, setMembersReady] = useState(!group);
  const [nameError, setNameError] = useState("");
  const [icon, setIcon] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState(group?.icon_url ?? "");

  const existingMembers = useGroupMembers(forumId, group?.id ?? "");

  useEffect(() => {
    if (!group || membersReady) return;
    if (existingMembers.isError) {
      setMembersReady(true);
      return;
    }
    if (!existingMembers.data) return;
    setMembers(
      existingMembers.data.items.map((member) => ({
        user_id: member.user_id,
        name: member.name,
        role: member.role,
      })),
    );
    setMembersReady(true);
  }, [group, existingMembers.data, existingMembers.isError, membersReady]);

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name: name.trim(),
        description: description.trim() ? description.trim() : null,
        show_name_in_chat: showName,
        send_permission: sendPermission,
        allow_images: allowImages,
        allow_voice: allowVoice,
        allow_files: allowFiles,
        allow_reactions: allowReactions,
        allow_forward: allowForward,
        allow_polls: allowPolls,
        icon,
      };
      let id = group?.id;
      if (id) await updateGroup(forumId, id, body);
      else {
        const created = await createGroup(forumId, body);
        id = created.id;
      }
      if (!id) return;
      if (caps.can_manage_members && membersReady && members.length > 0) {
        await putGroupMembers(
          forumId,
          id,
          members.map((member) => ({
            user_id: member.user_id,
            role: member.role,
          })),
        );
      }
      if (group && caps.can_update_groups) {
        await putSendSettings(forumId, id, {
          send_permission: sendPermission,
          allowed_user_ids:
            sendPermission === "specific_members" && membersReady
              ? members.map((member) => member.user_id)
              : [],
          allow_images: allowImages,
          allow_voice: allowVoice,
          allow_files: allowFiles,
          allow_reactions: allowReactions,
          allow_forward: allowForward,
          allow_polls: allowPolls,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: forumKeys.groupsRoot(forumId) });
      queryClient.invalidateQueries({ queryKey: forumKeys.overview(forumId) });
      queryClient.invalidateQueries({ queryKey: forumKeys.visibleForums() });
      toast.success(t("chat.saved"));
      onBack();
    },
    onError: (error) => {
      const fields = readValidationErrors(error);
      if (fields?.name?.[0]) {
        setNameError(fields.name[0]);
        setPage("form");
        return;
      }
      toast.error(t("common.saveFailed"));
    },
  });

  function submit() {
    if (!name.trim()) {
      setNameError(t("common.requiredField"));
      setPage("form");
      return;
    }
    setNameError("");
    save.mutate();
  }

  if (page === "members") {
    return (
      <MembersPage
        members={members}
        onChange={setMembers}
        onBack={() => setPage("form")}
      />
    );
  }

  if (page === "send") {
    return (
      <SendPage
        permission={sendPermission}
        allowImages={allowImages}
        allowVoice={allowVoice}
        allowFiles={allowFiles}
        allowReactions={allowReactions}
        allowForward={allowForward}
        allowPolls={allowPolls}
        onPermission={setSendPermission}
        onImages={setAllowImages}
        onVoice={setAllowVoice}
        onFiles={setAllowFiles}
        onReactions={setAllowReactions}
        onForward={setAllowForward}
        onPolls={setAllowPolls}
        onBack={() => setPage("form")}
      />
    );
  }

  return (
    <div className="flex h-full flex-col">
      <PanelHeader
        title={group ? t("chat.editGroupTitle") : t("chat.createGroupTitle")}
        subtitle={t("chat.createGroupSubtitle")}
        icon={<UserPlus className="size-5" />}
        onBack={onBack}
      />
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <label className="flex cursor-pointer items-center gap-3">
          <span className="flex size-16 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-primary">
            {iconPreview ? (
              <img src={iconPreview} alt="" className="size-full object-cover" />
            ) : (
              <UserPlus className="size-6" />
            )}
          </span>
          <span className="text-sm font-semibold text-primary">{t("chat.changeGroupPhoto")}</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setIcon(file);
              setIconPreview(URL.createObjectURL(file));
            }}
          />
        </label>
        <Field label={t("chat.groupName")} error={nameError}>
          <input
            value={name}
            placeholder={t("chat.groupName")}
            onChange={(event) => setName(event.target.value)}
            className="h-11 w-full rounded-2xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
          />
        </Field>
        <Field label={t("chat.groupDescription")}>
          <textarea
            value={description}
            placeholder={t("chat.groupDescription")}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            className="w-full rounded-2xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </Field>
        <SwitchRow
          label={t("chat.showNameInChat")}
          checked={showName}
          onChange={setShowName}
        />
        {caps.can_manage_members && (
          <NavRow
            label={t("chat.membersAndAdmins")}
            onClick={() => setPage("members")}
          />
        )}
        <NavRow label={t("chat.sendPermissions")} onClick={() => setPage("send")} />
        <p className="flex items-start gap-2 rounded-2xl bg-primary/10 px-3 py-2 text-xs text-primary">
          <Info className="mt-0.5 size-4 shrink-0" />
          {t("chat.membersOnlyNote")}
        </p>
      </div>
      <div className="border-t border-border p-3">
        <button
          type="button"
          disabled={save.isPending || (Boolean(group) && caps.can_manage_members && !membersReady)}
          onClick={submit}
          className="h-12 w-full rounded-2xl bg-primary text-sm font-semibold text-white disabled:opacity-60"
        >
          {t("chat.saveGroup")}
        </button>
      </div>
    </div>
  );
}

function MembersPage({
  members,
  onChange,
  onBack,
}: {
  members: DraftMember[];
  onChange: (members: DraftMember[]) => void;
  onBack: () => void;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounced(searchInput);
  const employees = useEmployeeSearch({ search });
  const selectedIds = useMemo(
    () => new Set(members.map((member) => member.user_id)),
    [members],
  );

  const rows = useMemo(() => {
    const fromSearch = employees.data?.items ?? [];
    const missing = members.filter(
      (member) => !fromSearch.some((employee) => employee.id === member.user_id),
    );
    return [
      ...missing.map((member) => ({
        id: member.user_id,
        name: member.name,
        email: member.email,
      })),
      ...fromSearch,
    ];
  }, [employees.data?.items, members]);

  function toggle(id: string, name: string, email?: string) {
    if (selectedIds.has(id)) {
      onChange(members.filter((member) => member.user_id !== id));
      return;
    }
    onChange([...members, { user_id: id, name, email, role: "member" }]);
  }

  function setRole(id: string, role: GroupMemberRole) {
    onChange(
      members.map((member) =>
        member.user_id === id ? { ...member, role } : member,
      ),
    );
  }

  return (
    <div className="flex h-full flex-col">
      <PanelHeader
        title={t("chat.membersAndAdmins")}
        icon={<UserPlus className="size-5" />}
        onBack={onBack}
      />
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
        <p className="mt-3 text-sm font-semibold text-primary">
          {t("chat.selectedEmployees", {
            count: formatNumber(members.length, locale),
          })}
        </p>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {employees.isLoading && (
          <div className="flex justify-center py-8 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}
        <div className="flex flex-col gap-2">
          {rows.map((employee) => {
            const current = members.find((member) => member.user_id === employee.id);
            return (
              <div
                key={employee.id}
                className="flex items-center gap-2 rounded-2xl border border-border bg-background px-3 py-3"
              >
                <button
                  type="button"
                  onClick={() => toggle(employee.id, employee.name, employee.email)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-start"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-primary">
                      {employee.name}
                    </span>
                    {employee.email && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {employee.email}
                      </span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded border",
                      current
                        ? "border-primary bg-primary text-white"
                        : "border-border",
                    )}
                  >
                    {current && <Check className="size-3" />}
                  </span>
                </button>
                {current && (
                  <button
                    type="button"
                    onClick={() =>
                      setRole(
                        employee.id,
                        current.role === "admin" ? "member" : "admin",
                      )
                    }
                    className="shrink-0 rounded-lg bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary"
                  >
                    {current.role === "admin" ? t("chat.makeAdmin") : t("chat.makeMember")}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SendPage({
  permission,
  allowImages,
  allowVoice,
  allowFiles,
  allowReactions,
  allowForward,
  allowPolls,
  onPermission,
  onImages,
  onVoice,
  onFiles,
  onReactions,
  onForward,
  onPolls,
  onBack,
}: {
  permission: SendPermission;
  allowImages: boolean;
  allowVoice: boolean;
  allowFiles: boolean;
  allowReactions: boolean;
  allowForward: boolean;
  allowPolls: boolean;
  onPermission: (value: SendPermission) => void;
  onImages: (value: boolean) => void;
  onVoice: (value: boolean) => void;
  onFiles: (value: boolean) => void;
  onReactions: (value: boolean) => void;
  onForward: (value: boolean) => void;
  onPolls: (value: boolean) => void;
  onBack: () => void;
}) {
  const t = useTranslations("Forums");
  const options: SendPermission[] = [
    "admins_only",
    "all_members",
    "specific_members",
  ];

  return (
    <div className="flex h-full flex-col">
      <PanelHeader
        title={t("chat.sendPermissions")}
        icon={<UserPlus className="size-5" />}
        onBack={onBack}
      />
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onPermission(option)}
            className={cn(
              "rounded-2xl border px-3 py-3 text-start text-sm font-semibold",
              permission === option
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-foreground",
            )}
          >
            {t(`sendPermission.${option}`)}
          </button>
        ))}
        <div className="mt-2 flex flex-col gap-2">
          <SwitchRow label={t("media.images")} checked={allowImages} onChange={onImages} />
          <SwitchRow label={t("media.voice")} checked={allowVoice} onChange={onVoice} />
          <SwitchRow label={t("media.files")} checked={allowFiles} onChange={onFiles} />
          <SwitchRow label={t("media.reactions")} checked={allowReactions} onChange={onReactions} />
          <SwitchRow label={t("media.forward")} checked={allowForward} onChange={onForward} />
          <SwitchRow label={t("media.polls")} checked={allowPolls} onChange={onPolls} />
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-start">
      <span className="text-sm font-semibold text-primary">{label}</span>
      {children}
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </label>
  );
}

function NavRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-3 py-3 text-start"
    >
      <span className="min-w-0 flex-1 text-sm font-semibold text-primary">{label}</span>
      <ChevronLeft className="size-4 text-muted-foreground ltr:rotate-180" />
    </button>
  );
}
