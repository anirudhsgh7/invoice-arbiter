import { REASON_DEFINITIONS } from "../decision/codes";
import {
  buildNextAction,
  buildRationale,
} from "../decision/rationale";
import type {
  DecisionReason,
  ReasonCode,
} from "../decision/types";
import { parseMoneyToCents } from "../pipeline/parse";
import { parseStoredRuleSettings } from "../rules/settings";
import type { RuleSnapshot } from "../rules/types";
import {
  decisionLabel,
  decisionTone,
  formatCents,
} from "../run/format";
import { CHECK_LABELS } from "../validation/codes";
import {
  formatPercent,
  formatUtcDate,
  humanizeCode,
} from "./format";
import type {
  ReportCheck,
  ReportCheckDetail,
  ReportCheckStatus,
  ReportDecision,
  ReportDecisionStatus,
  ReportDocumentType,
  ReportDuplicate,
  ReportDuplicateType,
  ReportEvent,
  ReportEventSource,
  ReportExtraction,
  ReportExtractionMethod,
  ReportField,
  ReportFieldSource,
  ReportLevel,
  ReportLineItem,
  ReportLineMatch,
  ReportMatchingOptions,
  ReportNextActionSource,
  ReportPoCandidate,
  ReportPoLine,
  ReportPoLineStatus,
  ReportPoPosition,
  ReportPurchaseOrder,
  ReportPurchaseOrderSource,
  ReportRationaleSource,
  ReportReason,
  ReportRun,
  ReportRunStatus,
  ReportSource,
  RunReport,
} from "./types";

type ReasonDefinition = {
  severity: "info" | "warning" | "error";
  impact: "none" | "review" | "reject";
  message: string;
};

const REASON_MAP = REASON_DEFINITIONS as Record<string, ReasonDefinition>;
const CHECK_MAP = CHECK_LABELS as Record<string, string>;

const LEGACY_CHECK_LABELS: Record<string, string> = {
  required_fields: "Required fields",
  arithmetic: "Arithmetic",
  vendor_status: "Vendor status",
  duplicate: "Duplicate check",
  po_reference: "PO reference",
};

const DETAIL_LABELS: Record<string, string> = {
  differenceCents: "Difference",
  subtotalCents: "Subtotal",
  taxCents: "Tax",
  derived: "Derived from lines",
  failed: "Failed",
  checked: "Checked",
  invalidQuantity: "Invalid quantities",
  unverified: "Unverified",
  missingAmount: "Missing amounts",
  missingLineAmounts: "Missing line amounts",
  invoiceDate: "Invoice date",
  dueDate: "Due date",
  today: "Evaluated on",
  coverage: "Coverage",
  confidenceScore: "Confidence score",
  evidenceCoverage: "Evidence coverage",
  presentSignals: "Present signals",
  totalSignals: "Total signals",
};

const PERCENT_DETAIL_KEYS = new Set([
  "coverage",
  "confidenceScore",
  "evidenceCoverage",
]);

const DATE_DETAIL_KEYS = new Set([
  "invoiceDate",
  "dueDate",
  "today",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function stringValue(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : null;
}

function nonNegativeNumber(value: unknown): number | null {
  const parsed = finiteNumber(value);
  return parsed !== null && parsed >= 0 ? parsed : null;
}

function finiteInteger(value: unknown): number | null {
  const parsed = finiteNumber(value);
  return parsed !== null && Number.isInteger(parsed) ? parsed : null;
}

function clampConfidence(value: unknown): number | null {
  const parsed = finiteNumber(value);

  if (parsed === null) {
    return null;
  }

  return Math.min(1, Math.max(0, Math.round(parsed * 1000) / 1000));
}

function booleanValue(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    )
    .map((item) => item.trim());
}

function recordArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function parseRunStatus(value: string): ReportRunStatus {
  return value === "queued" ||
    value === "processing" ||
    value === "completed" ||
    value === "failed"
    ? value
    : "processing";
}

function parseDecisionStatus(
  value: unknown,
): ReportDecisionStatus | null {
  return value === "auto_approved" ||
    value === "needs_review" ||
    value === "rejected"
    ? value
    : null;
}

function parseDocumentType(
  value: string | null,
): ReportDocumentType | null {
  return value === "invoice" ||
    value === "credit_note" ||
    value === "statement" ||
    value === "other"
    ? value
    : null;
}

function parseExtractionMethod(
  value: unknown,
): ReportExtractionMethod | null {
  return value === "text" || value === "vision" ? value : null;
}

function parseEventLevel(value: string): ReportLevel {
  return value === "info" ||
    value === "success" ||
    value === "warning" ||
    value === "error"
    ? value
    : "info";
}

function parseCheckStatus(value: unknown): ReportCheckStatus {
  return value === "pass" ||
    value === "warning" ||
    value === "fail" ||
    value === "skipped"
    ? value
    : "skipped";
}

function parsePoStatus(value: unknown): ReportPoLineStatus {
  return value === "open" ||
    value === "closed" ||
    value === "canceled"
    ? value
    : "open";
}

function parseConfidence(value: string | null): number | null {
  const trimmed = stringValue(value);

  if (trimmed === null) {
    return null;
  }

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  return Math.min(1, Math.max(0, Math.round(parsed * 1000) / 1000));
}

function parseRun(source: ReportSource["run"]): ReportRun {
  const durationMs = finiteNumber(source.durationMs);
  const rulesVersion = finiteInteger(source.rulesVersion);

  return {
    id: stringValue(source.id) ?? "",
    status: parseRunStatus(source.status),
    source: source.source === "sample" ? "sample" : "upload",
    decision: parseDecisionStatus(source.decision),
    confidence: parseConfidence(source.confidence),
    duplicateOfRunId: stringValue(source.duplicateOfRunId),
    vendorId: stringValue(source.vendorId),
    poId: stringValue(source.poId),
    fileName: stringValue(source.fileName) ?? "invoice.pdf",
    fileMimeType:
      stringValue(source.fileMimeType) ?? "application/pdf",
    fileSizeBytes: nonNegativeNumber(source.fileSizeBytes) ?? 0,
    fileHash: stringValue(source.fileHash) ?? "",
    extractionMethod: parseExtractionMethod(source.extractionMethod),
    documentType: parseDocumentType(source.documentType),
    invoiceNumber: stringValue(source.invoiceNumber),
    normalizedInvoiceNumber: stringValue(
      source.normalizedInvoiceNumber,
    ),
    invoiceDate: stringValue(source.invoiceDate),
    dueDate: stringValue(source.dueDate),
    vendorNameRaw: stringValue(source.vendorNameRaw),
    poNumberRaw: stringValue(source.poNumberRaw),
    currency: stringValue(source.currency),
    subtotalCents: nonNegativeNumber(source.subtotalCents),
    taxCents: nonNegativeNumber(source.taxCents),
    shippingCents: nonNegativeNumber(source.shippingCents),
    totalCents: nonNegativeNumber(source.totalCents),
    nextAction: stringValue(source.nextAction),
    model: stringValue(source.model),
    promptVersion: stringValue(source.promptVersion),
    rulesVersion:
      rulesVersion !== null && rulesVersion >= 1
        ? rulesVersion
        : null,
    durationMs:
      durationMs !== null
        ? Math.max(0, Math.round(durationMs))
        : null,
    failureReason: stringValue(source.failureReason),
    createdAt:
      stringValue(source.createdAt) ?? new Date(0).toISOString(),
    completedAt: stringValue(source.completedAt),
  };
}

function parseReasons(value: unknown): ReportReason[] {
  return recordArray(value).flatMap((record) => {
    const code = stringValue(record.code);

    if (code === null) {
      return [];
    }

    const definition = REASON_MAP[code];
    const severity =
      record.severity === "info" ||
      record.severity === "warning" ||
      record.severity === "error"
        ? record.severity
        : (definition?.severity ?? "warning");
    const impact =
      record.impact === "none" ||
      record.impact === "review" ||
      record.impact === "reject"
        ? record.impact
        : (definition?.impact ?? "review");
    const message =
      stringValue(record.message) ??
      definition?.message ??
      "No reason message was recorded.";

    return [
      {
        code,
        label: humanizeCode(code),
        severity,
        impact,
        message,
        evidence: stringValue(record.evidence),
        source: stringValue(record.source),
        known: definition !== undefined,
      },
    ];
  });
}

function toDecisionReasons(
  reasons: ReportReason[],
): DecisionReason[] {
  return reasons.map((reason) => ({
    code: reason.code as ReasonCode,
    severity: reason.severity,
    impact: reason.impact,
    message: reason.message,
    ...(reason.evidence ? { evidence: reason.evidence } : {}),
    source: "decision",
  }));
}

function recordedRationale(events: ReportEvent[]): string | null {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];

    if (!event || event.type !== "result") {
      continue;
    }

    if (isRecord(event.dataJson)) {
      const rationale = stringValue(event.dataJson.rationale);

      if (rationale !== null) {
        return rationale;
      }
    }
  }

  return null;
}

function buildDecision(
  run: ReportRun,
  reasons: ReportReason[],
  events: ReportEvent[],
): ReportDecision | null {
  if (run.decision === null) {
    return null;
  }

  const recorded = recordedRationale(events);
  const rationaleSource: ReportRationaleSource =
    recorded !== null
      ? "recorded"
      : reasons.length > 0
        ? "derived"
        : "missing";
  const rationale =
    recorded ??
    (reasons.length > 0
      ? buildRationale(run.decision, toDecisionReasons(reasons))
      : null);
  const decisionReasons = toDecisionReasons(reasons);
  const nextAction =
    run.nextAction ??
    buildNextAction(run.decision, decisionReasons);
  const nextActionSource: ReportNextActionSource =
    run.nextAction !== null ? "recorded" : "derived";

  return {
    status: run.decision,
    label: decisionLabel(run.decision),
    tone: decisionTone(run.decision),
    confidence: run.confidence,
    rationale,
    rationaleSource,
    nextAction,
    nextActionSource,
    reasons,
  };
}

function formatDetailValue(
  key: string,
  value: unknown,
  currency: string | null,
): string | null {
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "number" && !Number.isFinite(value)) {
    return null;
  }

  if (
    key.endsWith("Cents") &&
    typeof value === "number"
  ) {
    return formatCents(value, currency);
  }

  if (
    PERCENT_DETAIL_KEYS.has(key) &&
    typeof value === "number"
  ) {
    return formatPercent(value);
  }

  if (
    DATE_DETAIL_KEYS.has(key) &&
    typeof value === "string"
  ) {
    return formatUtcDate(value);
  }

  if (typeof value === "number") {
    return value.toLocaleString("en-US");
  }

  if (typeof value === "string") {
    return value;
  }

  return null;
}

function formatCheckDetails(
  details: Record<string, unknown>,
  currency: string | null,
): ReportCheckDetail[] {
  const rows: ReportCheckDetail[] = [];
  const presentSignals = finiteInteger(details.presentSignals);
  const totalSignals = finiteInteger(details.totalSignals);

  if (presentSignals !== null && totalSignals !== null) {
    rows.push({
      label: "Signals",
      value: `${presentSignals} of ${totalSignals}`,
    });
  }

  for (const [key, raw] of Object.entries(details)) {
    if (
      (key === "presentSignals" || key === "totalSignals") &&
      presentSignals !== null &&
      totalSignals !== null
    ) {
      continue;
    }

    if (raw === null || raw === undefined) {
      continue;
    }

    const value = formatDetailValue(key, raw, currency);

    if (value === null) {
      continue;
    }

    rows.push({
      label: DETAIL_LABELS[key] ?? humanizeCode(key),
      value,
    });
  }

  return rows;
}

function parseChecks(
  validationJson: unknown,
  currency: string | null,
): ReportCheck[] {
  const validation = isRecord(validationJson) ? validationJson : null;
  const checks = recordArray(validation?.checks);

  return checks.flatMap((record) => {
    const code = stringValue(record.code);

    if (code === null) {
      return [];
    }

    const label =
      stringValue(record.label) ??
      CHECK_MAP[code] ??
      LEGACY_CHECK_LABELS[code] ??
      humanizeCode(code);

    return [
      {
        code,
        label,
        status: parseCheckStatus(record.status),
        message:
          stringValue(record.message) ??
          "No check message was recorded.",
        evidence: stringValue(record.evidence),
        details: isRecord(record.details)
          ? formatCheckDetails(record.details, currency)
          : [],
      },
    ];
  });
}

type FieldFallback = {
  value: string | null;
  source: ReportFieldSource;
};

type FieldDefinition = {
  key: string;
  label: string;
  enumValue: boolean;
  fallback: (
    run: ReportRun,
    normalized: Record<string, unknown> | null,
  ) => FieldFallback;
};

function missingField(): FieldFallback {
  return { value: null, source: "missing" };
}

function stringField(value: string | null): FieldFallback {
  const trimmed = stringValue(value);

  return trimmed === null
    ? missingField()
    : { value: trimmed, source: "run" };
}

function dateField(value: string | null): FieldFallback {
  const trimmed = stringValue(value);

  return trimmed === null
    ? missingField()
    : { value: formatUtcDate(trimmed), source: "run" };
}

function centsField(
  value: number | null,
  currency: string | null,
): FieldFallback {
  return value === null
    ? missingField()
    : { value: formatCents(value, currency), source: "run" };
}

function enumField(value: string | null): FieldFallback {
  const trimmed = stringValue(value);

  return trimmed === null
    ? missingField()
    : { value: humanizeCode(trimmed), source: "run" };
}

const FIELD_DEFINITIONS: FieldDefinition[] = [
  {
    key: "documentType",
    label: "Document type",
    enumValue: true,
    fallback: (run) => enumField(run.documentType),
  },
  {
    key: "vendorName",
    label: "Vendor",
    enumValue: false,
    fallback: (run) => stringField(run.vendorNameRaw),
  },
  {
    key: "invoiceNumber",
    label: "Invoice number",
    enumValue: false,
    fallback: (run) => stringField(run.invoiceNumber),
  },
  {
    key: "invoiceDate",
    label: "Invoice date",
    enumValue: false,
    fallback: (run) => dateField(run.invoiceDate),
  },
  {
    key: "dueDate",
    label: "Due date",
    enumValue: false,
    fallback: (run) => dateField(run.dueDate),
  },
  {
    key: "poNumber",
    label: "PO reference",
    enumValue: false,
    fallback: (run) => stringField(run.poNumberRaw),
  },
  {
    key: "currency",
    label: "Currency",
    enumValue: false,
    fallback: (run) => stringField(run.currency),
  },
  {
    key: "taxMode",
    label: "Tax mode",
    enumValue: true,
    fallback: (_run, normalized) => {
      const taxMode = normalized
        ? stringValue(normalized.taxMode)
        : null;

      return taxMode === null
        ? missingField()
        : { value: humanizeCode(taxMode), source: "validation" };
    },
  },
  {
    key: "subtotal",
    label: "Subtotal",
    enumValue: false,
    fallback: (run) => centsField(run.subtotalCents, run.currency),
  },
  {
    key: "tax",
    label: "Tax",
    enumValue: false,
    fallback: (run) => centsField(run.taxCents, run.currency),
  },
  {
    key: "shipping",
    label: "Shipping",
    enumValue: false,
    fallback: (run) => centsField(run.shippingCents, run.currency),
  },
  {
    key: "total",
    label: "Total",
    enumValue: false,
    fallback: (run) => centsField(run.totalCents, run.currency),
  },
];

function buildFields(
  run: ReportRun,
  extractionJson: unknown,
  validationJson: unknown,
): ReportField[] {
  const extraction = isRecord(extractionJson) ? extractionJson : null;
  const extractedFields =
    extraction && isRecord(extraction.fields)
      ? extraction.fields
      : null;
  const validation = isRecord(validationJson) ? validationJson : null;
  const normalized =
    validation && isRecord(validation.normalized)
      ? validation.normalized
      : null;

  return FIELD_DEFINITIONS.map((definition) => {
    const rawField = extractedFields?.[definition.key];
    const record = isRecord(rawField) ? rawField : null;
    const extractedValue = record
      ? stringValue(record.value)
      : null;

    if (extractedValue !== null) {
      return {
        key: definition.key,
        label: definition.label,
        value: definition.enumValue
          ? humanizeCode(extractedValue)
          : extractedValue,
        confidence: record
          ? clampConfidence(record.confidence)
          : null,
        evidence: record ? stringValue(record.evidence) : null,
        source: "extraction",
      };
    }

    const fallback = definition.fallback(run, normalized);

    return {
      key: definition.key,
      label: definition.label,
      value: fallback.value,
      confidence: null,
      evidence: null,
      source: fallback.source,
    };
  });
}

function parseLineItems(extractionJson: unknown): ReportLineItem[] {
  const extraction = isRecord(extractionJson) ? extractionJson : null;
  const items = recordArray(extraction?.lineItems);

  return items.map((record, index) => {
    const unitPriceRaw = stringValue(record.unitPrice);
    const amountRaw = stringValue(record.amount);
    const unitPriceFromCents = nonNegativeNumber(
      record.unitPriceCents,
    );
    const amountFromCents = nonNegativeNumber(record.amountCents);
    const unitPriceCents =
      unitPriceFromCents ??
      (unitPriceRaw !== null
        ? parseMoneyToCents(unitPriceRaw)
        : null);
    const amountCents =
      amountFromCents ??
      (amountRaw !== null ? parseMoneyToCents(amountRaw) : null);

    return {
      index,
      description:
        stringValue(record.description) ?? `Line ${index + 1}`,
      quantity: stringValue(record.quantity),
      unitPriceCents,
      amountCents,
      unitPriceRaw,
      amountRaw,
      confidence: clampConfidence(record.confidence),
      evidence: stringValue(record.evidence),
    };
  });
}

function parseLineMatches(
  matchJson: unknown,
  poLines: ReportPoLine[],
): {
  lineMatches: ReportLineMatch[];
  linePriceTolerancePct: number | null;
} {
  const match = isRecord(matchJson) ? matchJson : null;
  const purchaseOrder =
    match && isRecord(match.purchaseOrder)
      ? match.purchaseOrder
      : null;
  const rawMatches = recordArray(purchaseOrder?.lineMatches);
  const options =
    match && isRecord(match.options) ? match.options : null;
  const tolerancePct = options
    ? nonNegativeNumber(options.linePriceTolerancePct)
    : null;
  const poLineMap = new Map(poLines.map((line) => [line.id, line]));

  const lineMatches = rawMatches.flatMap((record) => {
    const invoiceLineIndex = finiteInteger(
      record.invoiceLineIndex,
    );

    if (invoiceLineIndex === null || invoiceLineIndex < 0) {
      return [];
    }

    const method: ReportLineMatch["method"] =
      record.method === "single" ||
      record.method === "bundled" ||
      record.method === "none"
        ? record.method
        : "none";
    const poLineIds = stringArray(record.poLineIds);
    const matchedPoLines = poLineIds
      .map((id) => poLineMap.get(id))
      .filter((line): line is ReportPoLine => line !== undefined);
    const rawNumbers = Array.isArray(record.poLineNumbers)
      ? record.poLineNumbers
          .map((value) => finiteInteger(value))
          .filter((value): value is number => value !== null)
      : [];
    const poLineNumbers =
      rawNumbers.length > 0
        ? rawNumbers
        : matchedPoLines.map((line) => line.lineNumber);

    return [
      {
        invoiceLineIndex,
        method,
        poLineNumbers,
        poLines: matchedPoLines,
        score: clampConfidence(record.score),
        priceVariancePct: nonNegativeNumber(
          record.priceVariancePct,
        ),
        quantityDeltaMilli: finiteNumber(
          record.quantityDeltaMilli,
        ),
        amountDeltaCents: finiteNumber(record.amountDeltaCents),
        tolerancePct,
      },
    ];
  });

  return { lineMatches, linePriceTolerancePct: tolerancePct };
}

function parsePurchaseOrder(
  source: ReportPurchaseOrderSource | null,
  lineItems: ReportPoLine[],
): ReportPurchaseOrder | null {
  if (source === null) {
    return null;
  }

  return {
    id: stringValue(source.id) ?? "",
    poNumber: stringValue(source.poNumber) ?? "PO",
    vendorId: stringValue(source.vendorId) ?? "",
    description: stringValue(source.description),
    totalCents: nonNegativeNumber(source.totalCents) ?? 0,
    currency: stringValue(source.currency) ?? "USD",
    issuedAt: stringValue(source.issuedAt) ?? "",
    status: parsePoStatus(source.status),
    lineItems: [...lineItems].sort(
      (left, right) => left.lineNumber - right.lineNumber,
    ),
  };
}

function buildPoPosition(
  matchJson: unknown,
  po: ReportPurchaseOrder | null,
  currentBilledCents: number | null,
): ReportPoPosition | null {
  if (po === null) {
    return null;
  }

  const currentBilled = nonNegativeNumber(currentBilledCents);
  const currentRemaining =
    currentBilled !== null
      ? po.totalCents - currentBilled
      : null;
  const match = isRecord(matchJson) ? matchJson : null;
  const purchaseOrder =
    match && isRecord(match.purchaseOrder)
      ? match.purchaseOrder
      : null;
  const storedBilled = purchaseOrder
    ? nonNegativeNumber(purchaseOrder.billedCents)
    : null;
  const storedRemaining = purchaseOrder
    ? finiteNumber(purchaseOrder.remainingCents)
    : null;
  const storedTolerance = purchaseOrder
    ? nonNegativeNumber(purchaseOrder.toleranceCents)
    : null;
  const storedOverRemaining = purchaseOrder
    ? nonNegativeNumber(purchaseOrder.overRemainingCents)
    : null;
  const storedOverTolerance = purchaseOrder
    ? nonNegativeNumber(purchaseOrder.overToleranceCents)
    : null;
  const storedWithinTolerance = purchaseOrder
    ? booleanValue(purchaseOrder.withinTolerance)
    : null;
  const hasDecisionPosition =
    purchaseOrder !== null &&
    (storedBilled !== null ||
      storedRemaining !== null ||
      storedTolerance !== null);
  const source = hasDecisionPosition
    ? "decision"
    : currentBilled !== null
      ? "current"
      : "none";

  return {
    source,
    poTotalCents: po.totalCents,
    billedCents:
      source === "decision" ? storedBilled : currentBilled,
    remainingCents:
      source === "decision" ? storedRemaining : currentRemaining,
    toleranceCents:
      source === "decision" ? storedTolerance : null,
    overRemainingCents:
      source === "decision" ? storedOverRemaining : null,
    overToleranceCents:
      source === "decision" ? storedOverTolerance : null,
    withinTolerance:
      source === "decision" ? storedWithinTolerance : null,
    currentBilledCents: currentBilled,
    currentRemainingCents: currentRemaining,
    currency: po.currency,
  };
}

function parseCandidates(matchJson: unknown): ReportPoCandidate[] {
  const match = isRecord(matchJson) ? matchJson : null;
  const purchaseOrder =
    match && isRecord(match.purchaseOrder)
      ? match.purchaseOrder
      : null;

  return recordArray(purchaseOrder?.candidates).flatMap(
    (record) => {
      const poId = stringValue(record.poId);

      if (poId === null) {
        return [];
      }

      return [
        {
          poId,
          poNumber: stringValue(record.poNumber) ?? "Unknown PO",
          vendorName:
            stringValue(record.vendorName) ?? "Unknown vendor",
          status: parsePoStatus(record.status),
          currency: stringValue(record.currency) ?? "USD",
          score: clampConfidence(record.score) ?? 0,
          amountScore: clampConfidence(record.amountScore),
          dateScore: clampConfidence(record.dateScore),
          lineScore: clampConfidence(record.lineScore),
          billedCents: nonNegativeNumber(record.billedCents),
          remainingCents: finiteNumber(record.remainingCents),
          toleranceCents: nonNegativeNumber(record.toleranceCents),
          overRemainingCents: nonNegativeNumber(
            record.overRemainingCents,
          ),
          overToleranceCents: nonNegativeNumber(
            record.overToleranceCents,
          ),
          withinTolerance: booleanValue(record.withinTolerance),
        },
      ];
    },
  );
}

function buildDuplicate(
  run: ReportRun,
  reasons: ReportReason[],
  original: ReportSource["duplicateOriginal"],
): ReportDuplicate | null {
  const reason = reasons.find(
    (item) =>
      item.code === "DUPLICATE_FILE" ||
      item.code === "DUPLICATE_INVOICE_NUMBER",
  );

  if (run.duplicateOfRunId === null && reason === undefined) {
    return null;
  }

  const type: ReportDuplicateType | null =
    reason?.code === "DUPLICATE_FILE"
      ? "file_hash"
      : reason?.code === "DUPLICATE_INVOICE_NUMBER"
        ? "invoice_number"
        : null;

  if (original !== null) {
    return {
      runId: run.duplicateOfRunId,
      invoiceNumber: stringValue(original.invoiceNumber),
      fileName: stringValue(original.fileName),
      decision: parseDecisionStatus(original.decision),
      createdAt: stringValue(original.createdAt),
      available: true,
      type,
    };
  }

  return {
    runId: run.duplicateOfRunId,
    invoiceNumber: null,
    fileName: null,
    decision: null,
    createdAt: null,
    available: false,
    type,
  };
}

function normalizeEvents(
  events: ReportEventSource[],
): ReportEvent[] {
  return events
    .map((event, index) => {
      const duration = finiteNumber(event.durationMs);

      return {
        seq: finiteInteger(event.seq) ?? index + 1,
        type: stringValue(event.type) ?? "log",
        stage: stringValue(event.stage),
        level: parseEventLevel(event.level),
        message:
          stringValue(event.message) ?? "(no message recorded)",
        durationMs:
          duration !== null
            ? Math.max(0, Math.round(duration))
            : null,
        at: stringValue(event.at) ?? new Date(0).toISOString(),
        dataJson: event.dataJson,
      };
    })
    .sort((left, right) => left.seq - right.seq);
}

function buildExtraction(
  run: ReportRun,
  extractionJson: unknown,
): ReportExtraction | null {
  const record = isRecord(extractionJson) ? extractionJson : null;
  const method =
    run.extractionMethod ??
    parseExtractionMethod(record?.inputMode);

  if (record === null && method === null) {
    return null;
  }

  const classification =
    record && isRecord(record.classification)
      ? record.classification
      : null;
  const usageRecord =
    record && isRecord(record.usage) ? record.usage : null;
  const configRecord =
    record && isRecord(record.config) ? record.config : null;
  const attempts = record && Array.isArray(record.attempts)
    ? record.attempts.length
    : null;

  return {
    method,
    pageCount: finiteInteger(classification?.pageCount),
    visibleTextLength: finiteInteger(
      classification?.visibleTextLength,
    ),
    imageCoverage: nonNegativeNumber(classification?.imageCoverage),
    warnings: stringArray(record?.warnings),
    notes: stringArray(record?.notes),
    model: stringValue(record?.model) ?? run.model,
    promptVersion:
      stringValue(record?.promptVersion) ?? run.promptVersion,
    usage: usageRecord
      ? {
          inputTokens: nonNegativeNumber(usageRecord.inputTokens),
          outputTokens: nonNegativeNumber(
            usageRecord.outputTokens,
          ),
          totalTokens: nonNegativeNumber(usageRecord.totalTokens),
        }
      : null,
    attempts,
    config: configRecord
      ? {
          temperature: finiteNumber(configRecord.temperature),
          maxOutputTokens: nonNegativeNumber(
            configRecord.maxOutputTokens,
          ),
          thinkingLevel: stringValue(configRecord.thinkingLevel),
          structuredOutputs: booleanValue(
            configRecord.structuredOutputs,
          ),
        }
      : null,
    overallConfidence: clampConfidence(
      record?.overallConfidence,
    ),
  };
}

function parseMatchingOptions(
  matchJson: unknown,
): ReportMatchingOptions | null {
  const match = isRecord(matchJson) ? matchJson : null;
  const options = match && isRecord(match.options) ? match.options : null;

  if (options === null) {
    return null;
  }

  return {
    vendorMatchMinScore: finiteNumber(options.vendorMatchMinScore),
    vendorAmbiguityMargin: finiteNumber(
      options.vendorAmbiguityMargin,
    ),
    poInferenceMinScore: finiteNumber(
      options.poInferenceMinScore,
    ),
    poInferenceMinMargin: finiteNumber(
      options.poInferenceMinMargin,
    ),
    poAmountTolerancePct: finiteNumber(
      options.poAmountTolerancePct,
    ),
    poAmountToleranceMinCents: finiteNumber(
      options.poAmountToleranceMinCents,
    ),
    lineMatchMinScore: finiteNumber(options.lineMatchMinScore),
    linePriceTolerancePct: finiteNumber(
      options.linePriceTolerancePct,
    ),
  };
}

function parseRulesSnapshot(
  value: unknown,
): RuleSnapshot | null {
  if (!isRecord(value)) {
    return null;
  }

  const version = finiteInteger(value.version);
  const source =
    value.source === "settings" || value.source === "defaults"
      ? value.source
      : null;
  const settings = parseStoredRuleSettings(value.settings);

  if (
    version === null ||
    version < 1 ||
    source === null ||
    settings === null
  ) {
    return null;
  }

  let savedAt: string | null = null;

  if (typeof value.savedAt === "string") {
    const parsed = Date.parse(value.savedAt);

    if (Number.isFinite(parsed)) {
      savedAt = value.savedAt;
    }
  }

  return { version, source, savedAt, settings };
}

function deriveProvenance(run: ReportRun): "live" | "seeded" {
  return run.model === "seed-fixture" ||
    run.promptVersion === "seed-v1"
    ? "seeded"
    : "live";
}

export function buildRunReport(source: ReportSource): RunReport {
  const run = parseRun(source.run);
  const events = normalizeEvents(source.events);
  const reasons = parseReasons(source.run.reasonsJson);
  const decision = buildDecision(run, reasons, events);
  const purchaseOrder = parsePurchaseOrder(
    source.purchaseOrder,
    source.poLines,
  );
  const { lineMatches } = parseLineMatches(
    source.run.matchJson,
    source.poLines,
  );
  const poPosition = buildPoPosition(
    source.run.matchJson,
    purchaseOrder,
    source.currentBilledCents,
  );
  const candidates = parseCandidates(source.run.matchJson);
  const duplicateOf = buildDuplicate(
    run,
    reasons,
    source.duplicateOriginal,
  );
  const checks = parseChecks(
    source.run.validationJson,
    run.currency,
  );
  const fields = buildFields(
    run,
    source.run.extractionJson,
    source.run.validationJson,
  );
  const lineItems = parseLineItems(source.run.extractionJson);
  const extraction = buildExtraction(run, source.run.extractionJson);
  const provenance = deriveProvenance(run);
  const matchingOptions = parseMatchingOptions(source.run.matchJson);
  const rulesSnapshot = parseRulesSnapshot(source.run.rulesJson);

  return {
    version: 1,
    provenance,
    run,
    decision,
    vendor: source.vendor,
    purchaseOrder,
    duplicateOf,
    checks,
    fields,
    lineItems,
    lineMatches,
    poPosition,
    candidates,
    events,
    extraction,
    audit: {
      model: run.model,
      promptVersion: run.promptVersion,
      rulesVersion: run.rulesVersion,
      rulesSnapshot,
      extractionMethod: run.extractionMethod,
      documentType: run.documentType,
      source: run.source,
      durationMs: run.durationMs,
      createdAt: run.createdAt,
      completedAt: run.completedAt,
      fileHash: run.fileHash,
      fileName: run.fileName,
      fileSizeBytes: run.fileSizeBytes,
      provenance,
      rationaleSource: decision?.rationaleSource ?? "missing",
      nextActionSource: decision?.nextActionSource ?? "missing",
      matchingOptions,
    },
    raw: {
      extractionJson: source.run.extractionJson,
      validationJson: source.run.validationJson,
      matchJson: source.run.matchJson,
      reasonsJson: source.run.reasonsJson,
      rulesJson: source.run.rulesJson,
      rawText: source.rawText,
    },
  };
}
