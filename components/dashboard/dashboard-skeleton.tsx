import { cn } from "@/lib/utils";

function Pulse({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded bg-muted animate-pulse motion-reduce:animate-none",
        className,
      )}
    />
  );
}

function KpiSkeleton() {
  return (
    <div className="rounded-[10px] border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Pulse className="h-3 w-24" />
          <Pulse className="mt-4 h-8 w-32" />
        </div>
        <Pulse className="size-8 rounded-lg" />
      </div>
      <Pulse className="mt-2 h-3 w-40" />
    </div>
  );
}

function SectionSkeleton() {
  return (
    <div className="rounded-[10px] border border-border bg-card p-5 shadow-card">
      <div className="flex items-center gap-3">
        <Pulse className="size-8 rounded-lg" />
        <div className="min-w-0 flex-1">
          <Pulse className="h-4 w-40" />
          <Pulse className="mt-1.5 h-3 w-56" />
        </div>
      </div>
      <Pulse className="mt-5 h-[180px] rounded-lg" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading dashboard data…</span>

      <div
        aria-hidden="true"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <KpiSkeleton key={index} />
        ))}
      </div>

      <div
        aria-hidden="true"
        className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
      >
        <SectionSkeleton />
        <SectionSkeleton />
      </div>

      <div
        aria-hidden="true"
        className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
      >
        <SectionSkeleton />
        <SectionSkeleton />
      </div>
    </div>
  );
}
