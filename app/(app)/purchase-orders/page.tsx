import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageHeader } from "@/components/common/page-header";
import { PoList, PoSummary } from "@/components/procurement/po-list";
import { ProcurementFilterPanel } from "@/components/procurement/procurement-filter-panel";
import { ProcurementListSkeleton } from "@/components/procurement/procurement-skeleton";
import {
  PURCHASE_ORDER_STATUS_OPTIONS,
  parsePurchaseOrderFilters,
} from "@/lib/procurement/filters";
import { loadPurchaseOrderList } from "@/lib/procurement/repository";
import { filterPurchaseOrderRows } from "@/lib/procurement/search";
import { getActiveRules } from "@/lib/rules/load";
import { toPurchaseOrderToleranceOptions } from "@/lib/rules/options";

export const metadata: Metadata = {
  title: "Purchase Orders",
};

type PurchaseOrdersPageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

async function PurchaseOrderListContent({
  searchParams,
}: PurchaseOrdersPageProps) {
  await connection();
  const filters = parsePurchaseOrderFilters(await searchParams);
  const rules = await getActiveRules();
  const data = await loadPurchaseOrderList(
    toPurchaseOrderToleranceOptions(rules.settings),
  );

  if (data.rows.length === 0) {
    return (
      <div className="space-y-6">
        <PoSummary summary={data.summary} />
        <PoList rows={[]} totalCount={0} />
      </div>
    );
  }

  const rows = filterPurchaseOrderRows(data.rows, filters);

  return (
    <div className="space-y-6">
      <PoSummary summary={data.summary} />
      <ProcurementFilterPanel
        initialQuery={filters.query}
        initialStatus={filters.status}
        statusOptions={PURCHASE_ORDER_STATUS_OPTIONS}
        entityLabel="purchase orders"
        searchPlaceholder="Search PO, vendor, description, or date"
        basePath="/purchase-orders"
        resultCount={rows.length}
        totalCount={data.rows.length}
      >
        <PoList rows={rows} totalCount={data.rows.length} />
      </ProcurementFilterPanel>
    </div>
  );
}

export default function PurchaseOrdersPage({
  searchParams,
}: PurchaseOrdersPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader title="Purchase Orders" />
      <Suspense
        fallback={
          <ProcurementListSkeleton label="Loading purchase orders…" />
        }
      >
        <PurchaseOrderListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
