import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Dashboard",
};

type DashboardPageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

export default function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="A live operations view of invoice decisions, exceptions, and purchase-order exposure across the workspace."
        actions={
          <Button asChild size="lg" className="gap-2 px-4">
            <Link href="/runs/new">
              <Plus className="size-4" aria-hidden="true" />
              New run
            </Link>
          </Button>
        }
      />

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
