"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { ChartColumn } from "lucide-react";

import {
  ChartContainer,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatUtcDate } from "@/lib/report/format";
import type {
  DashboardTrend,
  DashboardTrendDay,
} from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

import { DashboardEmpty } from "./dashboard-empty";

const chartConfig = {
  approved: {
    label: "Approved",
    color: "var(--approved-dot)",
  },
  review: {
    label: "Needs review",
    color: "var(--review-dot)",
  },
  rejected: {
    label: "Rejected",
    color: "var(--rejected-dot)",
  },
} satisfies ChartConfig;

function TrendStat({
  dotClassName,
  label,
  value,
}: {
  dotClassName: string;
  label: string;
  value: number;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-border bg-muted/20 px-3 py-2.5">
      <span className="flex items-center gap-1.5 text-micro text-muted-foreground">
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full", dotClassName)}
        />
        {label}
      </span>
      <span className="font-heading text-h2 leading-none font-semibold text-foreground tabular-nums">
        {value}
      </span>
    </div>
  );
}

function TrendTooltip({
  active,
  payload,
}: Partial<TooltipContentProps<number, string>>) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const day = payload[0]?.payload as
    | DashboardTrendDay
    | undefined;

  if (!day) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-micro shadow-popover">
      <p className="font-medium text-foreground">
        {formatUtcDate(day.date)}
      </p>
      <dl className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-6">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-approved-dot" />
            Approved
          </dt>
          <dd className="font-mono text-foreground">
            {day.approved}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-6">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-review-dot" />
            Needs review
          </dt>
          <dd className="font-mono text-foreground">{day.review}</dd>
        </div>
        <div className="flex items-center justify-between gap-6">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-rejected-dot" />
            Rejected
          </dt>
          <dd className="font-mono text-foreground">
            {day.rejected}
          </dd>
        </div>
      </dl>
      <p className="border-t border-border pt-1.5 text-muted-foreground">
        Total{" "}
        <span className="font-mono text-foreground">
          {day.total}
        </span>
      </p>
    </div>
  );
}

export function DecisionTrendChart({
  trend,
}: {
  trend: DashboardTrend;
}) {
  if (trend.days.length === 0 || trend.totals.total === 0) {
    return (
      <DashboardEmpty
        icon={ChartColumn}
        title="No decisions yet"
        description="Run an invoice to populate the decision trend."
      />
    );
  }

  const range =
    trend.startDate !== null && trend.endDate !== null
      ? `${formatUtcDate(trend.startDate)} to ${formatUtcDate(trend.endDate)}`
      : "the latest 14 days";
  const maxTotal = Math.max(
    2,
    ...trend.days.map((day) => day.total),
  );
  const ariaLabel = `Decision trend from ${range}: ${trend.totals.approved} approved, ${trend.totals.review} needs review, ${trend.totals.rejected} rejected.`;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-2">
        <TrendStat
          dotClassName="bg-approved-dot"
          label="Approved"
          value={trend.totals.approved}
        />
        <TrendStat
          dotClassName="bg-review-dot"
          label="Review"
          value={trend.totals.review}
        />
        <TrendStat
          dotClassName="bg-rejected-dot"
          label="Rejected"
          value={trend.totals.rejected}
        />
      </div>

      <div className="rounded-xl border border-border bg-muted/20 p-2 sm:p-3">
        <ChartContainer
          config={chartConfig}
          role="img"
          aria-label={ariaLabel}
          className="h-[240px] w-full min-w-0"
        >
          <BarChart
            accessibilityLayer
            data={trend.days}
            margin={{ top: 8, right: 8, bottom: 0, left: -20 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={18}
              tickMargin={8}
              tick={{
                fill: "var(--muted-foreground)",
                fontSize: 11,
              }}
            />
            <YAxis
              allowDecimals={false}
              domain={[0, maxTotal]}
              width={34}
              tickLine={false}
              axisLine={false}
              tick={{
                fill: "var(--muted-foreground)",
                fontSize: 11,
              }}
            />
            <Tooltip
              content={<TrendTooltip />}
              cursor={{ fill: "var(--muted)", opacity: 0.45 }}
            />
            <Bar
              dataKey="approved"
              name="Approved"
              stackId="decisions"
              fill="var(--approved-dot)"
              isAnimationActive={false}
            />
            <Bar
              dataKey="review"
              name="Needs review"
              stackId="decisions"
              fill="var(--review-dot)"
              isAnimationActive={false}
            />
            <Bar
              dataKey="rejected"
              name="Rejected"
              stackId="decisions"
              fill="var(--rejected-dot)"
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ChartContainer>
      </div>

      <details className="group rounded-xl border border-border bg-card px-3 py-2.5">
        <summary className="flex cursor-pointer items-center justify-between gap-3 rounded-md text-small font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none">
          <span>View daily counts</span>
          <span className="text-micro font-normal text-muted-foreground">
            {trend.days.length} days
          </span>
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-left text-small">
            <caption className="sr-only">
              Daily decision counts for the latest 14 days of activity
            </caption>
            <thead className="text-micro text-muted-foreground">
              <tr>
                <th scope="col" className="py-1 pr-3 font-medium">
                  Date
                </th>
                <th
                  scope="col"
                  className="py-1 pr-3 text-right font-medium"
                >
                  Approved
                </th>
                <th
                  scope="col"
                  className="py-1 pr-3 text-right font-medium"
                >
                  Needs review
                </th>
                <th
                  scope="col"
                  className="py-1 pr-3 text-right font-medium"
                >
                  Rejected
                </th>
                <th
                  scope="col"
                  className="py-1 text-right font-medium"
                >
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {trend.days.map((day) => (
                <tr
                  key={day.date}
                  className="border-t border-border"
                >
                  <th
                    scope="row"
                    className="py-1 pr-3 font-normal text-foreground"
                  >
                    {formatUtcDate(day.date)}
                  </th>
                  <td className="py-1 pr-3 text-right font-mono text-foreground">
                    {day.approved}
                  </td>
                  <td className="py-1 pr-3 text-right font-mono text-foreground">
                    {day.review}
                  </td>
                  <td className="py-1 pr-3 text-right font-mono text-foreground">
                    {day.rejected}
                  </td>
                  <td className="py-1 text-right font-mono text-foreground">
                    {day.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
