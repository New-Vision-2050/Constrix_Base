import { cn } from "@/lib/utils";

type InfoFieldProps = {
  label: string;
  /** Empty or missing values show an em dash. */
  value?: React.ReactNode;
  loading?: boolean;
  className?: string;
};

/**
 * Read-only label + value pair for "view" screens. Unlike an input it has no
 * border or validation tick, so people can tell at a glance that the value
 * is not editable here.
 */
export function InfoField({ label, value, loading, className }: InfoFieldProps) {
  const isEmpty =
    value === undefined || value === null || value === "" || value === false;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-sm text-muted-foreground">{label}</span>
      {loading ? (
        <span className="h-5 w-32 animate-pulse rounded bg-foreground/10" />
      ) : (
        <span
          className={cn(
            "break-words text-base font-medium",
            isEmpty && "text-muted-foreground",
          )}
        >
          {isEmpty ? "—" : value}
        </span>
      )}
    </div>
  );
}

/** Two-column grid (one column on phones) for a group of InfoFields. */
export function InfoFieldGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-x-8 gap-y-5 p-2 sm:grid-cols-2",
        className,
      )}
    >
      {children}
    </div>
  );
}
