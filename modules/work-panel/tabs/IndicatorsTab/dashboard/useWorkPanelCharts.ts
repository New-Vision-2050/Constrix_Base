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
