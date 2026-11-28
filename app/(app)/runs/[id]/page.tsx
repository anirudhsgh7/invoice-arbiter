import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Plus } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { AuditMeta } from "@/components/report/audit-meta";
import { CheckLedger } from "@/components/report/check-ledger";
import { DecisionBanner } from "@/components/report/decision-banner";
import { DuplicateCard } from "@/components/report/duplicate-card";
import { ExtractedFields } from "@/components/report/extracted-fields";
import { InvoicePoComparison } from "@/components/report/invoice-po-comparison";
import { LineItems } from "@/components/report/line-items";
import { PdfPreview } from "@/components/report/pdf-preview";
import { PipelineTimeline } from "@/components/report/pipeline-timeline";
import { RulesInEffect } from "@/components/report/rules-in-effect";
import { Button } from "@/components/ui/button";
import { humanizeCode } from "@/lib/report/format";
import { isRunId, shortRunId } from "@/lib/report/http";
import { getRunReport } from "@/lib/report/load";

// The report reads dynamic params and the database; allow a blocking render.
export const instant = false;

type RunDetailPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: RunDetailPageProps): Promise<Metadata> {
  const { id } = await params;

  if (!isRunId(id)) {
    return { title: "Run Report" };
  }

  const report = await getRunReport(id);

  if (!report) {
    return { title: "Run not found" };
  }

  const invoice = report.run.invoiceNumber;
  const vendor = report.vendor?.name ?? report.run.vendorNameRaw;

  if (invoice !== null) {
    return {
      title:
        vendor !== null
          ? `Invoice ${invoice} · ${vendor}`
          : `Invoice ${invoice}`,
    };
  }

  return { title: `Run ${shortRunId(id)}` };
}

export default async function RunDetailPage({
  params,
}: RunDetailPageProps) {
  const { id } = await params;

  if (!isRunId(id)) {
    notFound();
  }

  const report = await getRunReport(id);

  if (!report) {
    notFound();
  }

  const run = report.run;
  const title =
    run.invoiceNumber !== null
      ? `Invoice ${run.invoiceNumber}`
      : `Run ${shortRunId(run.id)}`;
  const statusLabel = report.decision
    ? report.decision.label
    : humanizeCode(run.status);
  const vendorName =
    report.vendor?.name ?? run.vendorNameRaw ?? "Vendor not matched";
  const taxMode =
    report.fields.find((field) => field.key === "taxMode")?.value ??
    null;
  const timelineOpen =
    run.status === "processing" || run.status === "failed";

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={`${vendorName} · ${statusLabel} · Run ${shortRunId(run.id)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              variant="outline"
              size="lg"
              className="gap-2 px-4"
            >
              <Link href="/runs/new">
                <Plus className="size-4" aria-hidden="true" />
                New run
              </Link>
            </Button>
            <Button asChild size="lg" className="gap-2 px-4">
              <a
                href={`/api/runs/${run.id}/audit`}
                download
              >
                <Download className="size-4" aria-hidden="true" />
                Download audit JSON
              </a>
            </Button>
          </div>
        }
      />

      <DecisionBanner report={report} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <CheckLedger checks={report.checks} />
          <ExtractedFields fields={report.fields} />
          <LineItems
            lineItems={report.lineItems}
            lineMatches={report.lineMatches}
            purchaseOrder={report.purchaseOrder}
            run={report.run}
            extraction={report.extraction}
            taxMode={taxMode}
          />
          <PipelineTimeline
            run={report.run}
            events={report.events}
            defaultOpen={timelineOpen}
          />
        </div>

        <aside className="min-w-0 space-y-6">
          <InvoicePoComparison
            run={report.run}
            purchaseOrder={report.purchaseOrder}
            poPosition={report.poPosition}
            candidates={report.candidates}
            matchingOptions={report.audit.matchingOptions}
            reasons={report.decision?.reasons ?? []}
          />
          <RulesInEffect report={report} />
          {report.duplicateOf ? (
            <DuplicateCard duplicate={report.duplicateOf} />
          ) : null}
          <AuditMeta report={report} />
        </aside>
      </div>

      <PdfPreview
        runId={run.id}
        fileName={run.fileName}
        fileSizeBytes={run.fileSizeBytes}
      />
    </div>
  );
}
