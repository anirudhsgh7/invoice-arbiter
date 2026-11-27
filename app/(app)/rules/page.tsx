import type { Metadata } from "next";
import { SlidersHorizontal } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";

export const metadata: Metadata = {
  title: "Rules",
};

export default function RulesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Rules"
        description="Tolerances and decision policy used by the invoice engine."
      />
      <EmptyState
        icon={SlidersHorizontal}
        title="Rules are not connected yet"
        description="Amount tolerances, inference thresholds, and the decision matrix will be configurable here."
      />
    </div>
  );
}
