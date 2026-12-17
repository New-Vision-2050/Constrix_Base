import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder shown while the sidebar programs are loading. */
export function SidebarLoading() {
  return (
    <div className="flex flex-col gap-3 p-4" aria-busy="true">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="mt-3 h-3 w-20" />
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-8 w-full" />
      ))}
    </div>
  );
}
