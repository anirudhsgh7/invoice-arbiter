import { formatTrendLabel } from "@/lib/dashboard/format";
import { parseDashboardFilters } from "@/lib/dashboard/filters";
import { loadDashboardData } from "@/lib/dashboard/repository";
import { formatInteger } from "@/lib/run/format";

import { DashboardRunsPanel } from "./dashboard-runs-panel";
import { DashboardSection } from "./dashboard-section";
import { DecisionTrendChart } from "./decision-trend-chart";
import { ExceptionsQueue } from "./exceptions-queue";
import { MetricsBand } from "./metrics-band";
import { PoUtilization } from "./po-utilization";
import { RunsTable } from "./runs-table";
import { TrendLegend } from "./trend-legend";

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
  const trendDescription =
    trend.days.length > 0 &&
    trend.startDate !== null &&
    trend.endDate !== null
      ? `${formatInteger(trend.totals.total)} decisions · ${formatTrendLabel(trend.startDate)} – ${formatTrendLabel(trend.endDate)}`
      : "No completed decisions yet";

  return (
    <div className="flex flex-col gap-5">
      <MetricsBand summary={summary} />

      <div className="grid gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_360px] min-[1440px]:items-start">
        <div className="contents min-w-0 min-[1440px]:col-start-1 min-[1440px]:row-span-2 min-[1440px]:flex min-[1440px]:flex-col min-[1440px]:gap-5">
          <div className="order-2 min-w-0 min-[1440px]:order-none">
            <DashboardSection
              id="trend"
              title="Decision trend"
              description={trendDescription}
              actions={
                trend.totals.total > 0 ? (
                  <TrendLegend totals={trend.totals} />
                ) : undefined
              }
              actionsClassName="col-span-2 col-start-1 row-span-1 row-start-3 justify-self-start sm:col-span-1 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:justify-self-end"
            >
              <DecisionTrendChart trend={trend} />
            </DashboardSection>
          </div>

          <div className="order-3 min-w-0 min-[1440px]:order-none">
            <DashboardSection
              id="runs"
              title="Runs"
              description="All completed, processing, and failed submissions."
              contentClassName="px-4 pb-2"
            >
              <DashboardRunsPanel
                initialStatus={filters.status}
                initialQuery={filters.query}
              >
                <RunsTable
                  rows={data.runs}
                  total={data.runsTotal}
                  filters={filters}
                />
              </DashboardRunsPanel>
            </DashboardSection>
          </div>
        </div>

        <div className="contents min-w-0 min-[1440px]:col-start-2 min-[1440px]:row-span-2 min-[1440px]:flex min-[1440px]:flex-col min-[1440px]:gap-5">
          <div className="order-1 min-w-0 min-[1440px]:order-none">
            <ExceptionsQueue
              exceptions={data.exceptions}
              summary={summary}
            />
          </div>

          <div className="order-4 min-w-0 min-[1440px]:order-none">
            <PoUtilization pos={data.pos} />
          </div>
        </div>
      </div>
    </div>
  );
}
