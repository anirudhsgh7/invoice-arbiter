import Link from "next/link";
import { ArrowUpRight, ClipboardList } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import {
  formatUtilization,
  purchaseOrderHref,
  purchaseOrderStatusBadge,
} from "@/lib/procurement/format";
import type { PurchaseOrderListRow } from "@/lib/procurement/types";
import { formatCents } from "@/lib/run/format";
import { cn } from "@/lib/utils";

import { ProcurementEmpty } from "./procurement-empty";
import { ProcurementSection } from "./procurement-section";
import { UtilizationBar } from "./utilization-bar";

function pendingPercentage(po: PurchaseOrderListRow): number {
  return po.totalCents > 0
    ? (po.ledger.pendingCents / po.totalCents) * 100
    : 0;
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
      icon={ClipboardList}
    >
      {pos.length === 0 ? (
        <ProcurementEmpty
          icon={ClipboardList}
          title="No purchase orders for this vendor"
          description="This vendor has no linked purchase orders."
        />
      ) : (
        <>
          <div
            className="hidden overflow-x-auto rounded-lg border border-border focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none lg:block"
            role="region"
            aria-label="Vendor purchase orders table"
            tabIndex={0}
          >
            <table className="w-full min-w-[820px] border-collapse text-left text-small">
              <caption className="sr-only">
                Vendor purchase orders with status, total, approved
                spend, in-review amount, remaining balance, and
                utilization
              </caption>
              <thead className="bg-muted/30 text-micro text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    PO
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
                    Approved
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right font-medium"
                  >
                    In review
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
                </tr>
              </thead>
              <tbody>
                {pos.map((po) => {
                  const status = purchaseOrderStatusBadge(
                    po.status,
                  );

                  return (
                    <tr
                      key={po.id}
                      className="border-t border-border align-top"
                    >
                      <td className="px-3 py-3">
                        <Link
                          href={purchaseOrderHref(po.id)}
                          className="inline-flex items-center gap-1 font-mono font-medium text-foreground hover:text-primary"
                        >
                          {po.poNumber}
                          <ArrowUpRight
                            className="size-3.5 opacity-60"
                            aria-hidden="true"
                          />
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge variant={status.variant}>
                          {status.label}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                        {formatCents(po.totalCents, po.currency)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                        {formatCents(
                          po.ledger.approvedCents,
                          po.currency,
                        )}
                      </td>
                      <td
                        className={cn(
                          "px-3 py-3 text-right font-mono tabular-nums",
                          po.ledger.pendingCents > 0
                            ? "text-review"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatCents(
                          po.ledger.pendingCents,
                          po.currency,
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                        {formatCents(
                          po.ledger.remainingCents,
                          po.currency,
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex min-w-[110px] flex-col gap-1">
                          <span className="font-mono text-small tabular-nums text-foreground">
                            {formatUtilization(
                              po.ledger.utilizationPct,
                            )}
                          </span>
                          <UtilizationBar
                            approvedPct={po.ledger.utilizationPct}
                            pendingPct={pendingPercentage(po)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 lg:hidden">
            {pos.map((po) => {
              const status = purchaseOrderStatusBadge(po.status);

              return (
                <Link
                  key={po.id}
                  href={purchaseOrderHref(po.id)}
                  aria-label={`Open purchase order ${po.poNumber}`}
                  className="block rounded-lg border border-border px-3 py-3 transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-mono text-body-medium font-medium text-foreground">
                      {po.poNumber}
                    </p>
                    <StatusBadge variant={status.variant}>
                      {status.label}
                    </StatusBadge>
                  </div>
                  <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-small">
                    <div>
                      <dt className="text-muted-foreground">Total</dt>
                      <dd className="font-mono text-foreground">
                        {formatCents(po.totalCents, po.currency)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Approved
                      </dt>
                      <dd className="font-mono text-foreground">
                        {formatCents(
                          po.ledger.approvedCents,
                          po.currency,
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Remaining
                      </dt>
                      <dd className="font-mono text-foreground">
                        {formatCents(
                          po.ledger.remainingCents,
                          po.currency,
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        In review
                      </dt>
                      <dd
                        className={cn(
                          "font-mono",
                          po.ledger.pendingCents > 0
                            ? "text-review"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatCents(
                          po.ledger.pendingCents,
                          po.currency,
                        )}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="w-12 shrink-0 font-mono text-micro text-foreground">
                      {formatUtilization(po.ledger.utilizationPct)}
                    </span>
                    <UtilizationBar
                      approvedPct={po.ledger.utilizationPct}
                      pendingPct={pendingPercentage(po)}
                      className="flex-1"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </ProcurementSection>
  );
}
