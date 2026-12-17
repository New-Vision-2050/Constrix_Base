type TooltipPayload = {
  name?: string;
  value?: number;
  payload?: { label?: string };
};

/** Tooltip in the app's surface and text colours (recharts' default is a white box). */
export function ChartTooltip({
  active,
  payload,
  label,
  format,
  total,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
  format: (n: number) => string;
  total?: number;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const value = Number(item.value ?? 0);
  const name = item.payload?.label ?? label ?? item.name;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      <p className="font-semibold">{name}</p>
      <p className="text-muted-foreground">
        {format(value)}
        {total ? ` · ${Math.round((value / total) * 100)}%` : ""}
      </p>
    </div>
  );
}
