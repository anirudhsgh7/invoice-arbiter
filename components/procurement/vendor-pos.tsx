import Link from "next/link";
import { ClipboardList } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import {
  formatUtilization,
  purchaseOrderHref,
  purchaseOrderStatusBadge,
} from "@/lib/procurement/format";
import type { PurchaseOrderListRow } from "@/lib/procurement/types";
import { formatUtcDate } from "@/lib/report/format";
import { formatCompactCents } from "@/lib/run/format";
import { cn } from "@/lib/utils";

import { ProcurementEmpty } from "./procurement-empty";
import { ProcurementSection } from "./procurement-section";
import { UtilizationBar } from "./utilization-bar";

function pendingPercentage(po: PurchaseOrderListRow): number {
  return po.totalCents > 0
    ? (po.ledger.pendingCents / po.totalCents) * 100
    : 0;
}

function VendorPoCard({ po }: { po: PurchaseOrderListRow }) {
  const status = purchaseOrderStatusBadge(po.status);

  return (
    <Link
      href={purchaseOrderHref(po.id)}
      className="block rounded-md px-2 py-3 transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <span className="sr-only">Open purchase order </span>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-body-medium font-medium text-foreground">
            {po.poNumber}
          </p>
          <p className="mt-0.5 truncate text-small text-muted-foreground">
            {po.description ?? "No description recorded"}
          </p>
        </div>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-small">
        <div>
          <dt className="text-micro text-muted-foreground">Total</dt>
          <dd className="font-mono text-foreground">
            {formatCompactCents(po.totalCents, po.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-micro text-muted-foreground">Approved</dt>
          <dd className="font-mono text-foreground">
            {formatCompactCents(po.ledger.approvedCents, po.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-micro text-muted-foreground">In review</dt>
          <dd
            className={cn(
              "font-mono",
              po.ledger.pendingCents > 0
                ? "text-review"
                : "text-muted-foreground",
            )}
          >
            {formatCompactCents(po.ledger.pendingCents, po.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-micro text-muted-foreground">Remaining</dt>
          <dd
            className={cn(
              "font-mono",
              po.ledger.remainingCents < 0
                ? "text-rejected"
                : "text-foreground",
            )}
          >
            {formatCompactCents(po.ledger.remainingCents, po.currency)}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center gap-2">
        <span className="w-12 shrink-0 font-mono text-micro text-foreground">
          {formatUtilization(po.ledger.utilizationPct)}
        </span>
        <UtilizationBar
          approvedPct={po.ledger.utilizationPct}
          pendingPct={pendingPercentage(po)}
          className="flex-1"
        />
      </div>
      <p className="mt-1 text-micro text-muted-foreground">
        Issued {formatUtcDate(po.issuedAt)}
      </p>
    </Link>
  );
}

export function VendorPos({
  pos,
}: {
  pos: PurchaseOrderListRow[];
}) {
  return (
    <ProcurementSection
      id="vendor-pos"
      title="Purchase orders"
      description="Open and closed purchase orders for this vendor."
    >
      {pos.length === 0 ? (
        <ProcurementEmpty
          icon={ClipboardList}
          title="No purchase orders for this vendor"
          description="This vendor has no linked purchase orders."
        />
      ) : (
        <div className="divide-y divide-border/80">
          {pos.map((po) => (
            <VendorPoCard key={po.id} po={po} />
          ))}
        </div>
      )}
    </ProcurementSection>
  );
}
