import Link from "next/link";
import { Wallet } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import type {
  PurchaseOrderLedger,
  PurchaseOrderListRow,
} from "@/lib/procurement/types";
import {
  formatUtilization,
  purchaseOrderStatusBadge,
  vendorHref,
} from "@/lib/procurement/format";
import { formatCents } from "@/lib/run/format";
import { formatUtcDate } from "@/lib/report/format";
import { cn } from "@/lib/utils";

import { ProcurementSection } from "./procurement-section";
import { UtilizationBar } from "./utilization-bar";

function AmountItem({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "review" | "rejected";
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border px-3 py-2">
      <p className="text-micro text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-0.5 font-mono text-body-medium tabular-nums",
          tone === "review"
            ? "text-review"
            : tone === "rejected"
              ? "text-rejected"
              : "text-foreground",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function splitCallout(
  ledger: PurchaseOrderLedger,
  currency: string,
  status: PurchaseOrderListRow["status"],
): { tone: "approved" | "review" | "rejected"; text: string } {
  if (status !== "open" && ledger.pendingCents > 0) {
    return {
      tone: "rejected",
      text: `This purchase order is ${status}. ${formatCents(ledger.pendingCents, currency)} in review cannot be approved against it unless the PO is reopened.`,
    };
  }

  if (ledger.currentOverRemainingCents > 0) {
    return {
      tone: "rejected",
      text:
        ledger.currentOverToleranceCents > 0
          ? `Approved spend exceeds the PO total by ${formatCents(ledger.currentOverRemainingCents, currency)}; ${formatCents(ledger.currentOverToleranceCents, currency)} is beyond the ${formatCents(ledger.toleranceCents, currency)} tolerance.`
          : `Approved spend exceeds the PO total by ${formatCents(ledger.currentOverRemainingCents, currency)}, but remains within the ${formatCents(ledger.toleranceCents, currency)} tolerance.`,
    };
  }

  if (ledger.pendingCents <= 0) {
    return {
      tone: "approved",
      text: "No invoices in review against this PO.",
    };
  }

  if (ledger.projectedOverRemainingCents > 0) {
    const overTolerance =
      ledger.projectedOverToleranceCents > 0
        ? ` and ${formatCents(ledger.projectedOverToleranceCents, currency)} beyond the ${formatCents(ledger.toleranceCents, currency)} tolerance`
        : " but within the tolerance";

    return {
      tone: "review",
      text: `Split invoice in review. ${formatCents(ledger.approvedCents, currency)} approved + ${formatCents(ledger.pendingCents, currency)} in review = ${formatCents(ledger.projectedCents, currency)} against a ${formatCents(ledger.totalCents, currency)} PO. If approved, this PO would be ${formatCents(ledger.projectedOverRemainingCents, currency)} over the remaining balance${overTolerance}.`,
    };
  }

  return {
    tone: "approved",
    text: `If the invoice(s) in review are approved, this PO remains within the remaining balance and ${formatCents(ledger.toleranceCents, currency)} tolerance.`,
  };
}

const CALLOUT_STYLES = {
  approved: "border-approved-border bg-approved-bg",
  review: "border-review-border bg-review-bg",
  rejected: "border-rejected-border bg-rejected-bg",
} as const;

export function PoLedger({ po }: { po: PurchaseOrderListRow }) {
  const { ledger } = po;
  const status = purchaseOrderStatusBadge(po.status);
  const callout = splitCallout(
    ledger,
    po.currency,
    po.status,
  );
  const pendingPct =
    po.totalCents > 0
      ? (ledger.pendingCents / po.totalCents) * 100
      : 0;

  return (
    <ProcurementSection
      id="po-ledger"
      title="PO ledger"
      description="Approved spend and the current review position."
      icon={Wallet}
      actions={
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      }
    >
      <div className="mb-4 space-y-1">
        <Link
          href={vendorHref(po.vendorId)}
          className="text-body-medium font-medium text-foreground hover:text-primary hover:underline"
        >
          {po.vendorName}
        </Link>
        <p className="text-small text-muted-foreground">
          {po.description ?? "No description recorded"}
        </p>
        <p className="text-micro text-muted-foreground">
          Issued {formatUtcDate(po.issuedAt)}
        </p>
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
        <AmountItem
          label="PO total"
          value={formatCents(po.totalCents, po.currency)}
        />
        <AmountItem
          label="Approved billed"
          value={formatCents(
            ledger.approvedCents,
            po.currency,
          )}
        />
        <AmountItem
          label="In review"
          value={formatCents(ledger.pendingCents, po.currency)}
          tone={ledger.pendingCents > 0 ? "review" : "default"}
        />
        <AmountItem
          label="Remaining"
          value={formatCents(
            ledger.remainingCents,
            po.currency,
          )}
          tone={
            ledger.remainingCents < 0 ? "rejected" : "default"
          }
        />
        <AmountItem
          label="Current matching tolerance"
          value={formatCents(
            ledger.toleranceCents,
            po.currency,
          )}
        />
        {ledger.rejectedCents > 0 ? (
          <AmountItem
            label="Rejected (not billed)"
            value={formatCents(
              ledger.rejectedCents,
              po.currency,
            )}
            tone="rejected"
          />
        ) : null}
      </div>

      <div className="mt-5 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-small">
          <span className="font-mono tabular-nums text-foreground">
            Approved {formatUtilization(ledger.utilizationPct)}
          </span>
          <span className="text-muted-foreground">
            In review{" "}
            <span className="font-mono text-review">
              {formatCents(ledger.pendingCents, po.currency)}
            </span>
          </span>
        </div>
        <UtilizationBar
          approvedPct={ledger.utilizationPct}
          pendingPct={pendingPct}
          className="h-2"
        />
        {ledger.projectedUtilizationPct !== null &&
        ledger.projectedUtilizationPct > 100 ? (
          <p className="text-micro text-review">
            Projected{" "}
            {formatUtilization(ledger.projectedUtilizationPct)} if
            all review invoices are approved.
          </p>
        ) : null}
      </div>

      <div
        className={cn(
          "mt-4 rounded-lg border px-3 py-2 text-small text-foreground",
          CALLOUT_STYLES[callout.tone],
        )}
      >
        {callout.text}
      </div>

      {ledger.rejectedCents > 0 ? (
        <p className="mt-2 text-micro text-muted-foreground">
          Rejected runs are shown below and are not billed against this
          PO.
        </p>
      ) : null}
    </ProcurementSection>
  );
}
