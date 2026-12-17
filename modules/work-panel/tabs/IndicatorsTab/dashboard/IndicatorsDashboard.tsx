"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Briefcase, Flag, Globe2, RefreshCw, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { toIntlLocale } from "@/lib/intl-locale";
import { resolveApiMessage } from "@/modules/projects/project/components/project-tabs/tabs/staff/utils/resolveApiMessage";
import {
  ChartSlice,
  foldSlices,
  upcomingMonths,
  useWorkPanelCharts,
} from "./useWorkPanelCharts";
import { KpiTile } from "./KpiTile";
import { DonutChartCard } from "./DonutChartCard";
import { BarChartCard } from "./BarChartCard";

type RawSlice = { label: string; count: number; percentage?: number };

const toSlices = (data?: RawSlice[]): ChartSlice[] =>
  (data ?? []).map(({ label, count, percentage }) => ({
    label,
    count,
    percentage,
  }));

export function IndicatorsDashboard() {
  const t = useTranslations("WorkPanel");
  const locale = useLocale();
  const { data, isLoading, isError, error, refetch, isFetching } =
    useWorkPanelCharts();

  const format = useMemo(() => {
    const nf = new Intl.NumberFormat(toIntlLocale(locale));
    return (n: number) => nf.format(n);
  }, [locale]);

  if (isLoading) return <DashboardSkeleton />;

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-10 text-center">
        <p className="font-semibold text-foreground">{t("chartsLoadError")}</p>
        <p className="text-sm text-muted-foreground">
          {resolveApiMessage(error, t("chartsLoadError"))}
        </p>
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className="size-4" />
          {t("retry")}
        </Button>
      </div>
    );
  }

  const gender = toSlices(data.gender?.data);
  const jobTypes = toSlices(data.job_type?.data);
  const nationalities = toSlices(data.nationality?.data).filter(
    (s) => s.count > 0,
  );
  const topNationality = [...nationalities].sort(
    (a, b) => b.count - a.count,
  )[0];
  const totalEmployees =
    data.gender?.total ?? gender.reduce((sum, s) => sum + s.count, 0);

  const common = {
    otherLabel: t("otherCategory"),
    emptyLabel: t("noChartData"),
    format,
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiTile
          icon={Users}
          label={t("kpiEmployees")}
          value={format(totalEmployees)}
        />
        <KpiTile
          icon={Globe2}
          label={t("kpiNationalities")}
          value={format(nationalities.length)}
        />
        <KpiTile
          icon={Briefcase}
          label={t("kpiJobTypes")}
          value={format(jobTypes.filter((s) => s.count > 0).length)}
        />
        <KpiTile
          icon={Flag}
          label={t("kpiTopNationality")}
          value={topNationality?.label ?? "—"}
          hint={topNationality ? format(topNationality.count) : undefined}
        />
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">
          {t("workforceSection")}
        </h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          <DonutChartCard title={t("gender")} slices={gender} {...common} />
          <DonutChartCard title={t("jobType")} slices={jobTypes} {...common} />
          <DonutChartCard
            title={t("maritalStatus")}
            slices={toSlices(data.marital_status?.data)}
            {...common}
          />
          <BarChartCard
            title={t("nationality")}
            slices={foldSlices(nationalities, 7, t("otherCategory"))}
            horizontal
            emptyLabel={common.emptyLabel}
            format={format}
          />
          <BarChartCard
            title={t("ageDistribution")}
            slices={toSlices(data.age?.data)}
            emptyLabel={common.emptyLabel}
            format={format}
            className="lg:col-span-2"
          />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">
          {t("documentsSection")}
        </h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <DonutChartCard
            title={t("visaCases")}
            slices={toSlices(data.visa_status?.data)}
            {...common}
          />
          <DonutChartCard
            title={t("contractStatus")}
            slices={toSlices(data.contract_status?.data)}
            {...common}
          />
          <BarChartCard
            title={t("visaExpiryMonthly")}
            slices={upcomingMonths(data.visa_expiration_by_month?.data)}
            subtitle={t("nextTwelveMonths")}
            emptyLabel={common.emptyLabel}
            format={format}
          />
          <BarChartCard
            title={t("contractExpiryMonthly")}
            slices={upcomingMonths(data.contract_expiration_by_month?.data)}
            subtitle={t("nextTwelveMonths")}
            emptyLabel={common.emptyLabel}
            format={format}
          />
        </div>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[88px] rounded-2xl bg-foreground/10" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-72 rounded-2xl bg-foreground/10" />
        ))}
      </div>
    </div>
  );
}

export default IndicatorsDashboard;
