import {
  Banknote,
  ChartBarStacked,
  CircleAlert,
  CircleCheck,
  FileText,
} from "lucide-react";

import { parseDashboardFilters } from "@/lib/dashboard/filters";
import { loadDashboardData } from "@/lib/dashboard/repository";
import { formatPercent, formatUtcDate } from "@/lib/report/format";
import { formatCents, formatInteger } from "@/lib/run/format";

import { DashboardFilters } from "./dashboard-filters";
import { DashboardSection } from "./dashboard-section";
import { DecisionTrendChart } from "./decision-trend-chart";
import { ExceptionsQueue } from "./exceptions-queue";
import { KpiCard } from "./kpi-card";
import { PoUtilization } from "./po-utilization";
import { RunsTable } from "./runs-table";

export async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
}) {
  const filters = parseDashboardFilters(await searchParams);
  const data = await loadDashboardData(filters);
  const { summary, trend } = data;
  const rate = summary.autoApprovedRate;
  const trendDescription =
    trend.days.length > 0 &&
    trend.startDate !== null &&
    trend.endDate !== null
      ? `${formatInteger(trend.totals.total)} decisions · ${formatUtcDate(trend.startDate)} – ${formatUtcDate(trend.endDate)}`
      : "No completed decisions yet";

  return (
    <div className="space-y-6">
      <section
        aria-label="Key metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Invoices processed"
          value={formatInteger(summary.runsProcessed)}
          detail={`${formatInteger(summary.processing)} in progress · ${formatInteger(summary.failed)} failed`}
          icon={FileText}
        />
        <KpiCard
          label="Auto-approved"
          value={rate !== null ? formatPercent(rate) : "—"}
          detail={
            rate !== null
              ? `${formatInteger(summary.approved)} of ${formatInteger(summary.runsProcessed)} decisions`
              : "No completed decisions"
          }
          icon={CircleCheck}
          tone="approved"
        />
        <KpiCard
          label="Value processed"
          value={formatCents(summary.valueProcessedCents, "USD")}
          detail={`USD invoices · approved ${formatCents(summary.approvedValueCents, "USD")}`}
          icon={Banknote}
        />
        <KpiCard
          label="Exceptions"
          value={formatInteger(summary.exceptions)}
          detail={`${formatInteger(summary.review)} need review · ${formatInteger(summary.rejected)} rejected`}
          icon={CircleAlert}
          tone={summary.exceptions > 0 ? "review" : "approved"}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="contents min-w-0 xl:block xl:space-y-6">
          <div className="order-1 min-w-0 xl:order-none">
            <DashboardSection
              id="trend"
              title="Decision trend"
              description={trendDescription}
              icon={ChartBarStacked}
            >
              <DecisionTrendChart trend={trend} />
            </DashboardSection>
          </div>

          <div className="order-3 min-w-0 xl:order-none">
            <DashboardSection
              id="runs"
              title="Runs"
              description="Every invoice submission and its decision."
            >
              <DashboardFilters
                key={`${filters.status}:${filters.query}`}
                initialStatus={filters.status}
                initialQuery={filters.query}
              />
              <RunsTable
                rows={data.runs}
                total={data.runsTotal}
                filters={filters}
              />
            </DashboardSection>
          </div>
        </div>

        <div className="contents min-w-0 xl:block xl:space-y-6">
          <div className="order-2 min-w-0 xl:order-none">
            <ExceptionsQueue
              exceptions={data.exceptions}
              summary={summary}
            />
          </div>

          <div className="order-4 min-w-0 xl:order-none">
            <PoUtilization pos={data.pos} />
          </div>
        </div>
      </div>
    </div>
  );
}
