import Link from "next/link";
import {
  ArrowUpRight,
  CircleAlert,
  CircleCheck,
} from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  exceptionReasonLabel,
  formatTrendLabel,
} from "@/lib/dashboard/format";
import { buildDashboardHref } from "@/lib/dashboard/filters";
import type {
  DashboardException,
  DashboardSummary,
} from "@/lib/dashboard/types";
import { formatUtcDateTime } from "@/lib/report/format";
import { formatCompactCents } from "@/lib/run/format";

import { DashboardEmpty } from "./dashboard-empty";
import { DashboardSection } from "./dashboard-section";

function ExceptionItem({ item }: { item: DashboardException }) {
  const review = item.decision === "needs_review";
  const status = review
    ? { label: "Needs review", variant: "review" as const }
    : { label: "Rejected", variant: "rejected" as const };
  const label = item.invoiceNumber ?? "No invoice number";
  const extraReasons =
    item.reasonCodeCount - item.reasonCodes.length;
  const shortDate = formatTrendLabel(
    item.createdAt.slice(0, 10),
  );

  return (
    <Link
      href={`/runs/${item.id}`}
      className="group flex flex-col gap-2 rounded-lg px-1 py-3 transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <span className="sr-only">
        Open {status.label.toLowerCase()} run for{" "}
      </span>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-body-medium font-medium text-foreground">
          <span className="truncate">{label}</span>
          <span className="text-muted-foreground"> · </span>
          <span className="font-mono">
            {formatCompactCents(item.totalCents, item.currency)}
          </span>
        </p>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          <span
            className="min-w-0 truncate text-small text-muted-foreground"
            title={item.vendorName ?? undefined}
          >
            {item.vendorName ?? "—"}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {item.reasonCodes.map((code) => (
              <Badge
                key={code}
                variant="outline"
                className="h-5 rounded-md px-1.5 text-[10px] font-normal text-muted-foreground"
              >
                {exceptionReasonLabel(code)}
              </Badge>
            ))}
            {extraReasons > 0 ? (
              <span className="text-micro text-muted-foreground">
                +{extraReasons}
              </span>
            ) : null}
            {item.reasonCodes.length === 0 ? (
              <span className="text-micro text-muted-foreground">
                Reason not recorded
              </span>
            ) : null}
          </span>
        </div>
        <time
          className="shrink-0 text-micro text-muted-foreground"
          dateTime={item.createdAt}
          title={formatUtcDateTime(item.createdAt)}
        >
          {shortDate}
        </time>
      </div>
    </Link>
  );
}

export function ExceptionsQueue({
  exceptions,
  summary,
}: {
  exceptions: DashboardException[];
  summary: DashboardSummary;
}) {
  const empty =
    summary.runsProcessed === 0
      ? {
          icon: CircleAlert,
          title: "No completed decisions yet",
          description:
            "Run an invoice to populate the exception queue.",
        }
      : {
          icon: CircleCheck,
          title: "No exceptions",
          description:
            "Every completed invoice is auto-approved.",
        };

  return (
    <DashboardSection
      id="exceptions"
      title="Exceptions"
      actions={
        <Button
          asChild
          size="sm"
          variant="ghost"
          className="gap-1"
        >
          <Link
            href={buildDashboardHref({
              status: "exceptions",
              query: "",
            })}
          >
            View all
            <ArrowUpRight
              className="size-3.5"
              aria-hidden="true"
            />
          </Link>
        </Button>
      }
    >
      {exceptions.length === 0 ? (
        <DashboardEmpty
          icon={empty.icon}
          title={empty.title}
          description={empty.description}
        />
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {exceptions.map((item) => (
            <li key={item.id}>
              <ExceptionItem item={item} />
            </li>
          ))}
        </ul>
      )}
    </DashboardSection>
  );
}
