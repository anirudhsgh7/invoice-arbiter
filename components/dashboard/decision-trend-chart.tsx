"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { ChartColumn } from "lucide-react";

import { formatUtcDate } from "@/lib/report/format";
import type {
  DashboardTrend,
  DashboardTrendDay,
} from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

import { DashboardEmpty } from "./dashboard-empty";

function LegendItem({
  dotClassName,
  label,
  value,
}: {
  dotClassName: string;
  label: string;
  value: number;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", dotClassName)}
      />
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono text-foreground">{value}</span>
    </span>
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
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-micro shadow-popover">
      <p className="font-medium text-foreground">
        {formatUtcDate(day.date)}
      </p>
      <dl className="mt-1 space-y-0.5">
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-approved-dot" />
            Approved
          </dt>
          <dd className="font-mono text-foreground">
            {day.approved}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-review-dot" />
            Needs review
          </dt>
          <dd className="font-mono text-foreground">{day.review}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-rejected-dot" />
            Rejected
          </dt>
          <dd className="font-mono text-foreground">
            {day.rejected}
          </dd>
        </div>
      </dl>
      <p className="mt-1 border-t border-border pt-1 text-muted-foreground">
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
  const ariaLabel = `Decision trend from ${range}: ${trend.totals.approved} approved, ${trend.totals.review} needs review, ${trend.totals.rejected} rejected.`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-micro">
        <LegendItem
          dotClassName="bg-approved-dot"
          label="Approved"
          value={trend.totals.approved}
        />
        <LegendItem
          dotClassName="bg-review-dot"
          label="Needs review"
          value={trend.totals.review}
        />
        <LegendItem
          dotClassName="bg-rejected-dot"
          label="Rejected"
          value={trend.totals.rejected}
        />
      </div>

      <div
        role="img"
        aria-label={ariaLabel}
        className="h-[220px] w-full min-w-0"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={trend.days}
            margin={{ top: 4, right: 4, bottom: 0, left: -24 }}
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
              minTickGap={16}
              tick={{
                fill: "var(--muted-foreground)",
                fontSize: 11,
              }}
            />
            <YAxis
              allowDecimals={false}
              width={32}
              tickLine={false}
              axisLine={false}
              tick={{
                fill: "var(--muted-foreground)",
                fontSize: 11,
              }}
            />
            <Tooltip
              content={<TrendTooltip />}
              cursor={{ fill: "var(--muted)", opacity: 0.4 }}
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
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <details className="rounded-lg border border-border px-3 py-2">
        <summary className="cursor-pointer rounded-sm text-small font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none">
          View daily counts
        </summary>
        <div className="mt-2 overflow-x-auto">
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
