import { Skeleton } from "@/components/ui/skeleton";

function KpiSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-xl bg-card py-0 ring-1 ring-foreground/10">
      <Skeleton className="absolute inset-x-0 top-0 h-1 rounded-none" />
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="size-9 rounded-xl" />
      </div>
      <div className="flex flex-col gap-2 px-5 pt-3 pb-5">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-3 w-40" />
      </div>
    </div>
  );
}

function SectionSkeleton({ chart = false }: { chart?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div className="flex items-start gap-3 border-b px-5 py-4">
        <Skeleton className="size-9 rounded-xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-56" />
        </div>
      </div>
      <div className="flex flex-col gap-3 px-5 py-5">
        {chart ? (
          <>
            <div className="grid grid-cols-3 gap-2">
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
            </div>
            <Skeleton className="h-[240px] rounded-xl" />
            <Skeleton className="h-10 rounded-xl" />
          </>
        ) : (
          <>
            <Skeleton className="h-10 rounded-xl" />
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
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
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <KpiSkeleton key={index} />
        ))}
      </div>

      <div
        aria-hidden="true"
        className="grid gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_360px] min-[1440px]:items-start"
      >
        <div className="contents min-[1440px]:col-start-1 min-[1440px]:row-span-2 min-[1440px]:flex min-[1440px]:flex-col min-[1440px]:gap-5">
          <div className="order-1">
            <SectionSkeleton chart />
          </div>
          <div className="order-3">
            <SectionSkeleton />
          </div>
        </div>
        <div className="contents min-[1440px]:col-start-2 min-[1440px]:row-span-2 min-[1440px]:flex min-[1440px]:flex-col min-[1440px]:gap-5">
          <div className="order-2">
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
