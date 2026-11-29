import Link from "next/link";
import {
  ArrowUpRight,
  CircleAlert,
  CircleCheck,
  CircleX,
} from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buildDashboardHref } from "@/lib/dashboard/filters";
import type {
  DashboardException,
  DashboardSummary,
} from "@/lib/dashboard/types";
import { formatCents, formatInboxTime } from "@/lib/run/format";
import { cn } from "@/lib/utils";

import { DashboardEmpty } from "./dashboard-empty";
import { DashboardSection } from "./dashboard-section";

function ExceptionItem({ item }: { item: DashboardException }) {
  const review = item.decision === "needs_review";
  const status = review
    ? { label: "Needs review", variant: "review" as const }
    : { label: "Rejected", variant: "rejected" as const };
  const label = item.invoiceNumber ?? item.fileName;
  const extraReasons = item.reasonCodeCount - item.reasonCodes.length;
  const Icon = review ? CircleAlert : CircleX;

  return (
    <Link
      href={`/runs/${item.id}`}
      aria-label={`Open ${status.label.toLowerCase()} run for ${label}`}
      className="group flex flex-col gap-2.5 rounded-lg px-1 py-3 transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
              review
                ? "bg-review-bg text-review"
                : "bg-rejected-bg text-rejected",
            )}
          >
            <Icon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p
              className="truncate text-body-medium font-medium text-foreground"
              title={label}
            >
              {label}
            </p>
            {item.invoiceNumber === null ? (
              <p className="text-micro text-muted-foreground">
                No invoice number
              </p>
            ) : null}
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-small text-muted-foreground">
              <span className="min-w-0 truncate">
                {item.vendorName ?? "—"}
              </span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 font-mono">
                {formatCents(item.totalCents, item.currency)}
              </span>
            </div>
          </div>
        </div>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pl-11">
        {item.reasonCodes.map((code) => (
          <Badge
            key={code}
            variant="outline"
            className="h-5 rounded-md px-1.5 font-mono text-[10px] font-normal text-muted-foreground"
          >
            {code}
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
        <span className="ml-auto text-micro text-muted-foreground">
          {formatInboxTime(item.createdAt)}
        </span>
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
      description={`${summary.review} review · ${summary.rejected} rejected`}
      icon={CircleAlert}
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
