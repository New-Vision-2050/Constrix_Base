"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useIsRtl } from "@/hooks/use-is-rtl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AttendanceConstraints } from "@/services/api/attendance-constraints";
import {
  SectionBorderActions,
} from "../../components/SectionBorderActions";
import { SectionEditPinButton } from "../../components/SectionEditPinButton";
import type { PatchConstraintRulesParams } from "@/services/api/attendance-constraints/types/params";
import type { ConstraintRules } from "@/services/api/attendance-constraints/types/response";
import {
  CONSTRAINT_RULE_OPTIONS,
  CONSTRAINT_RULE_TOGGLE_OPTIONS,
  type ConstraintRuleField,
  type ConstraintRuleToggleField,
} from "./timing-constants";
import {
  calculateWeeklyWorkHours,
  hydratedShiftStateFromApiEnvelope,
} from "./shift-payload";

const RULE_FIELDS: ConstraintRuleField[] = [
  "early_clock_in_minutes",
  "max_over_time",
  "out_zone_minutes",
  "extension_minutes",
  "can_clock_in_before",
];

const RULE_TOGGLE_FIELDS: ConstraintRuleToggleField[] = [
  "is_overtime_before_early_clock_in",
  "is_overtime_after_extension_hours_shift",
  "is_after_finish_working_hours",
];

type RuleValues = Record<ConstraintRuleField, number | null>;
type RuleToggleValues = Record<ConstraintRuleToggleField, boolean>;

function emptyRuleValues(): RuleValues {
  return {
    early_clock_in_minutes: null,
    max_over_time: null,
    out_zone_minutes: null,
    extension_minutes: null,
    can_clock_in_before: null,
  };
}

function defaultToggleValues(): RuleToggleValues {
  return Object.fromEntries(
    CONSTRAINT_RULE_TOGGLE_OPTIONS.map((option) => [option.id, false]),
  ) as RuleToggleValues;
}

function readRuleNumber(source: Record<string, unknown>, key: string): number | undefined {
  const raw = source[key];
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) return raw;
  if (typeof raw === "string" && raw.trim() !== "") {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return undefined;
}

function readRuleBoolean(source: Record<string, unknown>, key: string): boolean | undefined {
  const raw = source[key];
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw !== 0;
  return undefined;
}

function readStoredRule(
  source: Record<string, unknown>,
  key: string,
): number | null | undefined {
  if (!Object.prototype.hasOwnProperty.call(source, key)) return undefined;
  if (source[key] === null) return null;
  return readRuleNumber(source, key) ?? null;
}

function parseConstraintRules(data: unknown): Partial<ConstraintRules> | null {
  if (data == null || typeof data !== "object") return null;

  const root = data as Record<string, unknown>;
  const payload = root.payload;
  const source =
    payload != null && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : root;

  const looksLikeRules =
    "constraint_id" in source ||
    "extension_hours_shift" in source ||
    RULE_FIELDS.some((field) => field in source);
  if (!looksLikeRules) return null;

  const parsed: Partial<ConstraintRules> = {};
  for (const field of RULE_FIELDS) {
    if (field === "extension_minutes") {
      const direct = readStoredRule(source, "extension_minutes");
      const alias = readStoredRule(source, "extension_hours_shift");
      parsed[field] = typeof direct === "number" ? direct : typeof alias === "number" ? alias : null;
      continue;
    }
    const value = readStoredRule(source, field);
    parsed[field] = value === undefined ? null : value;
  }
  for (const field of RULE_TOGGLE_FIELDS) {
    const value = readRuleBoolean(source, field);
    if (value != null) parsed[field] = value;
  }

  return parsed;
}

function mergeRuleValues(
  fromApi: Partial<ConstraintRules> | null | undefined,
): RuleValues {
  const empty = emptyRuleValues();
  if (!fromApi) return empty;

  return RULE_FIELDS.reduce((acc, field) => {
    const value = fromApi[field];
    acc[field] = typeof value === "number" ? value : null;
    return acc;
  }, empty);
}

function mergeToggleValues(
  fromApi: Partial<ConstraintRules> | null | undefined,
): RuleToggleValues {
  const defaults = defaultToggleValues();
  if (!fromApi) return defaults;

  return RULE_TOGGLE_FIELDS.reduce(
    (acc, field) => {
      acc[field] = fromApi[field] ?? defaults[field];
      return acc;
    },
    { ...defaults },
  );
}

function valuesToPatchBody(
  values: RuleValues,
  toggles: RuleToggleValues,
): PatchConstraintRulesParams {
  return {
    early_clock_in_minutes: values.early_clock_in_minutes,
    max_over_time: values.max_over_time,
    out_zone_minutes: values.out_zone_minutes,
    extension_minutes: values.extension_minutes,
    can_clock_in_before: values.can_clock_in_before,
    is_overtime_before_early_clock_in: toggles.is_overtime_before_early_clock_in,
    is_overtime_after_extension_hours_shift:
      toggles.is_overtime_after_extension_hours_shift,
    is_after_finish_working_hours: toggles.is_after_finish_working_hours,
  };
}

export default function AttendanceSettingsSection({
  constraintId,
}: {
  constraintId: string;
}) {
  const t = useTranslations(
    "HRSettingsAttendanceDepartureModule.attendanceDeterminants.determinantSettings.workPeriods",
  );
  const isRtl = useIsRtl();

  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [values, setValues] = useState<RuleValues>(emptyRuleValues);
  const [toggles, setToggles] = useState<RuleToggleValues>(defaultToggleValues);

  const rulesQuery = useQuery({
    queryKey: ["constraint-rules", constraintId],
    queryFn: async () => {
      const res = await AttendanceConstraints.getRules(constraintId);
      return parseConstraintRules(res.data);
    },
    enabled: Boolean(constraintId),
    refetchOnWindowFocus: false,
  });

  const shiftsQuery = useQuery({
    queryKey: ["constraint-shifts", constraintId],
    queryFn: async () =>
      (
        await AttendanceConstraints.getShifts(constraintId)
      ).data as unknown,
    enabled: Boolean(constraintId),
    refetchOnWindowFocus: false,
  });

  const weeklyWorkHours = useMemo(() => {
    const state = hydratedShiftStateFromApiEnvelope(shiftsQuery.data);
    if (!state) return 0;
    return calculateWeeklyWorkHours(
      state.weeklyDays,
      state.weeklyPeriodRows,
      state.dayPeriodRows,
    );
  }, [shiftsQuery.data]);

  useEffect(() => {
    if (rulesQuery.status !== "success" || isEditing) return;
    setValues(mergeRuleValues(rulesQuery.data));
    setToggles(mergeToggleValues(rulesQuery.data));
  }, [rulesQuery.data, rulesQuery.status, isEditing]);

  const patchRulesMutation = useMutation({
    mutationFn: (body: PatchConstraintRulesParams) =>
      AttendanceConstraints.patchRules(constraintId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["constraint-rules", constraintId],
      });
      toast.success(t("saveSuccess"));
      setIsEditing(false);
    },
    onError: () => {
      toast.error(t("saveError"));
    },
  });

  const displayOptions = useMemo(
    () =>
      CONSTRAINT_RULE_OPTIONS.map((option) => ({
        ...option,
        amount: values[option.id],
      })),
    [values],
  );

  const handleAmountChange = (id: ConstraintRuleField, raw: string) => {
    if (raw.trim() === "") {
      setValues((prev) => ({ ...prev, [id]: null }));
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    setValues((prev) => ({
      ...prev,
      [id]: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
    }));
  };

  const handleToggleChange = (id: ConstraintRuleToggleField, checked: boolean) => {
    setToggles((prev) => ({ ...prev, [id]: checked }));
  };

  const handleCancel = useCallback(() => {
    setValues(mergeRuleValues(rulesQuery.data));
    setToggles(mergeToggleValues(rulesQuery.data));
    setIsEditing(false);
  }, [rulesQuery.data]);

  const handleSave = useCallback(() => {
    patchRulesMutation.mutate(valuesToPatchBody(values, toggles));
  }, [patchRulesMutation, values, toggles]);

  const isBusy = rulesQuery.isLoading || patchRulesMutation.isPending;

  const sectionToolbar = rulesQuery.isLoading
    ? null
    : isEditing
      ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 shrink-0"
              disabled={patchRulesMutation.isPending}
              onClick={handleCancel}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-9 shrink-0 gap-2"
              disabled={patchRulesMutation.isPending}
              onClick={handleSave}
            >
              {patchRulesMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : null}
              {t("save")}
            </Button>
          </>
        )
      : (
          <SectionEditPinButton
            onClick={() => setIsEditing(true)}
            disabled={patchRulesMutation.isPending}
          />
        );

  return (
    <section dir={isRtl ? "rtl" : "ltr"} className="relative rounded-xl border border-primary/90 mt-4 px-5 pb-6 pt-5 shadow-sm backdrop-blur-[2px] sm:px-6 sm:pb-7 sm:pt-6">
      {sectionToolbar != null ? (
        <SectionBorderActions>{sectionToolbar}</SectionBorderActions>
      ) : null}

      <p className="mb-6 text-start text-sm font-semibold leading-snug tracking-tight text-foreground">
        {t("attendanceSettingsTitle")}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="bg-background border border-border rounded-lg min-h-[92px] px-4 py-3 text-start flex flex-col justify-center">
          <p className="text-3xl font-semibold text-primary leading-none">
            {shiftsQuery.isLoading
              ? "—"
              : `${weeklyWorkHours} ${t("weekly_work_hours_unit")}`}
          </p>
          <p className="text-sm text-muted-foreground mt-3">{t("weekly_work_hours_label")}</p>
        </div>
        {displayOptions.map((option) => {
          return (
            <div
              key={option.id}
              className="bg-background border border-border rounded-lg min-h-[92px] px-4 py-3 text-start flex flex-col justify-center"
            >
              {isEditing ? (
                <div className="flex items-center gap-2 justify-start">
                  <input
                    type="number"
                    min={0}
                    value={option.amount ?? ""}
                    disabled={isBusy}
                    onChange={(e) =>
                      handleAmountChange(option.id, e.target.value)
                    }
                    className="h-10 w-16 rounded-md border border-border bg-background px-2 text-lg font-semibold text-primary text-start outline-none focus:border-primary disabled:opacity-50"
                  />
                  <span className="text-lg font-semibold text-primary">
                    {t(`${option.id}_unit`)}
                  </span>
                </div>
              ) : (
                <p className="text-3xl font-semibold text-primary leading-none">
                  {rulesQuery.isLoading || option.amount == null
                    ? "—"
                    : `${option.amount} ${t(`${option.id}_unit`)}`}
                </p>
              )}
              <p className="text-sm text-muted-foreground mt-3">{t(`${option.id}_label`)}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 space-y-3">
        {CONSTRAINT_RULE_TOGGLE_OPTIONS.map((option) => (
          <div
            key={option.id}
            className="bg-background border border-border rounded-lg px-4 py-3 flex items-center justify-between"
          >
            <p className="text-sm text-muted-foreground">{t(`${option.id}_label`)}</p>
            {isEditing ? (
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={toggles[option.id]}
                  disabled={isBusy}
                  onChange={(e) => handleToggleChange(option.id, e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-muted rounded-full peer peer-checked:bg-primary peer-focus:ring-2 peer-focus:ring-primary/20 transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            ) : (
              <span className={`text-sm font-medium ${toggles[option.id] ? "text-primary" : "text-muted-foreground"}`}>
                {toggles[option.id] ? t("enabled") : t("disabled")}
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
