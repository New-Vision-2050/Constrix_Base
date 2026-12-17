"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartCard, ChartEmpty } from "./ChartCard";
import { ChartSlice, foldSlices } from "./useWorkPanelCharts";
import { MAX_SERIES, useSeriesColors } from "./series";
import { ChartTooltip } from "./ChartTooltip";

type Props = {
  title: string;
  slices: ChartSlice[];
  otherLabel: string;
  emptyLabel: string;
  format: (n: number) => string;
};

/** Donut + legend list (name, count, share), so identity never relies on colour alone. */
export function DonutChartCard({
  title,
  slices,
  otherLabel,
  emptyLabel,
  format,
}: Props) {
  const colors = useSeriesColors();
  const data = foldSlices(slices, MAX_SERIES - 1, otherLabel);
  const total = data.reduce((sum, s) => sum + s.count, 0);

  return (
    <ChartCard title={title}>
      {total === 0 ? (
        <ChartEmpty label={emptyLabel} />
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative h-44 w-44 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="label"
                  innerRadius="68%"
                  outerRadius="100%"
                  paddingAngle={data.length > 1 ? 2 : 0}
                  stroke="hsl(var(--card))"
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {data.map((slice, i) => (
                    <Cell key={slice.label} fill={colors[i]} />
                  ))}
                </Pie>
                <Tooltip
                  content={<ChartTooltip format={format} total={total} />}
                  wrapperStyle={{ outline: "none" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-foreground">
                {format(total)}
              </span>
            </div>
          </div>
          <ul className="w-full min-w-0 space-y-2 sm:max-w-xs">
            {data.map((slice, i) => (
              <li key={slice.label} className="flex items-center gap-2 text-sm">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: colors[i] }}
                />
                <span
                  className="min-w-0 flex-1 truncate text-foreground"
                  title={slice.label}
                >
                  {slice.label}
                </span>
                <span className="font-semibold text-foreground">
                  {format(slice.count)}
                </span>
                <span className="w-11 text-end text-xs text-muted-foreground">
                  {Math.round((slice.count / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}
