import type { DashboardSummary } from "@/lib/dashboard/types";
import { formatPercent } from "@/lib/report/format";
import {
  formatCompactCents,
  formatInteger,
} from "@/lib/run/format";

type Metric = {
  label: string;
  value: string;
  detail: string;
};

export function MetricsBand({ summary }: { summary: DashboardSummary }) {
  const rate = summary.autoApprovedRate;
  const currencyNote =
    summary.nonUsdDecisions > 0
      ? ` · ${formatInteger(summary.nonUsdDecisions)} non-USD excluded`
      : "";
  const metrics: Metric[] = [
    {
      label: "Invoices processed",
      value: formatInteger(summary.runsProcessed),
      detail: `${formatInteger(summary.processing)} processing · ${formatInteger(summary.failed)} failed`,
    },
    {
      label: "Auto-approved",
      value: rate !== null ? formatPercent(rate) : "—",
      detail:
        rate !== null
          ? `${formatInteger(summary.approved)} of ${formatInteger(summary.runsProcessed)} decisions`
          : "No completed decisions",
    },
    {
      label: "Decision value · USD",
      value: formatCompactCents(summary.valueProcessedCents, "USD"),
      detail: `Approved ${formatCompactCents(summary.approvedValueCents, "USD")} · all time${currencyNote}`,
    },
    {
      label: "Exceptions",
      value: formatInteger(summary.exceptions),
      detail: `${formatInteger(summary.review)} review · ${formatInteger(summary.rejected)} rejected`,
    },
  ];

  return (
    <section aria-label="Key metrics">
      <dl className="grid grid-cols-2 divide-x divide-y divide-border/80 overflow-hidden rounded-xl border border-border bg-card xl:grid-cols-4 xl:divide-y-0">
        {metrics.map((metric) => (
          <div key={metric.label} className="min-w-0 px-5 py-4">
            <dt className="text-[11px] leading-4 font-medium tracking-[0.06em] text-muted-foreground uppercase">
              {metric.label}
            </dt>
            <dd className="mt-2 text-metric text-foreground tabular-nums">
              {metric.value}
            </dd>
            <dd className="mt-1 text-micro leading-4 text-muted-foreground">
              {metric.detail}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
