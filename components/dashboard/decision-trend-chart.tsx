"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type TooltipContentProps,
} from "recharts";
import { ChartColumn } from "lucide-react";

import {
  ChartContainer,
  type ChartConfig,
} from "@/components/ui/chart";
import { buildIntegerTicks } from "@/lib/dashboard/format";
import { formatUtcDate } from "@/lib/report/format";
import type {
  DashboardTrend,
  DashboardTrendDay,
} from "@/lib/dashboard/types";

import { DashboardEmpty } from "./dashboard-empty";

const TOP_RADIUS = 6;

type TrendSeriesKey = "approved" | "review" | "rejected";

const chartConfig = {
  approved: {
    label: "Approved",
    color: "var(--chart-approved)",
  },
  review: {
    label: "Review",
    color: "var(--chart-review)",
  },
  rejected: {
    label: "Rejected",
    color: "var(--chart-rejected)",
  },
} satisfies ChartConfig;

const SERIES_COLORS: Record<TrendSeriesKey, string> = {
  approved: "var(--chart-approved)",
  review: "var(--chart-review)",
  rejected: "var(--chart-rejected)",
};

const TOOLTIP_ROWS = [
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

function topSeriesForDay(
  day: DashboardTrendDay,
): TrendSeriesKey | null {
  if (day.rejected > 0) {
    return "rejected";
  }

  if (day.review > 0) {
    return "review";
  }

  if (day.approved > 0) {
    return "approved";
  }

  return null;
}

function TrendBarShape({
  x,
  y,
  width,
  height,
  series,
  roundedTop,
}: BarShapeProps & {
  series: TrendSeriesKey;
  roundedTop: boolean;
}) {
  if (width <= 0 || height <= 0) {
    return null;
  }

  const radius = roundedTop
    ? Math.min(TOP_RADIUS, width / 2, height)
    : 0;
  const fill = SERIES_COLORS[series];

  if (radius === 0) {
    return (
      <rect x={x} y={y} width={width} height={height} fill={fill} />
    );
  }

  const path = [
    `M ${x} ${y + height}`,
    `L ${x} ${y + radius}`,
    `Q ${x} ${y} ${x + radius} ${y}`,
    `L ${x + width - radius} ${y}`,
    `Q ${x + width} ${y} ${x + width} ${y + radius}`,
    `L ${x + width} ${y + height}`,
    "Z",
  ].join(" ");

  return <path d={path} fill={fill} />;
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
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card px-3 py-2 text-micro shadow-popover">
      <p className="font-medium text-foreground">
        {formatUtcDate(day.date)}
      </p>
      <dl className="flex flex-col gap-1">
        {TOOLTIP_ROWS.map((row) => (
          <div
            key={row.key}
            className="flex items-center justify-between gap-6"
          >
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${row.dotClassName}`}
              />
              {row.label}
            </dt>
            <dd className="font-mono text-foreground tabular-nums">
              {day[row.key]}
            </dd>
          </div>
        ))}
      </dl>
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
  const maxDailyTotal = Math.max(
    1,
    ...trend.days.map((day) => day.total),
  );
  const yTicks = buildIntegerTicks(maxDailyTotal);
  const topSeriesByDate = new Map<
    string,
    TrendSeriesKey | null
  >(
    trend.days.map((day) => [
      day.date,
      topSeriesForDay(day),
    ]),
  );
  const makeBarShape = (series: TrendSeriesKey) =>
    function SeriesBarShape(props: BarShapeProps) {
      const day = props.payload as
        | DashboardTrendDay
        | undefined;

      return (
        <TrendBarShape
          {...props}
          series={series}
          roundedTop={
            day !== undefined &&
            topSeriesByDate.get(day.date) === series
          }
        />
      );
    };
  const ariaLabel = `Decision trend from ${range}: ${trend.totals.approved} approved, ${trend.totals.review} review, ${trend.totals.rejected} rejected.`;

  return (
    <>
      <ChartContainer
        config={chartConfig}
        role="img"
        aria-label={ariaLabel}
        className="h-[180px] w-full min-w-0"
      >
        <BarChart
          accessibilityLayer
          data={trend.days}
          margin={{ top: 10, right: 6, bottom: 0, left: 0 }}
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
            tickMargin={8}
            tick={{
              fill: "var(--muted-foreground)",
              fontSize: 11,
            }}
          />
          <YAxis
            allowDecimals={false}
            domain={[0, maxDailyTotal]}
            ticks={yTicks}
            width={30}
            tickLine={false}
            axisLine={false}
            tickMargin={6}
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
            fill="var(--chart-approved)"
            barSize={20}
            shape={makeBarShape("approved")}
            isAnimationActive={false}
          />
          <Bar
            dataKey="review"
            name="Review"
            stackId="decisions"
            fill="var(--chart-review)"
            barSize={20}
            shape={makeBarShape("review")}
            isAnimationActive={false}
          />
          <Bar
            dataKey="rejected"
            name="Rejected"
            stackId="decisions"
            fill="var(--chart-rejected)"
            barSize={20}
            shape={makeBarShape("rejected")}
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>

      <div className="sr-only">
        <table>
          <caption>
            Daily decision counts for the latest 14 days of activity
          </caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Approved</th>
              <th scope="col">Review</th>
              <th scope="col">Rejected</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {trend.days.map((day) => (
              <tr key={day.date}>
                <th scope="row">{formatUtcDate(day.date)}</th>
                <td>{day.approved}</td>
                <td>{day.review}</td>
                <td>{day.rejected}</td>
                <td>{day.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
