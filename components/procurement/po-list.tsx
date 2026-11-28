import Link from "next/link";
import { ArrowUpRight, ClipboardList } from "lucide-react";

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
import { formatCents } from "@/lib/run/format";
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
    <div className="hidden overflow-hidden rounded-[10px] border border-border bg-card shadow-card lg:block">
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
          <thead className="bg-muted/30 text-micro text-muted-foreground">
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
                      className="group inline-flex items-center gap-1 font-mono font-medium text-foreground hover:text-primary"
                    >
                      {row.poNumber}
                      <ArrowUpRight
                        className="size-3.5 opacity-60"
                        aria-hidden="true"
                      />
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
                    {formatCents(row.totalCents, row.currency)}
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                    {formatCents(
                      row.ledger.approvedCents,
                      row.currency,
                    )}
                    {row.ledger.pendingCents > 0 ? (
                      <span className="mt-0.5 block text-micro text-review">
                        +{" "}
                        {formatCents(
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
                    {formatCents(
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
      aria-label={`Open purchase order ${row.poNumber}`}
      className="block rounded-lg border border-border bg-card px-3 py-3 transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40"
    >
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
            {formatCents(row.totalCents, row.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Billed</dt>
          <dd className="font-mono text-foreground">
            {formatCents(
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
            {formatCents(
              row.ledger.pendingCents,
              row.currency,
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Remaining</dt>
          <dd className="font-mono text-foreground">
            {formatCents(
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

function PoSummary({
  summary,
}: {
  summary: PurchaseOrderSummary;
}) {
  const canceled =
    summary.canceledCount > 0
      ? ` · ${summary.canceledCount} canceled`
      : "";

  return (
    <div className="rounded-[10px] border border-border bg-card px-5 py-4 shadow-card">
      <p className="text-body-medium font-medium text-foreground">
        {summary.totalCount} POs · {summary.openCount} open ·{" "}
        {summary.closedCount} closed{canceled}
      </p>
      <p className="mt-1 text-small text-muted-foreground">
        Approved spend{" "}
        <span className="font-mono text-foreground">
          {formatCents(summary.approvedCents, "USD")}
        </span>{" "}
        · Remaining{" "}
        <span className="font-mono text-foreground">
          {formatCents(summary.remainingCents, "USD")}
        </span>{" "}
        · In review{" "}
        <span className="font-mono text-foreground">
          {formatCents(summary.inReviewCents, "USD")}
        </span>
      </p>
      <p className="mt-1 text-micro text-muted-foreground">
        USD amounts · approved spend only.
      </p>
    </div>
  );
}

export function PoList({
  rows,
  summary,
}: {
  rows: PurchaseOrderListRow[];
  summary: PurchaseOrderSummary;
}) {
  return (
    <div className="space-y-6">
      <PoSummary summary={summary} />

      {rows.length === 0 ? (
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
              <Link href="/">Back to dashboard</Link>
            </Button>
          }
        />
      ) : (
        <>
          <PoTable rows={rows} />
          <div className="space-y-2 lg:hidden">
            {rows.map((row) => (
              <PoCard key={row.id} row={row} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
