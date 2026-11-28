import { ScanText } from "lucide-react";

import { formatConfidence } from "@/lib/run/format";
import type { ReportField } from "@/lib/report/types";
import { cn } from "@/lib/utils";

import { ReportEmpty, ReportSection } from "./report-section";

const SOURCE_LABELS: Record<ReportField["source"], string> = {
  extraction: "Extracted",
  run: "Run record",
  validation: "Normalized",
  missing: "Not recorded",
};

function FieldValue({ field }: { field: ReportField }) {
  if (field.value === null) {
    return <span className="text-muted-foreground">Not found</span>;
  }

  return <span>{field.value}</span>;
}

function ConfidenceValue({ field }: { field: ReportField }) {
  if (field.confidence === null) {
    return <span className="text-muted-foreground">—</span>;
  }

  const confidence = formatConfidence(field.confidence);

  return (
    <span className="whitespace-nowrap">
      {confidence.percent}{" "}
      <span className="text-muted-foreground">
        ({confidence.exact})
      </span>
    </span>
  );
}

function EvidenceValue({ field }: { field: ReportField }) {
  return (
    <span className={cn(field.evidence ? "text-foreground" : "text-muted-foreground")}>
      {field.evidence ?? "Not recorded"}
    </span>
  );
}

export function ExtractedFields({ fields }: { fields: ReportField[] }) {
  return (
    <ReportSection
      id="fields"
      title="Extracted invoice fields"
      description="Values come from the model extraction with per-field confidence and evidence. Fields recovered from the run record are labelled."
      icon={ScanText}
    >
      {fields.length === 0 ? (
        <ReportEmpty>
          No extracted fields were recorded for this run.
        </ReportEmpty>
      ) : (
        <>
          <div
            className="hidden overflow-x-auto rounded-lg border border-border focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none md:block"
            role="region"
            aria-label="Extracted invoice fields table"
            tabIndex={0}
          >
            <table className="w-full min-w-[720px] border-collapse text-left text-small">
              <caption className="sr-only">
                Extracted invoice fields with confidence and evidence
              </caption>
              <thead className="bg-muted/30 text-micro text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Field
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Value
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Confidence
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Evidence
                  </th>
                </tr>
              </thead>
              <tbody>
                {fields.map((field) => (
                  <tr
                    key={field.key}
                    className="border-t border-border align-top"
                  >
                    <th
                      scope="row"
                      className="px-3 py-3 font-normal"
                    >
                      <span className="block font-medium text-foreground">
                        {field.label}
                      </span>
                      <span className="text-micro text-muted-foreground">
                        {SOURCE_LABELS[field.source]}
                      </span>
                    </th>
                    <td className="px-3 py-3 font-mono text-foreground">
                      <FieldValue field={field} />
                    </td>
                    <td className="px-3 py-3 font-mono text-foreground">
                      <ConfidenceValue field={field} />
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">
                      <EvidenceValue field={field} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 md:hidden">
            {fields.map((field) => (
              <div
                key={field.key}
                className="rounded-lg border border-border px-3 py-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-body-medium font-medium text-foreground">
                    {field.label}
                  </p>
                  <span className="text-micro text-muted-foreground">
                    {SOURCE_LABELS[field.source]}
                  </span>
                </div>
                <dl className="mt-2 grid gap-x-3 gap-y-1 text-small">
                  <div className="contents">
                    <dt className="text-muted-foreground">Value</dt>
                    <dd className="font-mono break-words text-foreground">
                      <FieldValue field={field} />
                    </dd>
                  </div>
                  <div className="contents">
                    <dt className="text-muted-foreground">
                      Confidence
                    </dt>
                    <dd className="font-mono text-foreground">
                      <ConfidenceValue field={field} />
                    </dd>
                  </div>
                  <div className="contents">
                    <dt className="text-muted-foreground">
                      Evidence
                    </dt>
                    <dd className="break-words text-muted-foreground">
                      <EvidenceValue field={field} />
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </>
      )}
    </ReportSection>
  );
}
