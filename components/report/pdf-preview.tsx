import {
  Download,
  ExternalLink,
  FileText,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/run/format";

import { ReportSection } from "./report-section";

export function PdfPreview({
  runId,
  fileName,
  fileSizeBytes,
}: {
  runId: string;
  fileName: string;
  fileSizeBytes: number;
}) {
  const fileUrl = `/api/runs/${runId}/file`;

  return (
    <ReportSection
      id="document"
      title="Invoice document"
      description={`${fileName} · ${formatFileSize(fileSizeBytes)}`}
      icon={FileText}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open PDF
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </Button>
          <Button asChild size="sm" variant="outline">
            <a href={`${fileUrl}?download=1`} download>
              Download PDF
              <Download className="size-3.5" aria-hidden="true" />
            </a>
          </Button>
        </div>
      }
    >
      <iframe
        title={`Invoice PDF preview: ${fileName}`}
        src={fileUrl}
        loading="lazy"
        className="hidden h-[560px] w-full rounded-lg border border-border bg-muted md:block"
      />

      <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-strong bg-muted/30 px-4 py-8 text-center md:hidden">
        <span className="flex size-10 items-center justify-center rounded-full bg-card text-muted-foreground shadow-card">
          <FileText className="size-4" aria-hidden="true" />
        </span>
        <p className="text-body-medium font-medium text-foreground">
          PDF preview is available on a larger screen.
        </p>
        <p className="text-small text-muted-foreground">
          Use Open PDF or Download PDF above to view the original document.
        </p>
      </div>

      <p className="mt-3 text-micro text-muted-foreground">
        The preview is the original uploaded PDF, not a generated report. The
        structured decision and audit evidence are in the audit JSON.
      </p>
    </ReportSection>
  );
}
