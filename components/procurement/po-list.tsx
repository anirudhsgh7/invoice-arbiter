import Link from "next/link";
import { ClipboardList, SearchX } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import {
  formatUtilization,
  purchaseOrderHref,
  purchaseOrderStatusBadge,
  vendorHref,
} from "@/lib/procurement/format";
import type {
  PurchaseOrderListRow,
  PurchaseOrderSummary,
} from "@/lib/procurement/types";
import { formatCompactCents } from "@/lib/run/format";
import { formatUtcDate } from "@/lib/report/format";
import { cn } from "@/lib/utils";

import { UtilizationBar } from "./utilization-bar";

function pendingPercentage(row: PurchaseOrderListRow): number {
  return row.totalCents > 0
    ? (row.ledger.pendingCents / row.totalCents) * 100
    : 0;
}

function PoTable({ rows }: { rows: PurchaseOrderListRow[] }) {
  return (
    <div className="hidden overflow-hidden rounded-xl border border-border bg-card xl:block">
      <div
        className="overflow-x-auto focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40 focus-visible:outline-none"
        role="region"
        aria-label="Purchase orders table"
        tabIndex={0}
      >
        <table className="w-full min-w-[940px] border-collapse text-left text-small">
          <caption className="sr-only">
            Purchase orders with vendor, status, totals, approved
            spend, in-review amounts, remaining balances, utilization,
            and issue date
          </caption>
          <thead className="bg-surface-subtle text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                PO
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Vendor
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Status
              </th>
              <th
                scope="col"
                className="px-3 py-2 text-right font-medium"
              >
                Total
              </th>
              <th
                scope="col"
                className="px-3 py-2 text-right font-medium"
              >
                Billed
              </th>
              <th
                scope="col"
                className="px-3 py-2 text-right font-medium"
              >
                Remaining
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Utilization
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Issued
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const status = purchaseOrderStatusBadge(row.status);

              return (
                <tr
                  key={row.id}
                  className="border-t border-border align-top"
                >
                  <td className="px-3 py-3">
                    <Link
                      href={purchaseOrderHref(row.id)}
                      className="font-mono font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      {row.poNumber}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={vendorHref(row.vendorId)}
                      className="block max-w-[180px] truncate text-small text-foreground hover:text-primary hover:underline"
                      title={row.vendorName}
                    >
                      {row.vendorName}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge variant={status.variant}>
                      {status.label}
                    </StatusBadge>
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                    {formatCompactCents(row.totalCents, row.currency)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                    {formatCompactCents(
                      row.ledger.approvedCents,
                      row.currency,
                    )}
                    {row.ledger.pendingCents > 0 ? (
                      <span className="mt-0.5 block text-micro text-review">
                        +{" "}
                        {formatCompactCents(
                          row.ledger.pendingCents,
                          row.currency,
                        )}{" "}
                        in review
                      </span>
                    ) : null}
                  </td>
                  <td
                    className={cn(
                      "px-3 py-3 text-right font-mono tabular-nums",
                      row.ledger.remainingCents < 0
                        ? "text-rejected"
                        : "text-foreground",
                    )}
                  >
                    {formatCompactCents(
                      row.ledger.remainingCents,
                      row.currency,
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex min-w-[120px] flex-col gap-1">
                      <span className="font-mono text-small tabular-nums text-foreground">
                        {formatUtilization(
                          row.ledger.utilizationPct,
                        )}
                      </span>
                      <UtilizationBar
                        approvedPct={row.ledger.utilizationPct}
                        pendingPct={pendingPercentage(row)}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-3 text-micro whitespace-nowrap text-muted-foreground">
                    {formatUtcDate(row.issuedAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PoCard({ row }: { row: PurchaseOrderListRow }) {
  const status = purchaseOrderStatusBadge(row.status);
  const pendingPct = pendingPercentage(row);

  return (
    <Link
      href={purchaseOrderHref(row.id)}
      className="block rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:border-money-green focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <span className="sr-only">Open purchase order </span>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-body-medium font-medium text-foreground">
            {row.poNumber}
          </p>
          <p
            className="truncate text-small text-muted-foreground"
            title={row.vendorName}
          >
            {row.vendorName}
          </p>
        </div>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-small">
        <div>
          <dt className="text-muted-foreground">Total</dt>
          <dd className="font-mono text-foreground">
            {formatCompactCents(row.totalCents, row.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Billed</dt>
          <dd className="font-mono text-foreground">
            {formatCompactCents(
              row.ledger.approvedCents,
              row.currency,
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">In review</dt>
          <dd
            className={cn(
              "font-mono",
              row.ledger.pendingCents > 0
                ? "text-review"
                : "text-muted-foreground",
            )}
          >
            {formatCompactCents(
              row.ledger.pendingCents,
              row.currency,
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Remaining</dt>
          <dd className="font-mono text-foreground">
            {formatCompactCents(
              row.ledger.remainingCents,
              row.currency,
            )}
          </dd>
        </div>
      </dl>

      <div className="mt-2 flex items-center gap-2">
        <span className="w-12 shrink-0 font-mono text-micro text-foreground">
          {formatUtilization(row.ledger.utilizationPct)}
        </span>
        <UtilizationBar
          approvedPct={row.ledger.utilizationPct}
          pendingPct={pendingPct}
          className="flex-1"
        />
      </div>

      <p className="mt-1 text-micro text-muted-foreground">
        Issued {formatUtcDate(row.issuedAt)}
      </p>
    </Link>
  );
}

function SummaryMetric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="min-w-0 px-5 py-4">
      <p className="text-[11px] leading-4 font-medium tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-2 text-[24px] leading-7 font-semibold tracking-[-0.03em] text-foreground tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-micro leading-4 text-muted-foreground">
        {detail}
      </p>
    </div>
  );
}

export function PoSummary({
  summary,
}: {
  summary: PurchaseOrderSummary;
}) {
  const canceled =
    summary.canceledCount > 0
      ? ` · ${summary.canceledCount} canceled`
      : "";

  return (
    <section aria-label="Purchase order summary">
      <div className="grid grid-cols-2 divide-x divide-y divide-border/80 overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-4 lg:divide-y-0">
        <SummaryMetric
          label="Purchase orders"
          value={String(summary.totalCount)}
          detail={`${summary.openCount} open · ${summary.closedCount} closed${canceled}`}
        />
        <SummaryMetric
          label="Approved spend"
          value={formatCompactCents(summary.approvedCents, "USD")}
          detail="Approved invoices only"
        />
        <SummaryMetric
          label="Remaining"
          value={formatCompactCents(summary.remainingCents, "USD")}
          detail="Open PO balances"
        />
        <SummaryMetric
          label="In review"
          value={formatCompactCents(summary.inReviewCents, "USD")}
          detail="Not billed"
        />
      </div>
    </section>
  );
}

export function PoList({
  rows,
  totalCount,
}: {
  rows: PurchaseOrderListRow[];
  totalCount: number;
}) {
  return (
    <div className="space-y-6">
      {rows.length === 0 ? (
        totalCount === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No purchase orders loaded"
            description="The procurement dataset is empty. Restore the demo seed to see purchase orders and utilization."
            action={
              <Button
                asChild
                variant="outline"
                size="lg"
                className="px-4"
              >
                <Link href="/dashboard">Back to dashboard</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="No purchase orders match"
            description="Try a different search or status."
            action={
              <Button
                asChild
                variant="outline"
                size="lg"
                className="px-4"
              >
                <Link href="/purchase-orders">Clear filters</Link>
              </Button>
            }
          />
        )
      ) : (
        <>
          <PoTable rows={rows} />
          <div className="grid gap-3 md:grid-cols-2 xl:hidden">
            {rows.map((row) => (
              <PoCard key={row.id} row={row} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
