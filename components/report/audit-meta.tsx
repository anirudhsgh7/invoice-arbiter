import { Download, FileJson } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatRuleSource } from "@/lib/rules/format";
import { formatDuration, formatFileSize } from "@/lib/run/format";
import {
  formatUtcDateTime,
  humanizeCode,
} from "@/lib/report/format";
import type { RunReport } from "@/lib/report/types";

import { ReportSection } from "./report-section";

function MetaRow({
  label,
  children,
  mono = false,
}: {
  label: string;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="border-b border-border py-2 last:border-b-0">
      <dt className="text-micro text-muted-foreground">{label}</dt>
      <dd
        className={
          mono
            ? "mt-0.5 font-mono text-micro break-all text-foreground"
            : "mt-0.5 text-small break-words text-foreground"
        }
      >
        {children}
      </dd>
    </div>
  );
}

function rationaleSourceLabel(
  source: RunReport["audit"]["rationaleSource"],
): string {
  switch (source) {
    case "recorded":
      return "Recorded in the result";
    case "derived":
      return "Derived from recorded reasons";
    default:
      return "Not recorded";
  }
}

function nextActionSourceLabel(
  source: RunReport["audit"]["nextActionSource"],
): string {
  switch (source) {
    case "recorded":
      return "Recorded on the run";
    case "derived":
      return "Derived from the decision";
    default:
      return "Not recorded";
  }
}

export function AuditMeta({ report }: { report: RunReport }) {
  const run = report.run;

  return (
    <ReportSection
      id="audit"
      title="Run audit"
      description="Model, rules, file, and export metadata."
      icon={FileJson}
    >
      <dl>
        <MetaRow label="Run ID" mono>
          {run.id}
        </MetaRow>
        <MetaRow label="Status">{humanizeCode(run.status)}</MetaRow>
        <MetaRow label="Source">
          {run.source === "sample" ? "Sample inbox" : "PDF upload"}
        </MetaRow>
        <MetaRow label="Provenance">
          {report.provenance === "live"
            ? "Live pipeline run"
            : "Seeded demo history"}
        </MetaRow>
        <MetaRow label="Created">
          {formatUtcDateTime(run.createdAt)}
        </MetaRow>
        <MetaRow label="Completed">
          {formatUtcDateTime(run.completedAt)}
        </MetaRow>
        <MetaRow label="Duration">
          {formatDuration(run.durationMs)}
        </MetaRow>
        <MetaRow label="Model">{run.model ?? "—"}</MetaRow>
        <MetaRow label="Prompt">{run.promptVersion ?? "—"}</MetaRow>
        <MetaRow label="Rules">
          {run.rulesVersion !== null ? `v${run.rulesVersion}` : "—"}
        </MetaRow>
        {report.audit.rulesSnapshot ? (
          <MetaRow label="Rules source">
            {formatRuleSource(report.audit.rulesSnapshot.source)}
          </MetaRow>
        ) : null}
        <MetaRow label="Extraction method">
          {run.extractionMethod
            ? humanizeCode(run.extractionMethod)
            : "—"}
        </MetaRow>
        <MetaRow label="Document type">
          {run.documentType
            ? humanizeCode(run.documentType)
            : "—"}
        </MetaRow>
        <MetaRow label="File">{run.fileName}</MetaRow>
        <MetaRow label="Size">
          {formatFileSize(run.fileSizeBytes)}
        </MetaRow>
        <MetaRow label="SHA-256" mono>
          {run.fileHash || "—"}
        </MetaRow>
        <MetaRow label="Rationale">
          {rationaleSourceLabel(report.audit.rationaleSource)}
        </MetaRow>
        <MetaRow label="Next action">
          {nextActionSourceLabel(report.audit.nextActionSource)}
        </MetaRow>
      </dl>

      {report.provenance === "seeded" ? (
        <p className="mt-3 rounded-lg border border-border bg-muted/20 px-3 py-2 text-micro text-muted-foreground">
          Seed fixture metadata: model <span className="font-mono">seed-fixture</span>,
          prompt <span className="font-mono">seed-v1</span>. This run is
          historical demo data, not a live model call.
        </p>
      ) : null}

      <Button asChild className="mt-4 w-full gap-2">
        <a href={`/api/runs/${run.id}/audit`} download>
          Download audit JSON
          <Download className="size-4" aria-hidden="true" />
        </a>
      </Button>
    </ReportSection>
  );
}
