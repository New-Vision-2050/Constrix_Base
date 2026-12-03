"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Search, Shield } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useEmployeeSearch, useDebounced } from "../hooks/use-lookups";
import { useForumAdmins, useSaveForumAdmins } from "../hooks/use-members";
import { formatNumber } from "../utils/format";
import PanelHeader from "./PanelHeader";

type SelectedAdmin = {
  user_id: string;
  name: string;
  email?: string;
  can_manage_groups: boolean;
  can_publish_announcements: boolean;
};

export default function ChatAdminsView({
  forumId,
  onBack,
}: {
  forumId: string;
  onBack: () => void;
}) {
  const t = useTranslations("Forums");
  const locale = useLocale();
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounced(searchInput);
  const [selected, setSelected] = useState<SelectedAdmin[]>([]);
  const [ready, setReady] = useState(false);

  const admins = useForumAdmins(forumId);
  const employees = useEmployeeSearch({ search });
  const save = useSaveForumAdmins(forumId);

  useEffect(() => {
    if (!admins.data || ready) return;
    setSelected(
      admins.data.items.map((admin) => ({
        user_id: admin.user_id,
        name: admin.name,
        email: admin.email,
        can_manage_groups: admin.can_manage_groups,
        can_publish_announcements: admin.can_publish_announcements,
      })),
    );
    setReady(true);
  }, [admins.data, ready]);

  const selectedIds = useMemo(
    () => new Set(selected.map((admin) => admin.user_id)),
    [selected],
  );

  const rows = useMemo(() => {
    const fromSearch = employees.data?.items ?? [];
    const missing = selected.filter(
      (admin) => !fromSearch.some((employee) => employee.id === admin.user_id),
    );
    return [
      ...missing.map((admin) => ({
        id: admin.user_id,
        name: admin.name,
        email: admin.email,
      })),
      ...fromSearch,
    ];
  }, [employees.data?.items, selected]);

  function toggle(id: string, name: string, email?: string) {
    setSelected((current) => {
      if (current.some((admin) => admin.user_id === id)) {
        return current.filter((admin) => admin.user_id !== id);
      }
      return [
        ...current,
        {
          user_id: id,
          name,
          email,
          can_manage_groups: true,
          can_publish_announcements: true,
        },
      ];
    });
  }

  function submit() {
    save.mutate(
      selected.map((admin) => ({
        user_id: admin.user_id,
        can_manage_groups: admin.can_manage_groups,
        can_publish_announcements: admin.can_publish_announcements,
      })),
      {
        onSuccess: () => {
          toast.success(t("chat.saved"));
          onBack();
        },
        onError: () => toast.error(t("common.saveFailed")),
      },
    );
  }

  return (
    <div className="flex h-full flex-col">
      <PanelHeader
        title={t("chat.adminsTitle")}
        subtitle={t("chat.adminsSubtitle")}
        icon={<Shield className="size-5" />}
        onBack={onBack}
      />

      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground end-3" />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t("chat.searchEmployee")}
            className="h-11 w-full rounded-2xl border border-border bg-background px-3 pe-9 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
          />
        </div>
        <p className="mt-3 text-sm font-semibold text-primary">
          {t("chat.selectedEmployees", {
            count: formatNumber(selected.length, locale),
          })}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {(admins.isLoading || employees.isLoading) && (
          <div className="flex justify-center py-8 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        )}
        <div className="flex flex-col gap-2">
          {rows.map((employee) => {
            const checked = selectedIds.has(employee.id);
            return (
              <button
                key={employee.id}
                type="button"
                onClick={() => toggle(employee.id, employee.name, employee.email)}
                className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-3 py-3 text-start"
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
                    checked
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-background",
                  )}
                >
                  {checked && <Check className="size-3" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-border p-3">
        <button
          type="button"
          disabled={selected.length === 0 || save.isPending}
          onClick={submit}
          className="h-12 w-full rounded-2xl bg-primary text-sm font-semibold text-white disabled:bg-muted disabled:text-muted-foreground"
        >
          {save.isPending ? t("common.save") : t("chat.saveAdmins")}
        </button>
      </div>
    </div>
  );
}
