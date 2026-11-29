import Link from "next/link";
import { Inbox, SearchX } from "lucide-react";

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
import { isFilterActive } from "@/lib/dashboard/filters";
import {
  dashboardStatus,
  formatTrendLabel,
} from "@/lib/dashboard/format";
import type {
  DashboardFilterState,
  DashboardRunRow,
} from "@/lib/dashboard/types";
import { formatUtcDateTime } from "@/lib/report/format";
import { formatCompactCents } from "@/lib/run/format";

import { DashboardEmpty } from "./dashboard-empty";

function runLabel(row: DashboardRunRow): string {
  return row.invoiceNumber ?? row.fileName;
}

function ShortDate({
  createdAt,
  className,
}: {
  createdAt: string;
  className?: string;
}) {
  return (
    <time
      dateTime={createdAt}
      title={formatUtcDateTime(createdAt)}
      className={className}
    >
      {formatTrendLabel(createdAt.slice(0, 10))}
    </time>
  );
}

function RunLink({ row }: { row: DashboardRunRow }) {
  return (
    <Link
      href={`/runs/${row.id}`}
      title={row.fileName}
      className="font-medium text-foreground after:absolute after:inset-0 after:block after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring/40 focus-visible:after:ring-inset"
    >
      <span className="sr-only">Open run for </span>
      {row.invoiceNumber ?? (
        <span className="text-muted-foreground">
          No invoice number
        </span>
      )}
    </Link>
  );
}

function RunTableRow({ row }: { row: DashboardRunRow }) {
  const status = dashboardStatus(row);

  return (
    <TableRow className="relative border-border transition-colors hover:bg-muted/30 has-[a:focus-visible]:bg-muted/30">
      <TableCell className="max-w-[170px] py-3 pr-2 pl-3">
        <RunLink row={row} />
      </TableCell>
      <TableCell className="max-w-[150px] py-3">
        <span
          className="block truncate whitespace-nowrap text-small text-foreground"
          title={row.vendorName ?? undefined}
        >
          {row.vendorName ?? "—"}
        </span>
      </TableCell>
      <TableCell className="px-2 py-3 font-mono text-small whitespace-nowrap">
        {row.poNumber ?? (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="px-2 py-3 text-right font-mono text-small tabular-nums text-foreground">
        {formatCompactCents(row.totalCents, row.currency)}
      </TableCell>
      <TableCell className="px-2 py-3">
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </TableCell>
      <TableCell className="py-3 pr-3 pl-2 text-micro whitespace-nowrap text-muted-foreground">
        <ShortDate createdAt={row.createdAt} />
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
      title={row.fileName}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <span className="sr-only">Open run for </span>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p
            className="truncate text-body-medium font-medium text-foreground"
            title={label}
          >
            {row.invoiceNumber ?? "No invoice number"}
          </p>
          <p className="truncate text-small text-muted-foreground">
            {row.vendorName ?? "—"}
          </p>
        </div>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>

      <dl className="grid grid-cols-3 gap-3 text-small">
        <div className="flex flex-col gap-0.5">
          <dt className="text-micro text-muted-foreground">PO</dt>
          <dd className="font-mono text-foreground">
            {row.poNumber ?? (
              <span className="text-muted-foreground">—</span>
            )}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-micro text-muted-foreground">Amount</dt>
          <dd className="font-mono text-foreground">
            {formatCompactCents(row.totalCents, row.currency)}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-micro text-muted-foreground">Created</dt>
          <dd className="text-foreground">
            <ShortDate createdAt={row.createdAt} />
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

  return (
    <div className="flex flex-col gap-3">
      <div className="hidden xl:block">
        <Table
          className="min-w-[620px]"
          containerClassName="rounded-xl border border-border focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          containerProps={{
            role: "region",
            "aria-label": "Runs table",
            tabIndex: 0,
          }}
        >
          <TableCaption className="sr-only">
            Invoice runs with vendor, purchase order, amount, status,
            and creation time
          </TableCaption>
          <TableHeader className="bg-muted/40">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="pr-2 pl-3 text-micro font-medium tracking-[0.08em] text-muted-foreground uppercase">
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
    </div>
  );
}
