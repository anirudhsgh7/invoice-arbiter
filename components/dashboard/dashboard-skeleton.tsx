import { Skeleton } from "@/components/ui/skeleton";

function MetricSkeleton() {
  return (
    <div className="flex flex-col gap-2 px-5 py-4">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-3 w-40" />
    </div>
  );
}

function SectionSkeleton({ chart = false }: { chart?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 border-b border-border/80 px-5 py-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-56" />
        </div>
        <Skeleton className="h-5 w-20" />
      </div>
      <div className="flex flex-col gap-3 px-5 py-4">
        {chart ? (
          <Skeleton className="h-[180px] rounded-lg" />
        ) : (
          <>
            <Skeleton className="h-9 rounded-md" />
            <Skeleton className="h-10 rounded-md" />
            <Skeleton className="h-10 rounded-md" />
            <Skeleton className="h-10 rounded-md" />
          </>
        )}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-5">
      <span className="sr-only">Loading dashboard data…</span>

      <div
        aria-hidden="true"
        className="grid grid-cols-2 divide-x divide-y divide-border/80 overflow-hidden rounded-xl border border-border bg-card xl:grid-cols-4 xl:divide-y-0"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <MetricSkeleton key={index} />
        ))}
      </div>

      <div
        aria-hidden="true"
        className="grid gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_360px] min-[1440px]:items-start"
      >
        <div className="contents min-[1440px]:col-start-1 min-[1440px]:row-span-2 min-[1440px]:flex min-[1440px]:flex-col min-[1440px]:gap-5">
          <div className="order-2">
            <SectionSkeleton chart />
          </div>
          <div className="order-3">
            <SectionSkeleton />
          </div>
        </div>
        <div className="contents min-[1440px]:col-start-2 min-[1440px]:row-span-2 min-[1440px]:flex min-[1440px]:flex-col min-[1440px]:gap-5">
          <div className="order-1">
            <SectionSkeleton />
          </div>
          <div className="order-4">
            <SectionSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}
