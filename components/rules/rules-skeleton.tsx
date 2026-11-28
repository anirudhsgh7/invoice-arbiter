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

export function RulesSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading rules…</span>
      <div
        aria-hidden="true"
        className="rounded-[10px] border border-border bg-card p-5 shadow-card"
      >
        <Pulse className="h-4 w-40" />
        <Pulse className="mt-2 h-3 w-80 max-w-full" />
      </div>
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="rounded-[10px] border border-border bg-card p-5 shadow-card"
        >
          <Pulse className="h-4 w-48" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, field) => (
              <div key={field} className="space-y-2">
                <Pulse className="h-3 w-32" />
                <Pulse className="h-9 w-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
