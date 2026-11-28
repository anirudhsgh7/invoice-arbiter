import type { MatchingResult } from "../matching/types";
import type { ValidationResult } from "../validation/types";

export type DecisionStatus =
  | "auto_approved"
  | "needs_review"
  | "rejected";

export type ReasonSeverity = "info" | "warning" | "error";
export type ReasonImpact = "none" | "review" | "reject";

export type ReasonCode =
  | "DOCUMENT_NOT_INVOICE"
  | "DUPLICATE_FILE"
  | "DUPLICATE_INVOICE_NUMBER"
  | "VENDOR_BLOCKED"
  | "PO_CANCELED"
  | "VENDOR_UNKNOWN"
  | "VENDOR_PENDING"
  | "VENDOR_AMBIGUOUS"
  | "MISSING_INVOICE_NUMBER"
  | "MISSING_INVOICE_DATE"
  | "MISSING_TOTAL"
  | "INVALID_TOTAL"
  | "MISSING_CURRENCY"
  | "INVALID_CURRENCY"
  | "INVALID_DUE_DATE"
  | "DUE_DATE_BEFORE_INVOICE_DATE"
  | "INVOICE_DATE_IN_FUTURE"
  | "INVOICE_DATE_STALE"
  | "DUE_DATE_TOO_FAR"
  | "TAX_MODE_UNKNOWN"
  | "TAX_MODE_MISMATCH"
  | "LINE_ITEMS_MISSING"
  | "LINE_QUANTITY_INVALID"
  | "ARITHMETIC_MISMATCH"
  | "ARITHMETIC_UNVERIFIED"
  | "PO_NOT_FOUND"
  | "PO_VENDOR_MISMATCH"
  | "PO_AMBIGUOUS"
  | "PO_OVER_REMAINING"
  | "PO_CURRENCY_MISMATCH"
  | "LINE_ITEM_UNMATCHED"
  | "LINE_PRICE_VARIANCE"
  | "LINE_QTY_EXCEEDED"
  | "LOW_EXTRACTION_CONFIDENCE"
  | "PROCESSING_ERROR"
  | "ALL_CHECKS_PASSED";

export type ReasonSource =
  | "validation"
  | "matching"
  | "duplicate"
  | "decision";

export type DecisionReason = {
  code: ReasonCode;
  severity: ReasonSeverity;
  impact: ReasonImpact;
  message: string;
  evidence?: string;
  source: ReasonSource;
};

export type DuplicateCheck = {
  found: boolean;
  type: "file_hash" | "invoice_number" | null;
  originalRunId: string | null;
  originalInvoiceNumber: string | null;
  originalFileName: string | null;
  evidence: string | null;
};

export type DuplicateCheckInput = {
  fileHash: string;
  vendorId: string | null;
  normalizedInvoiceNumber: string | null;
  today: string;
  excludeRunId?: string | null;
};

export type RunLifecycleStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export type PreviousRun = {
  id: string;
  status: RunLifecycleStatus;
  vendorId: string | null;
  normalizedInvoiceNumber: string | null;
  fileHash: string;
  decision: DecisionStatus | null;
  duplicateOfRunId: string | null;
  invoiceNumber: string | null;
  fileName: string;
  createdAt: string;
};

export type DecisionScores = {
  extractionQuality: number;
  vendorScore: number;
  poScore: number;
  arithmeticScore: number;
};

export type DecisionOptions = {
  autoApproveMinConfidence: number;
  duplicateWindowDays: number;
};

export type DecisionResult = {
  version: 1;
  status: DecisionStatus;
  confidence: number;
  reasons: DecisionReason[];
  duplicate: DuplicateCheck;
  nextAction: string;
  rationale: string;
  scores: DecisionScores;
  options: DecisionOptions;
};

export type DecisionInput = {
  validation: ValidationResult;
  matching: MatchingResult;
  duplicate: DuplicateCheck;
};

export type DecisionExplanation = {
  rawConfidence: number;
  roundedConfidence: number;
  scores: DecisionScores;
};
