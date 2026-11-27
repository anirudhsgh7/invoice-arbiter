import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";

export const metadata: Metadata = {
  title: "Purchase Orders",
};

export default function PurchaseOrdersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Orders"
        description="Approved spend, remaining balances, and invoice utilization."
      />
      <EmptyState
        icon={ClipboardList}
        title="No purchase orders loaded"
        description="The reference PO dataset will appear here once the database is connected."
      />
    </div>
  );
}
