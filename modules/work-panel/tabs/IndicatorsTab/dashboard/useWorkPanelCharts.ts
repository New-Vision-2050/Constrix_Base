import { useQuery } from "@tanstack/react-query";
import { useIndicatorsService } from "@/services/api/indicators/indicatorsService";

/** One request for every chart on the indicators dashboard (it used to be nine). */
export function useWorkPanelCharts() {
  const { getAllChartsData } = useIndicatorsService();
  return useQuery({
    queryKey: ["work-panel", "charts"],
    queryFn: async () => (await getAllChartsData()).payload,
    staleTime: 5 * 60 * 1000,
  });
}

export type ChartSlice = { label: string; count: number; percentage?: number };

/** Keep the biggest slices and fold the rest into one "other" slice. */
export function foldSlices(
  slices: ChartSlice[],
  keep: number,
  otherLabel: string,
) {
  const sorted = [...slices]
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);
  if (sorted.length <= keep + 1) return sorted;
  const head = sorted.slice(0, keep);
  const rest = sorted.slice(keep);
  return [
    ...head,
    {
      label: otherLabel,
      count: rest.reduce((sum, s) => sum + s.count, 0),
    },
  ];
}

type MonthSlice = ChartSlice & { month?: string };

/**
 * Monthly expiry series: the API mixes a "no visa/contract" bucket (no month) with
 * months from the past and far future. Show the next `months` months, starting now.
 */
export function upcomingMonths(
  data: MonthSlice[] | undefined,
  months = 12,
): ChartSlice[] {
  const now = new Date();
  const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return (data ?? [])
    .filter(
      (d): d is MonthSlice & { month: string } => !!d.month && d.month >= start,
    )
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(0, months)
    .map(({ label, count }) => ({ label, count: Math.max(0, count) }));
}
