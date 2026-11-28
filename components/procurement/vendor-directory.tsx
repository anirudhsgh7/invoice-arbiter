import Link from "next/link";
import { Building2 } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import type {
  VendorListRow,
  VendorListSummary,
} from "@/lib/procurement/types";
import { formatCents, formatInteger } from "@/lib/run/format";

import { VendorCard } from "./vendor-card";

function VendorSummaryStrip({
  summary,
}: {
  summary: VendorListSummary;
}) {
  return (
    <div className="rounded-[10px] border border-border bg-card px-5 py-4 shadow-card">
      <p className="text-body-medium font-medium text-foreground">
        {formatInteger(summary.totalCount)} vendors ·{" "}
        {formatInteger(summary.approvedCount)} approved ·{" "}
        {formatInteger(summary.pendingCount)} pending ·{" "}
        {formatInteger(summary.blockedCount)} blocked
      </p>
      <p className="mt-1 text-small text-muted-foreground">
        Approved spend{" "}
        <span className="font-mono text-foreground">
          {formatCents(summary.approvedSpendCents, "USD")}
        </span>
      </p>
      <p className="mt-1 text-micro text-muted-foreground">
        USD approved spend across all listed vendors.
      </p>
    </div>
  );
}

export function VendorDirectory({
  rows,
  summary,
}: {
  rows: VendorListRow[];
  summary: VendorListSummary;
}) {
  return (
    <div className="space-y-6">
      <VendorSummaryStrip summary={summary} />

      {rows.length === 0 ? (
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
              <Link href="/">Back to dashboard</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} />
          ))}
        </div>
      )}
    </div>
  );
}
