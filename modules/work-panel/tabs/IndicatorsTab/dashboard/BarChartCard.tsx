"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLocale } from "next-intl";
import { ChartCard, ChartEmpty } from "./ChartCard";
import { ChartSlice } from "./useWorkPanelCharts";
import { useSeriesColors } from "./series";
import { ChartTooltip } from "./ChartTooltip";

type Props = {
  title: string;
  subtitle?: string;
  slices: ChartSlice[];
  emptyLabel: string;
  format: (n: number) => string;
  /** Category names on the side (for long names such as nationalities). */
  horizontal?: boolean;
  className?: string;
};

const tick = { fill: "hsl(var(--muted-foreground))", fontSize: 12 };

export function BarChartCard({
  title,
  subtitle,
  slices,
  emptyLabel,
  format,
  horizontal,
  className,
}: Props) {
  const colors = useSeriesColors();
  const isRtl = useLocale() === "ar";
  const total = slices.reduce((sum, s) => sum + s.count, 0);
  const height = horizontal ? Math.max(200, slices.length * 40) : 260;

  return (
    <ChartCard title={title} subtitle={subtitle} className={className}>
      {total === 0 ? (
        <ChartEmpty label={emptyLabel} />
      ) : (
        <div style={{ height }} dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            {horizontal ? (
              <BarChart
                data={slices}
                layout="vertical"
                margin={{ top: 0, right: 8, bottom: 0, left: 8 }}
              >
                <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  reversed={isRtl}
                  tick={tick}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={format}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  orientation={isRtl ? "right" : "left"}
                  width={110}
                  tick={tick}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "hsl(var(--foreground) / 0.05)" }}
                  content={<ChartTooltip format={format} total={total} />}
                />
                <Bar
                  dataKey="count"
                  fill={colors[0]}
                  radius={isRtl ? [4, 0, 0, 4] : [0, 4, 4, 0]}
                  maxBarSize={22}
                  isAnimationActive={false}
                />
              </BarChart>
            ) : (
              <BarChart
                data={slices}
                margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
              >
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="label"
                  reversed={isRtl}
                  tick={tick}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={slices.length > 8 ? -35 : 0}
                  textAnchor={slices.length > 8 ? "end" : "middle"}
                  height={slices.length > 8 ? 60 : 30}
                />
                <YAxis
                  allowDecimals={false}
                  orientation={isRtl ? "right" : "left"}
                  width={40}
                  tick={tick}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={format}
                />
                <Tooltip
                  cursor={{ fill: "hsl(var(--foreground) / 0.05)" }}
                  content={<ChartTooltip format={format} />}
                />
                <Bar
                  dataKey="count"
                  fill={colors[0]}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
