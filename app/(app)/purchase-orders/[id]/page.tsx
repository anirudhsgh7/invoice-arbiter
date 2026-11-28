import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
} from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { LinkedRuns } from "@/components/procurement/linked-runs";
import { PoLedger } from "@/components/procurement/po-ledger";
import { PoLineItems } from "@/components/procurement/po-line-items";
import { VendorIdentity } from "@/components/procurement/vendor-identity";
import { Button } from "@/components/ui/button";
import { isUuid } from "@/lib/ids";
import {
  purchaseOrderStatusBadge,
  vendorHref,
} from "@/lib/procurement/format";
import { getPurchaseOrderDetail } from "@/lib/procurement/load";
import { formatUtcDate } from "@/lib/report/format";
import { getActiveRules } from "@/lib/rules/load";
import { toPurchaseOrderToleranceOptions } from "@/lib/rules/options";

// The page reads dynamic params and the database; allow a blocking render.
export const instant = false;

type PurchaseOrderPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: PurchaseOrderPageProps): Promise<Metadata> {
  const { id } = await params;

  if (!isUuid(id)) {
    return { title: "Purchase order" };
  }

  const detail = await getPurchaseOrderDetail(id);

  if (!detail) {
    return { title: "Purchase order not found" };
  }

  return {
    title: `Purchase order ${detail.po.poNumber} · ${detail.vendor.name}`,
  };
}

export default async function PurchaseOrderPage({
  params,
}: PurchaseOrderPageProps) {
  const { id } = await params;

  if (!isUuid(id)) {
    notFound();
  }

  const rules = await getActiveRules();
  const detail = await getPurchaseOrderDetail(
    id,
    toPurchaseOrderToleranceOptions(rules.settings),
  );

  if (!detail) {
    notFound();
  }

  const status = purchaseOrderStatusBadge(detail.po.status);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Purchase order ${detail.po.poNumber}`}
        description={`${detail.vendor.name} · ${status.label} · Issued ${formatUtcDate(detail.po.issuedAt)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              size="lg"
              variant="outline"
              className="gap-2 px-4"
            >
              <Link href={vendorHref(detail.vendor.id)}>
                <Building2
                  className="size-4"
                  aria-hidden="true"
                />
                View vendor
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="gap-2 px-4"
            >
              <Link href="/purchase-orders">
                <ArrowLeft
                  className="size-4"
                  aria-hidden="true"
                />
                All purchase orders
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="min-w-0 space-y-6">
          <PoLedger po={detail.po} />
          <PoLineItems
            lineItems={detail.lineItems}
            totalCents={detail.po.totalCents}
            currency={detail.po.currency}
          />
          <LinkedRuns
            runs={detail.runs}
            showPo={false}
            poCurrency={detail.po.currency}
            description="Invoices matched to this purchase order."
            emptyTitle="No runs linked to this purchase order yet"
            emptyDescription="Invoices will appear here after a run matches this PO."
          />
        </div>

        <aside className="min-w-0 space-y-6">
          <VendorIdentity
            vendor={detail.vendor}
            showLink
            title="Vendor"
          />
        </aside>
      </div>
    </div>
  );
}
