import { LucideIcon } from "lucide-react";

export function KpiTile({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:gap-4 sm:p-5">
      <span className="flex size-10 shrink-0 sm:size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-6" strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="truncate text-xl font-bold leading-tight sm:text-2xl text-foreground">
          {value}
        </p>
        {hint && (
          <p className="truncate text-xs text-muted-foreground">{hint}</p>
        )}
      </div>
    </div>
  );
}
