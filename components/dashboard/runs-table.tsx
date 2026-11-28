import Link from "next/link";
import { ArrowUpRight, Inbox, SearchX } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import {
  isFilterActive,
  statusFilterLabel,
} from "@/lib/dashboard/filters";
import { dashboardStatus } from "@/lib/dashboard/format";
import type {
  DashboardFilterState,
  DashboardRunRow,
} from "@/lib/dashboard/types";
import {
  formatCents,
  formatConfidence,
  formatInboxTime,
  formatInteger,
} from "@/lib/run/format";

import { DashboardEmpty } from "./dashboard-empty";

function runLabel(row: DashboardRunRow): string {
  return row.invoiceNumber ?? row.fileName;
}

function ConfidenceLine({ row }: { row: DashboardRunRow }) {
  if (row.confidence === null) {
    return (
      <span className="font-mono text-micro text-muted-foreground">
        —
      </span>
    );
  }

  const confidence = formatConfidence(row.confidence);

  return (
    <span className="font-mono text-micro text-muted-foreground">
      {confidence.percent} · {confidence.exact}
    </span>
  );
}

function RunLink({ row }: { row: DashboardRunRow }) {
  const label = runLabel(row);

  return (
    <Link
      href={`/runs/${row.id}`}
      aria-label={`Open run for ${label}`}
      className="group inline-flex max-w-[220px] min-w-0 flex-col text-foreground hover:text-primary"
    >
      <span className="inline-flex min-w-0 items-center gap-1 font-medium">
        <span className="truncate" title={label}>
          {label}
        </span>
        <ArrowUpRight
          className="size-3.5 shrink-0 opacity-60"
          aria-hidden="true"
        />
      </span>
      {row.invoiceNumber === null ? (
        <span className="text-micro text-muted-foreground">
          No invoice number
        </span>
      ) : null}
    </Link>
  );
}

function RunTableRow({ row }: { row: DashboardRunRow }) {
  const status = dashboardStatus(row);

  return (
    <tr className="border-t border-border align-top">
      <td className="px-3 py-3">
        <RunLink row={row} />
      </td>
      <td className="px-3 py-3 text-small text-foreground">
        {row.vendorName ?? "—"}
      </td>
      <td className="px-3 py-3 font-mono text-small whitespace-nowrap text-foreground">
        {row.poNumber ?? "No PO"}
      </td>
      <td className="px-3 py-3 text-right font-mono text-small tabular-nums text-foreground">
        {formatCents(row.totalCents, row.currency)}
      </td>
      <td className="px-3 py-3">
        <div className="flex flex-col items-start gap-1">
          <StatusBadge variant={status.variant}>
            {status.label}
          </StatusBadge>
          <ConfidenceLine row={row} />
        </div>
      </td>
      <td className="px-3 py-3 text-micro whitespace-nowrap text-muted-foreground">
        {formatInboxTime(row.createdAt)}
      </td>
    </tr>
  );
}

function RunCard({ row }: { row: DashboardRunRow }) {
  const status = dashboardStatus(row);
  const label = runLabel(row);

  return (
    <Link
      href={`/runs/${row.id}`}
      aria-label={`Open run for ${label}`}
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
          {row.invoiceNumber === null ? (
            <p className="text-micro text-muted-foreground">
              No invoice number
            </p>
          ) : null}
          <p className="mt-0.5 text-small text-muted-foreground">
            {row.vendorName ?? "—"}
          </p>
        </div>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-small">
        <div>
          <dt className="text-muted-foreground">PO</dt>
          <dd className="font-mono text-foreground">
            {row.poNumber ?? "No PO"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Amount</dt>
          <dd className="font-mono text-foreground">
            {formatCents(row.totalCents, row.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Confidence</dt>
          <dd className="font-mono text-foreground">
            <ConfidenceLine row={row} />
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Created</dt>
          <dd className="text-foreground">
            {formatInboxTime(row.createdAt)}
          </dd>
        </div>
      </dl>
    </Link>
  );
}

export function RunsTable({
  rows,
  total,
  filters,
}: {
  rows: DashboardRunRow[];
  total: number;
  filters: DashboardFilterState;
}) {
  const active = isFilterActive(filters);

  if (rows.length === 0) {
    if (total === 0 && !active) {
      return (
        <DashboardEmpty
          icon={Inbox}
          title="No invoices processed yet"
          description="Start a new run to see decisions, exceptions, and PO utilization."
          action={
            <Button asChild size="lg" className="gap-2 px-4">
              <Link href="/runs/new">Start a new run</Link>
            </Button>
          }
        />
      );
    }

    return (
      <DashboardEmpty
        icon={SearchX}
        title="No runs match these filters"
        description="Try a different status or search term."
        action={
          <Button
            asChild
            variant="outline"
            size="lg"
            className="px-4"
          >
            <Link href="/#runs">Clear filters</Link>
          </Button>
        }
      />
    );
  }

  const countLabel = active
    ? `${formatInteger(rows.length)} of ${formatInteger(total)} runs`
    : `${formatInteger(total)} run${total === 1 ? "" : "s"}`;
  const filterLabel =
    filters.status !== "all"
      ? ` · ${statusFilterLabel(filters.status)}`
      : "";
  const queryLabel =
    filters.query.length > 0 ? ` · “${filters.query}”` : "";

  return (
    <div className="space-y-3">
      <div
        className="hidden overflow-x-auto rounded-lg border border-border focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none lg:block"
        role="region"
        aria-label="Runs table"
        tabIndex={0}
      >
        <table className="w-full min-w-[720px] border-collapse text-left text-small">
          <caption className="sr-only">
            Invoice runs with vendor, purchase order, amount, status,
            confidence, and creation time
          </caption>
          <thead className="bg-muted/30 text-micro text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                Invoice
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Vendor
              </th>
              <th
                scope="col"
                className="px-3 py-2 font-medium whitespace-nowrap"
              >
                PO
              </th>
              <th
                scope="col"
                className="px-3 py-2 text-right font-medium"
              >
                Amount
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Status
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Created
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <RunTableRow key={row.id} row={row} />
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-2 lg:hidden">
        {rows.map((row) => (
          <RunCard key={row.id} row={row} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-micro text-muted-foreground">
        <span>
          Showing {countLabel}
          {filterLabel}
          {queryLabel}
        </span>
        {active ? (
          <Link
            href="/#runs"
            className="text-small font-medium text-primary hover:underline"
          >
            Clear filters
          </Link>
        ) : null}
      </div>
    </div>
  );
}
