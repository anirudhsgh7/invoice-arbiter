import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageHeader } from "@/components/common/page-header";
import { PoList } from "@/components/procurement/po-list";
import { ProcurementListSkeleton } from "@/components/procurement/procurement-skeleton";
import { loadPurchaseOrderList } from "@/lib/procurement/repository";
import { getActiveRules } from "@/lib/rules/load";
import { toPurchaseOrderToleranceOptions } from "@/lib/rules/options";

export const metadata: Metadata = {
  title: "Purchase Orders",
};

async function PurchaseOrderListContent() {
  await connection();
  const rules = await getActiveRules();
  const data = await loadPurchaseOrderList(
    toPurchaseOrderToleranceOptions(rules.settings),
  );

  return <PoList rows={data.rows} summary={data.summary} />;
}

export default function PurchaseOrdersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Orders"
        description="Approved spend, remaining balances, and invoice utilization."
      />
      <Suspense
        fallback={
          <ProcurementListSkeleton label="Loading purchase orders…" />
        }
      >
        <PurchaseOrderListContent />
      </Suspense>
    </div>
  );
}
