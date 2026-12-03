"use client";

import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/modules/table/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { EmployeeOption } from "../types";

/**
 * Search + checklist used by the wizard admin/member steps, the admins screen
 * and the "add employees" card. Selection lives in the caller.
 */
export default function EmployeePicker({
  search,
  onSearchChange,
  searchLabel,
  searchPlaceholder,
  filters,
  employees,
  loading,
  selectedIds,
  onToggle,
  badgeLabel,
  countLabel,
  onClearSelection,
  clearLabel,
  footer,
  emptyLabel,
  lockedIds,
  page,
  lastPage,
  onPageChange,
  adminIds,
  onToggleAdmin,
  adminBadgeLabel,
  promoteLabel,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  searchLabel?: string;
  searchPlaceholder?: string;
  filters?: ReactNode;
  employees: EmployeeOption[];
  loading?: boolean;
  selectedIds: string[];
  onToggle: (employee: EmployeeOption) => void;
  /** Badge shown on a selected row — «أدمن» or «عضو». */
  badgeLabel: string;
  countLabel?: string;
  onClearSelection?: () => void;
  clearLabel?: string;
  footer?: ReactNode;
  emptyLabel?: string;
  /** Already chosen. They stay checked and are not toggled by select-all. */
  lockedIds?: string[];
  page?: number;
  lastPage?: number;
  onPageChange?: (page: number) => void;
  /** Newly selected people who should be saved as forum admins. */
  adminIds?: string[];
  onToggleAdmin?: (employee: EmployeeOption) => void;
  adminBadgeLabel?: string;
  promoteLabel?: string;
}) {
  const t = useTranslations("Forums.common");
  const selected = new Set(selectedIds);
  const admins = new Set(adminIds ?? []);
  const locked = new Set(lockedIds ?? []);
  const selectable = employees.filter((employee) => !locked.has(employee.id));
  const allSelected =
    selectable.length > 0 && selectable.every((employee) => selected.has(employee.id));
  const someSelected = employees.some((employee) => selected.has(employee.id));

  function toggleAll() {
    const shouldSelect = !allSelected;
    for (const employee of selectable) {
      if (selected.has(employee.id) !== shouldSelect) onToggle(employee);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label className="text-xs text-muted-foreground">
          {searchLabel ?? t("searchEmployee")}
        </Label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground start-3" />
          <Input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder ?? t("searchEmployeePlaceholder")}
            className="h-9 ps-9"
          />
        </div>
      </div>

      {filters}

      {countLabel ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-foreground">
            {countLabel}
          </span>
          {onClearSelection && selectedIds.length > 0 ? (
            <Button variant="outline" size="sm" onClick={onClearSelection}>
              {clearLabel ?? t("remove")}
            </Button>
          ) : null}
        </div>
      ) : null}

      {!loading && employees.length > 0 ? (
        <div
          role="button"
          tabIndex={0}
          onClick={toggleAll}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              toggleAll();
            }
          }}
          className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-background/40 p-3 text-start hover:border-primary/40"
        >
          <span className="text-sm font-medium text-foreground">{t("selectAll")}</span>
          <Checkbox
            checked={allSelected ? true : someSelected ? "indeterminate" : false}
            tabIndex={-1}
            onCheckedChange={toggleAll}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}

      <div className="flex max-h-[320px] flex-col gap-2 overflow-y-auto pe-1">
        {loading
          ? Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full rounded-lg" />
            ))
          : employees.map((employee) => {
              const isSelected = selected.has(employee.id);
              const isLocked = locked.has(employee.id);
              const isAdmin = admins.has(employee.id) || employee.is_forum_admin === true;
              return (
                <div
                  key={employee.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (!isLocked) onToggle(employee);
                  }}
                  onKeyDown={(event) => {
                    if (isLocked) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onToggle(employee);
                    }
                  }}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 text-start transition-colors",
                    isSelected
                      ? "border-primary bg-primary/10"
                      : "border-border bg-background/40 hover:border-primary/40",
                  )}
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-sm font-medium text-foreground">
                      {employee.name}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {[employee.employee_number, employee.branch_name]
                        .filter(Boolean)
                        .join(" • ")}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {isSelected && onToggleAdmin && !isLocked ? (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onToggleAdmin(employee);
                        }}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs",
                          isAdmin
                            ? "bg-primary text-white"
                            : "bg-primary/15 text-primary",
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full", isAdmin ? "bg-white" : "bg-primary")} />
                        {isAdmin ? (adminBadgeLabel ?? badgeLabel) : (promoteLabel ?? badgeLabel)}
                      </button>
                    ) : isSelected ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/15 px-2 py-1 text-xs text-primary">
                        <span className="size-1.5 rounded-full bg-primary" />
                        {isAdmin ? (adminBadgeLabel ?? badgeLabel) : badgeLabel}
                      </span>
                    ) : null}
                    <Checkbox
                      checked={isSelected}
                      disabled={isLocked}
                      tabIndex={-1}
                      onCheckedChange={() => {
                        if (!isLocked) onToggle(employee);
                      }}
                      onClick={(event) => event.stopPropagation()}
                    />
                  </div>
                </div>
              );
            })}

        {!loading && employees.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {emptyLabel ?? t("noResults")}
          </p>
        ) : null}
      </div>

      {onPageChange && lastPage && lastPage > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!page || page <= 1}
            onClick={() => page && onPageChange(page - 1)}
          >
            {t("previous")}
          </Button>
          <span className="text-xs text-muted-foreground">
            {page ?? 1} / {lastPage}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!page || page >= lastPage}
            onClick={() => page && onPageChange(page + 1)}
          >
            {t("next")}
          </Button>
        </div>
      ) : null}

      {footer}
    </div>
  );
}
