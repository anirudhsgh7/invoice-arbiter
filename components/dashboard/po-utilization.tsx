import Link from "next/link";
import { ArrowUpRight, ClipboardList } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { DashboardPoUtilization } from "@/lib/dashboard/types";
import { purchaseOrderHref } from "@/lib/procurement/format";
import { cn } from "@/lib/utils";

import { DashboardEmpty } from "./dashboard-empty";
import { DashboardSection } from "./dashboard-section";

const DISPLAY_LIMIT = 4;

function formatCompactCents(cents: number, currency: string): string {
  const code = /^[A-Z]{3}$/.test(currency) ? currency : "USD";
  const hasCents = cents % 100 !== 0;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(cents / 100);
}

export function PoUtilization({
  pos,
}: {
  pos: DashboardPoUtilization[];
}) {
  return (
    <DashboardSection
      id="po-utilization"
      title="PO utilization"
      actions={
        <Button
          asChild
          size="sm"
          variant="ghost"
          className="gap-1"
        >
          <Link href="/purchase-orders">
            View all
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
        <ul className="flex flex-col gap-1">
          {pos.slice(0, DISPLAY_LIMIT).map((po) => {
            const pct = po.utilizationPct;
            const high = pct !== null && pct >= 90;
            const pctLabel = pct !== null ? `${Math.round(pct)}%` : "—";

            return (
              <li key={po.id}>
                <Link
                  href={purchaseOrderHref(po.id)}
                  aria-label={`Open purchase order ${po.poNumber}`}
                  className="group flex flex-col gap-2 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p
                      className="min-w-0 truncate text-small"
                      title={`${po.poNumber} · ${po.vendorName}`}
                    >
                      <span className="font-mono font-medium text-foreground">
                        {po.poNumber}
                      </span>
                      <span className="text-muted-foreground">
                        {" "}
                        · {po.vendorName}
                      </span>
                    </p>
                    <span className="shrink-0 font-mono text-small text-foreground tabular-nums">
                      {pctLabel}
                    </span>
                  </div>

                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                    aria-hidden="true"
                  >
                    <div
                      className={cn(
                        "h-full rounded-full",
                        pct === null
                          ? "bg-border-strong"
                          : high
                            ? "bg-review-dot"
                            : "bg-money-green",
                      )}
                      style={{
                        width: `${Math.min(100, Math.max(0, pct ?? 0))}%`,
                      }}
                    />
                  </div>

                  <p className="font-mono text-micro text-foreground">
                    {formatCompactCents(po.billedCents, po.currency)}
                    <span className="text-muted-foreground"> / </span>
                    {formatCompactCents(po.totalCents, po.currency)}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardSection>
  );
}
