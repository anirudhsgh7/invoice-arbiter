import type { DashboardTrend } from "@/lib/dashboard/types";
import { formatInteger } from "@/lib/run/format";

const LEGEND_ITEMS = [
  {
    key: "approved",
    label: "Approved",
    dotClassName: "bg-chart-approved",
  },
  {
    key: "review",
    label: "Review",
    dotClassName: "bg-chart-review",
  },
  {
    key: "rejected",
    label: "Rejected",
    dotClassName: "bg-chart-rejected",
  },
] as const;

export function TrendLegend({
  totals,
}: {
  totals: DashboardTrend["totals"];
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-micro">
      {LEGEND_ITEMS.map((item) => (
        <span
          key={item.key}
          className="inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${item.dotClassName}`}
          />
          <span className="font-mono font-medium text-foreground tabular-nums">
            {formatInteger(totals[item.key])}
          </span>
          <span className="text-muted-foreground">{item.label}</span>
        </span>
      ))}
    </div>
  );
}
