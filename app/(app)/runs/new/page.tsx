import type { Metadata } from "next";
import { FileUp } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";

export const metadata: Metadata = {
  title: "New Run",
};

export default function NewRunPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="New Run"
        description="Upload a vendor invoice and follow every stage of the decision pipeline."
      />
      <EmptyState
        icon={FileUp}
        title="Invoice intake is not connected yet"
        description="PDF upload, sample invoices, and the live decision pipeline will appear here."
      />
    </div>
  );
}
