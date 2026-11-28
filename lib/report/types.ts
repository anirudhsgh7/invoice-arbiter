import type { RuleSnapshot } from "../rules/types";

export type ReportProvenance = "live" | "seeded";

export type ReportRunStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export type ReportDecisionStatus =
  | "auto_approved"
  | "needs_review"
  | "rejected";

export type ReportTone = "approved" | "review" | "rejected";

export type ReportLevel = "info" | "success" | "warning" | "error";

export type ReportDocumentType =
  | "invoice"
  | "credit_note"
  | "statement"
  | "other";

export type ReportExtractionMethod = "text" | "vision";

export type ReportRun = {
  id: string;
  status: ReportRunStatus;
  source: "upload" | "sample";
  decision: ReportDecisionStatus | null;
  confidence: number | null;
  duplicateOfRunId: string | null;
  vendorId: string | null;
  poId: string | null;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
  fileHash: string;
  extractionMethod: ReportExtractionMethod | null;
  documentType: ReportDocumentType | null;
  invoiceNumber: string | null;
  normalizedInvoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  vendorNameRaw: string | null;
  poNumberRaw: string | null;
  currency: string | null;
  subtotalCents: number | null;
  taxCents: number | null;
  shippingCents: number | null;
  totalCents: number | null;
  nextAction: string | null;
  model: string | null;
  promptVersion: string | null;
  rulesVersion: number | null;
  durationMs: number | null;
  failureReason: string | null;
  createdAt: string;
  completedAt: string | null;
};

export type ReportReason = {
  code: string;
  label: string;
  severity: "info" | "warning" | "error";
  impact: "none" | "review" | "reject";
  message: string;
  evidence: string | null;
  source: string | null;
  known: boolean;
};

export type ReportRationaleSource = "recorded" | "derived" | "missing";

export type ReportNextActionSource = "recorded" | "derived" | "missing";

export type ReportDecision = {
  status: ReportDecisionStatus;
  label: string;
  tone: ReportTone;
  confidence: number | null;
  rationale: string | null;
  rationaleSource: ReportRationaleSource;
  nextAction: string | null;
  nextActionSource: ReportNextActionSource;
  reasons: ReportReason[];
};

export type ReportVendor = {
  id: string;
  name: string;
  normalizedName: string;
  aliases: string[];
  status: "approved" | "pending" | "blocked";
  taxId: string | null;
  country: string | null;
};

export type ReportPoLineStatus = "open" | "closed" | "canceled";

export type ReportPoLine = {
  id: string;
  lineNumber: number;
  description: string;
  quantity: string;
  unitPriceCents: number;
  amountCents: number;
};

export type ReportPurchaseOrder = {
  id: string;
  poNumber: string;
  vendorId: string;
  description: string | null;
  totalCents: number;
  currency: string;
  issuedAt: string;
  status: ReportPoLineStatus;
  lineItems: ReportPoLine[];
};

export type ReportCheckStatus = "pass" | "warning" | "fail" | "skipped";

export type ReportCheckDetail = {
  label: string;
  value: string;
};

export type ReportCheck = {
  code: string;
  label: string;
  status: ReportCheckStatus;
  message: string;
  evidence: string | null;
  details: ReportCheckDetail[];
};

export type ReportFieldSource =
  | "extraction"
  | "run"
  | "validation"
  | "missing";

export type ReportField = {
  key: string;
  label: string;
  value: string | null;
  confidence: number | null;
  evidence: string | null;
  source: ReportFieldSource;
};

export type ReportLineItem = {
  index: number;
  description: string;
  quantity: string | null;
  unitPriceCents: number | null;
  amountCents: number | null;
  unitPriceRaw: string | null;
  amountRaw: string | null;
  confidence: number | null;
  evidence: string | null;
};

export type ReportLineMatchMethod = "single" | "bundled" | "none";

export type ReportLineMatch = {
  invoiceLineIndex: number;
  method: ReportLineMatchMethod;
  poLineNumbers: number[];
  poLines: ReportPoLine[];
  score: number | null;
  priceVariancePct: number | null;
  quantityDeltaMilli: number | null;
  amountDeltaCents: number | null;
  tolerancePct: number | null;
};

export type ReportPoPositionSource = "decision" | "current" | "none";

export type ReportPoPosition = {
  source: ReportPoPositionSource;
  poTotalCents: number | null;
  billedCents: number | null;
  remainingCents: number | null;
  toleranceCents: number | null;
  overRemainingCents: number | null;
  overToleranceCents: number | null;
  withinTolerance: boolean | null;
  currentBilledCents: number | null;
  currentRemainingCents: number | null;
  currency: string;
};

export type ReportPoCandidate = {
  poId: string;
  poNumber: string;
  vendorName: string;
  status: ReportPoLineStatus;
  currency: string;
  score: number;
  amountScore: number | null;
  dateScore: number | null;
  lineScore: number | null;
  billedCents: number | null;
  remainingCents: number | null;
  toleranceCents: number | null;
  overRemainingCents: number | null;
  overToleranceCents: number | null;
  withinTolerance: boolean | null;
};

export type ReportDuplicateType = "file_hash" | "invoice_number";

export type ReportDuplicate = {
  runId: string | null;
  invoiceNumber: string | null;
  fileName: string | null;
  decision: ReportDecisionStatus | null;
  createdAt: string | null;
  available: boolean;
  type: ReportDuplicateType | null;
};

export type ReportEvent = {
  seq: number;
  type: string;
  stage: string | null;
  level: ReportLevel;
  message: string;
  durationMs: number | null;
  at: string;
  dataJson: unknown;
};

export type ReportExtractionUsage = {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
};

export type ReportExtractionConfig = {
  temperature: number | null;
  maxOutputTokens: number | null;
  thinkingLevel: string | null;
  structuredOutputs: boolean | null;
};

export type ReportExtraction = {
  method: ReportExtractionMethod | null;
  pageCount: number | null;
  visibleTextLength: number | null;
  imageCoverage: number | null;
  warnings: string[];
  notes: string[];
  model: string | null;
  promptVersion: string | null;
  usage: ReportExtractionUsage | null;
  attempts: number | null;
  config: ReportExtractionConfig | null;
  overallConfidence: number | null;
};

export type ReportMatchingOptions = {
  vendorMatchMinScore: number | null;
  vendorAmbiguityMargin: number | null;
  poInferenceMinScore: number | null;
  poInferenceMinMargin: number | null;
  poAmountTolerancePct: number | null;
  poAmountToleranceMinCents: number | null;
  lineMatchMinScore: number | null;
  linePriceTolerancePct: number | null;
};

export type ReportAudit = {
  model: string | null;
  promptVersion: string | null;
  rulesVersion: number | null;
  rulesSnapshot: RuleSnapshot | null;
  extractionMethod: ReportExtractionMethod | null;
  documentType: ReportDocumentType | null;
  source: "upload" | "sample";
  durationMs: number | null;
  createdAt: string;
  completedAt: string | null;
  fileHash: string;
  fileName: string;
  fileSizeBytes: number;
  provenance: ReportProvenance;
  rationaleSource: ReportRationaleSource;
  nextActionSource: ReportNextActionSource;
  matchingOptions: ReportMatchingOptions | null;
};

export type ReportRaw = {
  extractionJson: unknown;
  validationJson: unknown;
  matchJson: unknown;
  reasonsJson: unknown;
  rulesJson: unknown;
  rawText: string | null;
};

export type RunReport = {
  version: 1;
  provenance: ReportProvenance;
  run: ReportRun;
  decision: ReportDecision | null;
  vendor: ReportVendor | null;
  purchaseOrder: ReportPurchaseOrder | null;
  duplicateOf: ReportDuplicate | null;
  checks: ReportCheck[];
  fields: ReportField[];
  lineItems: ReportLineItem[];
  lineMatches: ReportLineMatch[];
  poPosition: ReportPoPosition | null;
  candidates: ReportPoCandidate[];
  events: ReportEvent[];
  extraction: ReportExtraction | null;
  audit: ReportAudit;
  raw: ReportRaw;
};

/**
 * Row-shaped input for the pure report builder.
 *
 * The repository converts database rows into this shape. JSON fields stay
 * `unknown` on purpose: the builder must not trust persisted JSON.
 */
export type ReportRunSource = {
  id: string;
  status: string;
  source: string;
  decision: string | null;
  confidence: string | null;
  duplicateOfRunId: string | null;
  vendorId: string | null;
  poId: string | null;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
  fileHash: string;
  extractionMethod: string | null;
  documentType: string | null;
  invoiceNumber: string | null;
  normalizedInvoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  vendorNameRaw: string | null;
  poNumberRaw: string | null;
  currency: string | null;
  subtotalCents: number | null;
  taxCents: number | null;
  shippingCents: number | null;
  totalCents: number | null;
  extractionJson: unknown;
  validationJson: unknown;
  matchJson: unknown;
  reasonsJson: unknown;
  nextAction: string | null;
  model: string | null;
  promptVersion: string | null;
  rulesVersion: number | null;
  rulesJson: unknown;
  durationMs: number | null;
  failureReason: string | null;
  createdAt: string;
  completedAt: string | null;
};

export type ReportEventSource = {
  seq: number;
  type: string;
  stage: string | null;
  level: string;
  message: string;
  durationMs: number | null;
  at: string;
  dataJson: unknown;
};

export type ReportPurchaseOrderSource = {
  id: string;
  poNumber: string;
  vendorId: string;
  description: string | null;
  totalCents: number;
  currency: string;
  issuedAt: string;
  status: string;
};

export type ReportDuplicateOriginalSource = {
  id: string;
  invoiceNumber: string | null;
  fileName: string;
  decision: string | null;
  createdAt: string;
};

export type ReportSource = {
  run: ReportRunSource;
  events: ReportEventSource[];
  vendor: ReportVendor | null;
  purchaseOrder: ReportPurchaseOrderSource | null;
  poLines: ReportPoLine[];
  duplicateOriginal: ReportDuplicateOriginalSource | null;
  currentBilledCents: number | null;
  rawText: string | null;
};
