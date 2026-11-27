import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CircleAlert,
  CircleCheck,
  FileText,
  Inbox,
} from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { KpiPlaceholder } from "@/components/common/kpi-placeholder";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Dashboard",
};

const kpis = [
  { label: "Invoices processed", icon: FileText },
  { label: "Auto-approved", icon: CircleCheck },
  { label: "Value processed", icon: Banknote },
  { label: "Needs review", icon: CircleAlert },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Monitor invoice decisions, exceptions, and purchase order utilization."
      />

      <section
        aria-label="Key metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {kpis.map((kpi) => (
          <KpiPlaceholder key={kpi.label} {...kpi} />
        ))}
      </section>

      <EmptyState
        icon={Inbox}
        title="No invoices processed yet"
        description="Your dashboard will show decisions, exceptions, and PO utilization after the first run."
        action={
          <Button asChild size="lg" className="gap-2 px-4">
            <Link href="/runs/new">
              Start a new run
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />
    </div>
  );
}
