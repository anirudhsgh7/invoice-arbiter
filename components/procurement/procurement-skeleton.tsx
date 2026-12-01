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

export function ProcurementListSkeleton({
  label,
}: {
  label: string;
}) {
  return (
    <div role="status" className="space-y-5">
      <span className="sr-only">{label}</span>

      <div
        aria-hidden="true"
        className="rounded-xl border border-border bg-card px-5 py-4"
      >
        <Pulse className="h-4 w-64 max-w-full" />
        <Pulse className="mt-2 h-3 w-96 max-w-full" />
      </div>

      <div
        aria-hidden="true"
        className="rounded-xl border border-border bg-card p-5"
      >
        <Pulse className="h-4 w-40" />
        <div className="mt-4 space-y-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Pulse key={index} className="h-10 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
