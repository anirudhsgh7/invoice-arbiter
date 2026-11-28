import type { RunReport } from "./types";

export type AuditExport = {
  version: 1;
  generatedAt: string;
  provenance: RunReport["provenance"];
  run: RunReport["run"] & { rawText: string | null };
  vendor: RunReport["vendor"];
  purchaseOrder: RunReport["purchaseOrder"];
  duplicateOf: RunReport["duplicateOf"];
  decision: RunReport["decision"];
  checks: RunReport["checks"];
  fields: RunReport["fields"];
  lineItems: RunReport["lineItems"];
  lineMatches: RunReport["lineMatches"];
  poPosition: RunReport["poPosition"];
  candidates: RunReport["candidates"];
  events: RunReport["events"];
  extraction: RunReport["extraction"];
  audit: RunReport["audit"] & {
    raw: {
      extractionJson: unknown;
      validationJson: unknown;
      matchJson: unknown;
      reasonsJson: unknown;
      rulesJson: unknown;
    };
  };
};

export function toAuditExport(
  report: RunReport,
  generatedAt: string,
): AuditExport {
  return {
    version: 1,
    generatedAt,
    provenance: report.provenance,
    run: {
      ...report.run,
      rawText: report.raw.rawText,
    },
    vendor: report.vendor,
    purchaseOrder: report.purchaseOrder,
    duplicateOf: report.duplicateOf,
    decision: report.decision,
    checks: report.checks,
    fields: report.fields,
    lineItems: report.lineItems,
    lineMatches: report.lineMatches,
    poPosition: report.poPosition,
    candidates: report.candidates,
    events: report.events,
    extraction: report.extraction,
    audit: {
      ...report.audit,
      raw: {
        extractionJson: report.raw.extractionJson,
        validationJson: report.raw.validationJson,
        matchJson: report.raw.matchJson,
        reasonsJson: report.raw.reasonsJson,
        rulesJson: report.raw.rulesJson,
      },
    },
  };
}
