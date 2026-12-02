import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageHeader } from "@/components/common/page-header";
import { ProcurementFilterPanel } from "@/components/procurement/procurement-filter-panel";
import { ProcurementListSkeleton } from "@/components/procurement/procurement-skeleton";
import {
  VendorDirectory,
  VendorSummaryStrip,
} from "@/components/procurement/vendor-directory";
import {
  VENDOR_STATUS_OPTIONS,
  parseVendorFilters,
} from "@/lib/procurement/filters";
import { loadVendorList } from "@/lib/procurement/repository";
import { filterVendorRows } from "@/lib/procurement/search";

export const metadata: Metadata = {
  title: "Vendors",
};

type VendorsPageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

async function VendorListContent({ searchParams }: VendorsPageProps) {
  await connection();
  const filters = parseVendorFilters(await searchParams);
  const data = await loadVendorList();

  if (data.rows.length === 0) {
    return (
      <div className="space-y-6">
        <VendorSummaryStrip summary={data.summary} />
        <VendorDirectory rows={[]} totalCount={0} />
      </div>
    );
  }

  const rows = filterVendorRows(data.rows, filters);

  return (
    <div className="space-y-6">
      <VendorSummaryStrip summary={data.summary} />
      <ProcurementFilterPanel
        initialQuery={filters.query}
        initialStatus={filters.status}
        statusOptions={VENDOR_STATUS_OPTIONS}
        entityLabel="vendors"
        searchPlaceholder="Search vendor, alias, country, or tax ID"
        basePath="/vendors"
        resultCount={rows.length}
        totalCount={data.rows.length}
      >
        <VendorDirectory
          rows={rows}
          totalCount={data.rows.length}
        />
      </ProcurementFilterPanel>
    </div>
  );
}

export default function VendorsPage({
  searchParams,
}: VendorsPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader title="Vendors" />
      <Suspense
        fallback={<ProcurementListSkeleton label="Loading vendors…" />}
      >
        <VendorListContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
