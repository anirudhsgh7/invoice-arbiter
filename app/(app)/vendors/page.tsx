import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageHeader } from "@/components/common/page-header";
import { ProcurementListSkeleton } from "@/components/procurement/procurement-skeleton";
import { VendorDirectory } from "@/components/procurement/vendor-directory";
import { loadVendorList } from "@/lib/procurement/repository";

export const metadata: Metadata = {
  title: "Vendors",
};

async function VendorListContent() {
  await connection();
  const data = await loadVendorList();

  return (
    <VendorDirectory rows={data.rows} summary={data.summary} />
  );
}

export default function VendorsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendors"
        description="Vendor identities and approval status used during matching."
      />
      <Suspense
        fallback={<ProcurementListSkeleton label="Loading vendors…" />}
      >
        <VendorListContent />
      </Suspense>
    </div>
  );
}
