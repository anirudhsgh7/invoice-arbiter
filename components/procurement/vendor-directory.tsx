import Link from "next/link";
import { Building2, SearchX } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import type {
  VendorListRow,
  VendorListSummary,
} from "@/lib/procurement/types";
import { formatCompactCents, formatInteger } from "@/lib/run/format";

import { VendorCard } from "./vendor-card";

export function VendorSummaryStrip({
  summary,
}: {
  summary: VendorListSummary;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-body-medium text-foreground">
        {formatInteger(summary.totalCount)} vendors ·{" "}
        {formatInteger(summary.approvedCount)} approved ·{" "}
        {formatInteger(summary.pendingCount)} pending ·{" "}
        {formatInteger(summary.blockedCount)} blocked
      </p>
      <p
        className="text-small text-muted-foreground"
        title="USD approved spend"
      >
        Approved spend{" "}
        <span className="font-mono text-foreground tabular-nums">
          {formatCompactCents(summary.approvedSpendCents, "USD")}
        </span>
      </p>
    </div>
  );
}

export function VendorDirectory({
  rows,
  totalCount,
}: {
  rows: VendorListRow[];
  totalCount: number;
}) {
  return (
    <div className="space-y-6">
      {rows.length === 0 ? (
        totalCount === 0 ? (
          <EmptyState
            icon={Building2}
            title="No vendors loaded"
            description="The vendor master is empty. Restore the demo seed to see approved, pending, and blocked vendors."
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
            title="No vendors match"
            description="Try a different search or status."
            action={
              <Button
                asChild
                variant="outline"
                size="lg"
                className="px-4"
              >
                <Link href="/vendors">Clear filters</Link>
              </Button>
            }
          />
        )
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} />
          ))}
        </div>
      )}
    </div>
  );
}
