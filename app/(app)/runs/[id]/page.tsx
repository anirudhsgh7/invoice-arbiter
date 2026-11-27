import type { Metadata } from "next";
import Link from "next/link";
import { FileSearch } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Run Report",
};

// This stub awaits dynamic params; allow a blocking render in Next 16.
export const instant = false;

type RunDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function RunDetailPage({ params }: RunDetailPageProps) {
  const { id } = await params;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Run Report"
        description="The full decision report for this invoice will appear here."
      />

      <div className="flex flex-col gap-1 rounded-[10px] border border-border bg-card px-5 py-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <span className="text-small font-medium text-muted-foreground">
          Run ID
        </span>
        <code className="font-mono text-mono break-all text-foreground">
          {id}
        </code>
      </div>

      <EmptyState
        icon={FileSearch}
        title="No run to display"
        description="This route will render the audit trail once processing is connected."
        action={
          <Button asChild variant="outline" size="lg" className="px-4">
            <Link href="/">Back to dashboard</Link>
          </Button>
        }
      />
    </div>
  );
}
