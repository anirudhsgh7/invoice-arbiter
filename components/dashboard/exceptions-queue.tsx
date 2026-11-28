import Link from "next/link";
import {
  ArrowUpRight,
  CircleAlert,
  CircleCheck,
} from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { buildDashboardHref } from "@/lib/dashboard/filters";
import type {
  DashboardException,
  DashboardSummary,
} from "@/lib/dashboard/types";
import { formatCents, formatInboxTime } from "@/lib/run/format";

import { DashboardEmpty } from "./dashboard-empty";
import { DashboardSection } from "./dashboard-section";

function ExceptionItem({ item }: { item: DashboardException }) {
  const status =
    item.decision === "needs_review"
      ? { label: "Needs review", variant: "review" as const }
      : { label: "Rejected", variant: "rejected" as const };
  const label = item.invoiceNumber ?? item.fileName;
  const extraReasons =
    item.reasonCodeCount - item.reasonCodes.length;

  return (
    <Link
      href={`/runs/${item.id}`}
      aria-label={`Open ${status.label.toLowerCase()} run for ${label}`}
      className="block rounded-lg border border-border px-3 py-3 transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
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
          <p className="mt-0.5 text-small text-muted-foreground">
            {item.vendorName ?? "—"} ·{" "}
            {formatCents(item.totalCents, item.currency)}
          </p>
        </div>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {item.reasonCodes.map((code) => (
          <span
            key={code}
            className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] leading-4 text-muted-foreground"
          >
            {code}
          </span>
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
      </div>

      <p className="mt-1 text-micro text-muted-foreground">
        {formatInboxTime(item.createdAt)}
      </p>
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
      description={`${summary.review} need review · ${summary.rejected} rejected`}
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
        <ul className="space-y-2">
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
