import type { InvoiceExtraction } from "../ai/schema";
import type {
  DocumentType,
  ExtractionResult,
  TaxMode,
} from "../pipeline/types";

export type ValidationStatus = "pass" | "warning" | "fail" | "skipped";

export type ValidationCheckCode =
  | "document_type"
  | "vendor_present"
  | "invoice_number_present"
  | "invoice_date"
  | "due_date"
  | "currency"
  | "line_items"
  | "total_present"
  | "line_arithmetic"
  | "subtotal_arithmetic"
  | "total_arithmetic"
  | "tax_mode"
  | "date_sanity"
  | "extraction_quality"
  | "coverage";

export type ValidationDetailValue = string | number | boolean | null;

export type ValidationCheck = {
  code: ValidationCheckCode;
  label: string;
  status: ValidationStatus;
  message: string;
  evidence?: string;
  details?: Record<string, ValidationDetailValue>;
};

export type ValidationIssueCode =
  | "DOCUMENT_NOT_INVOICE"
  | "VENDOR_UNKNOWN"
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
  | "ARITHMETIC_UNVERIFIED";

export type ValidationIssue = {
  code: ValidationIssueCode;
  severity: "warning" | "error";
  decision: "review" | "reject";
  checkCode: ValidationCheckCode;
  message: string;
  evidence?: string;
};

export type DateFormat =
  | "iso"
  | "year-slash"
  | "us"
  | "month-name"
  | "day-month-name";

export type DateNormalization = {
  raw: string | null;
  value: string | null;
  format: DateFormat | null;
  issue: string | null;
};

export type NormalizedLineItem = {
  description: string;
  quantity: string | null;
  quantityMilli: number | null;
  unitPriceCents: number | null;
  amountCents: number | null;
  confidence: number;
  evidence: string;
};

export type NormalizedInvoice = {
  documentType: DocumentType;
  vendorName: string | null;
  normalizedVendorName: string | null;
  invoiceNumber: string | null;
  normalizedInvoiceNumber: string | null;
  compactInvoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  poNumber: string | null;
  normalizedPoNumber: string | null;
  compactPoNumber: string | null;
  currency: string | null;
  taxMode: TaxMode;
  lineItems: NormalizedLineItem[];
  subtotalCents: number | null;
  taxCents: number | null;
  shippingCents: number | null;
  totalCents: number | null;
};

export type ValidationSummary = {
  passed: number;
  warnings: number;
  errors: number;
  skipped: number;
};

export type ValidationResult = {
  version: 1;
  normalized: NormalizedInvoice;
  checks: ValidationCheck[];
  issues: ValidationIssue[];
  coverage: number;
  confidenceScore: number;
  evidenceCoverage: number;
  extractionQuality: number;
  reviewRequired: boolean;
  rejectRecommended: boolean;
  summary: ValidationSummary;
  options: {
    arithmeticToleranceCents: number;
    maxInvoiceAgeDays: number;
    maxDueDateDays: number;
    allowFutureDays: number;
    evaluatedOn: string;
  };
};

export type ValidationInput = {
  raw: InvoiceExtraction;
  extraction: ExtractionResult;
};

export type ValidationOptions = {
  today?: string;
  arithmeticToleranceCents?: number;
  maxInvoiceAgeDays?: number;
  maxDueDateDays?: number;
  allowFutureDays?: number;
};

export type { DocumentType, TaxMode } from "../pipeline/types";
