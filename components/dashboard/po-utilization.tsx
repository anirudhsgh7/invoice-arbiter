import Link from "next/link";
import { ArrowUpRight, ClipboardList } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { DashboardPoUtilization } from "@/lib/dashboard/types";
import { purchaseOrderHref } from "@/lib/procurement/format";
import { formatCents } from "@/lib/run/format";
import { cn } from "@/lib/utils";

import { DashboardEmpty } from "./dashboard-empty";
import { DashboardSection } from "./dashboard-section";

export function PoUtilization({
  pos,
}: {
  pos: DashboardPoUtilization[];
}) {
  return (
    <DashboardSection
      id="po-utilization"
      title="PO utilization"
      description="Open POs · approved spend"
      icon={ClipboardList}
      actions={
        <Button
          asChild
          size="sm"
          variant="ghost"
          className="gap-1"
        >
          <Link href="/purchase-orders">
            View all POs
            <ArrowUpRight
              className="size-3.5"
              aria-hidden="true"
            />
          </Link>
        </Button>
      }
    >
      {pos.length === 0 ? (
        <DashboardEmpty
          icon={ClipboardList}
          title="No open purchase orders"
          description="Open POs and approved spend will appear here."
        />
      ) : (
        <ul className="space-y-3">
          {pos.map((po) => {
            const pct = po.utilizationPct;
            const over = pct !== null && pct > 100;

            return (
              <li
                key={po.id}
                className="border-b border-border pb-3 last:border-b-0 last:pb-0"
              >
                <Link
                  href={purchaseOrderHref(po.id)}
                  aria-label={`Open purchase order ${po.poNumber}`}
                  className="block space-y-1.5 rounded-md transition-colors hover:bg-muted/20 focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-body-medium text-foreground">
                        {po.poNumber}
                      </p>
                      <p
                        className="truncate text-micro text-muted-foreground"
                        title={po.vendorName}
                      >
                        {po.vendorName}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "font-mono text-small tabular-nums",
                        over ? "text-rejected" : "text-foreground",
                      )}
                    >
                      {pct !== null ? `${pct.toFixed(1)}%` : "—"}
                    </span>
                  </div>

                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                    aria-hidden="true"
                  >
                    <div
                      className={cn(
                        "h-full rounded-full",
                        over ? "bg-rejected-dot" : "bg-primary",
                      )}
                      style={{
                        width: `${Math.min(100, Math.max(0, pct ?? 0))}%`,
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-micro text-muted-foreground">
                    <span className="font-mono">
                      {formatCents(po.billedCents, po.currency)} /{" "}
                      {formatCents(po.totalCents, po.currency)}
                    </span>
                    <span>
                      {po.remainingCents < 0 ? (
                        <span className="text-rejected">
                          Over PO by{" "}
                          {formatCents(
                            Math.abs(po.remainingCents),
                            po.currency,
                          )}
                        </span>
                      ) : (
                        <>
                          Remaining{" "}
                          <span className="font-mono text-foreground">
                            {formatCents(
                              po.remainingCents,
                              po.currency,
                            )}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardSection>
  );
}
