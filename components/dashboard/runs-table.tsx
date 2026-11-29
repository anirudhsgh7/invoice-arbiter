import Link from "next/link";
import { ArrowUpRight, Inbox, SearchX } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
      className="group inline-flex max-w-[170px] min-w-0 flex-col gap-0.5 text-foreground hover:text-primary"
    >
      <span className="inline-flex min-w-0 items-center gap-1 font-medium">
        <span className="truncate" title={label}>
          {label}
        </span>
        <ArrowUpRight
          className="size-3.5 shrink-0 opacity-60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </span>
      {row.invoiceNumber === null ? (
        <span className="text-micro text-muted-foreground">
          No invoice number
        </span>
      ) : (
        <span className="truncate text-micro text-muted-foreground">
          {row.fileName}
        </span>
      )}
    </Link>
  );
}

function RunTableRow({ row }: { row: DashboardRunRow }) {
  const status = dashboardStatus(row);

  return (
    <TableRow className="border-border align-top hover:bg-muted/30">
      <TableCell className="max-w-[170px] py-3 pl-3 pr-2">
        <RunLink row={row} />
      </TableCell>
      <TableCell className="max-w-[120px] py-3 whitespace-normal">
        <span className="line-clamp-2 text-small text-foreground">
          {row.vendorName ?? "—"}
        </span>
      </TableCell>
      <TableCell className="px-2 py-3 font-mono text-small whitespace-nowrap text-foreground">
        {row.poNumber ?? "No PO"}
      </TableCell>
      <TableCell className="px-2 py-3 text-right font-mono text-small tabular-nums text-foreground">
        {formatCents(row.totalCents, row.currency)}
      </TableCell>
      <TableCell className="px-2 py-3">
        <div className="flex flex-col items-start gap-1">
          <StatusBadge variant={status.variant}>
            {status.label}
          </StatusBadge>
          <ConfidenceLine row={row} />
        </div>
      </TableCell>
      <TableCell className="py-3 pr-3 pl-2 text-micro whitespace-nowrap text-muted-foreground">
        {formatInboxTime(row.createdAt)}
      </TableCell>
    </TableRow>
  );
}

function RunCard({ row }: { row: DashboardRunRow }) {
  const status = dashboardStatus(row);
  const label = runLabel(row);

  return (
    <Link
      href={`/runs/${row.id}`}
      aria-label={`Open run for ${label}`}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p
            className="truncate text-body-medium font-medium text-foreground"
            title={label}
          >
            {label}
          </p>
          <p className="truncate text-micro text-muted-foreground">
            {row.invoiceNumber === null
              ? "No invoice number"
              : row.fileName}
          </p>
          <p className="text-small text-muted-foreground">
            {row.vendorName ?? "—"}
          </p>
        </div>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-small">
        <div className="flex flex-col gap-0.5">
          <dt className="text-micro text-muted-foreground">PO</dt>
          <dd className="font-mono text-foreground">
            {row.poNumber ?? "No PO"}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-micro text-muted-foreground">Amount</dt>
          <dd className="font-mono text-foreground">
            {formatCents(row.totalCents, row.currency)}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-micro text-muted-foreground">
            Confidence
          </dt>
          <dd className="font-mono text-foreground">
            <ConfidenceLine row={row} />
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-micro text-muted-foreground">Created</dt>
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
    <div className="flex flex-col gap-3">
      <div className="hidden xl:block">
        <Table
          className="min-w-[690px]"
          containerClassName="rounded-xl border border-border focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          containerProps={{
            role: "region",
            "aria-label": "Runs table",
            tabIndex: 0,
          }}
        >
          <TableCaption className="sr-only">
            Invoice runs with vendor, purchase order, amount, status,
            confidence, and creation time
          </TableCaption>
          <TableHeader className="bg-muted/40">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="pl-3 pr-2 text-micro font-medium tracking-[0.08em] text-muted-foreground uppercase">
                Invoice
              </TableHead>
              <TableHead className="px-2 text-micro font-medium tracking-[0.08em] text-muted-foreground uppercase">
                Vendor
              </TableHead>
              <TableHead className="px-2 text-micro font-medium tracking-[0.08em] text-muted-foreground uppercase">
                PO
              </TableHead>
              <TableHead className="px-2 text-right text-micro font-medium tracking-[0.08em] text-muted-foreground uppercase">
                Amount
              </TableHead>
              <TableHead className="px-2 text-micro font-medium tracking-[0.08em] text-muted-foreground uppercase">
                Status
              </TableHead>
              <TableHead className="pr-3 pl-2 text-micro font-medium tracking-[0.08em] text-muted-foreground uppercase">
                Created
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <RunTableRow key={row.id} row={row} />
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col gap-2 xl:hidden">
        {rows.map((row) => (
          <RunCard key={row.id} row={row} />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-micro text-muted-foreground">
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
