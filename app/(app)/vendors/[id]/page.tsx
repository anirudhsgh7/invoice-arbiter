import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { LinkedRuns } from "@/components/procurement/linked-runs";
import { VendorIdentity } from "@/components/procurement/vendor-identity";
import { VendorPos } from "@/components/procurement/vendor-pos";
import { VendorStatusCallout } from "@/components/procurement/vendor-status-callout";
import { VendorSummary } from "@/components/procurement/vendor-summary";
import { Button } from "@/components/ui/button";
import { isUuid } from "@/lib/ids";
import { vendorStatusBadge } from "@/lib/procurement/format";
import { getVendorDetail } from "@/lib/procurement/load";
import { getActiveRules } from "@/lib/rules/load";
import { toPurchaseOrderToleranceOptions } from "@/lib/rules/options";

// The page reads dynamic params and the database; allow a blocking render.
export const instant = false;

type VendorPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: VendorPageProps): Promise<Metadata> {
  const { id } = await params;

  if (!isUuid(id)) {
    return { title: "Vendor" };
  }

  const detail = await getVendorDetail(id);

  if (!detail) {
    return { title: "Vendor not found" };
  }

  return {
    title: `Vendor ${detail.vendor.name}`,
  };
}

export default async function VendorPage({
  params,
}: VendorPageProps) {
  const { id } = await params;

  if (!isUuid(id)) {
    notFound();
  }

  const rules = await getActiveRules();
  const detail = await getVendorDetail(
    id,
    toPurchaseOrderToleranceOptions(rules.settings),
  );

  if (!detail) {
    notFound();
  }

  const status = vendorStatusBadge(detail.vendor.status);

  return (
    <div className="space-y-6">
      <PageHeader
        title={detail.vendor.name}
        description={`${status.label} · ${detail.vendor.country ?? "No country"} · ${detail.vendor.taxId ?? "No tax ID"}`}
        actions={
          <Button
            asChild
            size="lg"
            variant="outline"
            className="gap-2 px-4"
          >
            <Link href="/vendors">
              <ArrowLeft
                className="size-4"
                aria-hidden="true"
              />
              All vendors
            </Link>
          </Button>
        }
      />

      <VendorStatusCallout status={detail.vendor.status} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="min-w-0 space-y-6">
          <VendorSummary summary={detail.summary} />
          <VendorPos pos={detail.pos} />
          <LinkedRuns
            runs={detail.runs}
            showPo
            title="Runs"
            description="Invoices from this vendor, including their linked purchase orders."
            emptyTitle="No runs for this vendor"
            emptyDescription="Invoices will appear here after a run is processed for this vendor."
          />
        </div>

        <aside className="min-w-0 space-y-6">
          <VendorIdentity
            vendor={detail.vendor}
            title="Vendor identity"
          />
        </aside>
      </div>
    </div>
  );
}
