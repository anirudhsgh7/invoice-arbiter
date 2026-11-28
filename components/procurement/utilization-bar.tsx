import { cn } from "@/lib/utils";

export function UtilizationBar({
  approvedPct,
  pendingPct,
  className,
}: {
  approvedPct: number | null;
  pendingPct: number;
  className?: string;
}) {
  const approved = Math.min(
    100,
    Math.max(0, approvedPct ?? 0),
  );
  const pending = Math.min(
    100 - approved,
    Math.max(0, pendingPct),
  );
  const overApproved = (approvedPct ?? 0) > 100;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-muted",
        className,
      )}
    >
      <div className="flex h-full">
        <div
          className={cn(
            "h-full",
            overApproved ? "bg-rejected-dot" : "bg-primary",
          )}
          style={{ width: `${approved}%` }}
        />
        <div
          className="h-full bg-review-dot"
          style={{ width: `${pending}%` }}
        />
      </div>
    </div>
  );
}
