import type {
  ValidationCheckCode,
  ValidationIssueCode,
} from "./types";

export type IssueDefinition = {
  severity: "warning" | "error";
  decision: "review" | "reject";
  checkCode: ValidationCheckCode;
  message: string;
};

export const ISSUE_DEFINITIONS: Record<
  ValidationIssueCode,
  IssueDefinition
> = {
  DOCUMENT_NOT_INVOICE: {
    severity: "error",
    decision: "reject",
    checkCode: "document_type",
    message: "The document is not an invoice.",
  },
  VENDOR_UNKNOWN: {
    severity: "error",
    decision: "review",
    checkCode: "vendor_present",
    message: "The vendor name is missing or could not be read.",
  },
  MISSING_INVOICE_NUMBER: {
    severity: "error",
    decision: "review",
    checkCode: "invoice_number_present",
    message: "The invoice number is missing or could not be read.",
  },
  MISSING_INVOICE_DATE: {
    severity: "error",
    decision: "review",
    checkCode: "invoice_date",
    message: "The invoice date is missing or could not be parsed.",
  },
  MISSING_TOTAL: {
    severity: "error",
    decision: "review",
    checkCode: "total_present",
    message: "The invoice total is missing.",
  },
  INVALID_TOTAL: {
    severity: "error",
    decision: "review",
    checkCode: "total_present",
    message: "The invoice total must be greater than zero.",
  },
  MISSING_CURRENCY: {
    severity: "warning",
    decision: "review",
    checkCode: "currency",
    message: "The invoice currency is missing.",
  },
  INVALID_CURRENCY: {
    severity: "warning",
    decision: "review",
    checkCode: "currency",
    message: "The invoice currency is not a three-letter code.",
  },
  INVALID_DUE_DATE: {
    severity: "warning",
    decision: "review",
    checkCode: "due_date",
    message: "The due date could not be parsed.",
  },
  DUE_DATE_BEFORE_INVOICE_DATE: {
    severity: "warning",
    decision: "review",
    checkCode: "date_sanity",
    message: "The due date is before the invoice date.",
  },
  INVOICE_DATE_IN_FUTURE: {
    severity: "warning",
    decision: "review",
    checkCode: "date_sanity",
    message: "The invoice date is in the future.",
  },
  INVOICE_DATE_STALE: {
    severity: "warning",
    decision: "review",
    checkCode: "date_sanity",
    message: "The invoice date is more than 365 days old.",
  },
  DUE_DATE_TOO_FAR: {
    severity: "warning",
    decision: "review",
    checkCode: "date_sanity",
    message: "The due date is more than 365 days after the invoice date.",
  },
  TAX_MODE_UNKNOWN: {
    severity: "warning",
    decision: "review",
    checkCode: "tax_mode",
    message: "The tax treatment could not be determined.",
  },
  TAX_MODE_MISMATCH: {
    severity: "warning",
    decision: "review",
    checkCode: "tax_mode",
    message: "The tax mode conflicts with the extracted tax amount.",
  },
  LINE_ITEMS_MISSING: {
    severity: "warning",
    decision: "review",
    checkCode: "line_items",
    message: "No line items were extracted.",
  },
  LINE_QUANTITY_INVALID: {
    severity: "warning",
    decision: "review",
    checkCode: "line_arithmetic",
    message: "A line item quantity is zero, negative, or unreadable.",
  },
  ARITHMETIC_MISMATCH: {
    severity: "error",
    decision: "review",
    checkCode: "total_arithmetic",
    message: "The invoice totals do not reconcile within tolerance.",
  },
  ARITHMETIC_UNVERIFIED: {
    severity: "warning",
    decision: "review",
    checkCode: "total_arithmetic",
    message: "The invoice arithmetic could not be verified.",
  },
};

export const CHECK_LABELS: Record<ValidationCheckCode, string> = {
  document_type: "Document type",
  vendor_present: "Vendor",
  invoice_number_present: "Invoice number",
  invoice_date: "Invoice date",
  due_date: "Due date",
  currency: "Currency",
  line_items: "Line items",
  total_present: "Invoice total",
  line_arithmetic: "Line arithmetic",
  subtotal_arithmetic: "Subtotal arithmetic",
  total_arithmetic: "Total arithmetic",
  tax_mode: "Tax mode",
  date_sanity: "Date sanity",
  extraction_quality: "Extraction quality",
  coverage: "Field coverage",
};
