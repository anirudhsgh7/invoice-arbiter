import type { Metadata } from "next";
import { Building2 } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";

export const metadata: Metadata = {
  title: "Vendors",
};

export default function VendorsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendors"
        description="Vendor identities and approval status used during matching."
      />
      <EmptyState
        icon={Building2}
        title="No vendors loaded"
        description="Approved, pending, and blocked vendors will appear here."
      />
    </div>
  );
}
