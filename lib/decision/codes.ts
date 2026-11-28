import { DEFAULT_RULE_SETTINGS } from "../rules/defaults";

import type {
  DecisionOptions,
  ReasonCode,
  ReasonImpact,
  ReasonSeverity,
} from "./types";

export const AUTO_APPROVE_MIN_CONFIDENCE =
  DEFAULT_RULE_SETTINGS.autoApproveMinConfidence;
export const DUPLICATE_WINDOW_DAYS =
  DEFAULT_RULE_SETTINGS.duplicateWindowDays;

export const DEFAULT_DECISION_OPTIONS: DecisionOptions = {
  autoApproveMinConfidence: AUTO_APPROVE_MIN_CONFIDENCE,
  duplicateWindowDays: DUPLICATE_WINDOW_DAYS,
};

type ReasonDefinition = {
  severity: ReasonSeverity;
  impact: ReasonImpact;
  message: string;
};

export const REASON_DEFINITIONS: Record<ReasonCode, ReasonDefinition> = {
  DOCUMENT_NOT_INVOICE: {
    severity: "error",
    impact: "reject",
    message: "The document is not an invoice.",
  },
  DUPLICATE_FILE: {
    severity: "error",
    impact: "reject",
    message: "This file was already submitted.",
  },
  DUPLICATE_INVOICE_NUMBER: {
    severity: "error",
    impact: "reject",
    message: "This invoice number was already submitted for this vendor.",
  },
  VENDOR_BLOCKED: {
    severity: "error",
    impact: "reject",
    message: "The vendor is blocked in the approved vendor list.",
  },
  PO_CANCELED: {
    severity: "error",
    impact: "reject",
    message: "The purchase order is closed or canceled.",
  },
  VENDOR_UNKNOWN: {
    severity: "error",
    impact: "review",
    message: "The vendor could not be matched to the vendor master.",
  },
  VENDOR_PENDING: {
    severity: "warning",
    impact: "review",
    message: "The vendor is pending onboarding.",
  },
  VENDOR_AMBIGUOUS: {
    severity: "warning",
    impact: "review",
    message: "The vendor match is ambiguous.",
  },
  MISSING_INVOICE_NUMBER: {
    severity: "error",
    impact: "review",
    message: "The invoice number is missing or could not be read.",
  },
  MISSING_INVOICE_DATE: {
    severity: "error",
    impact: "review",
    message: "The invoice date is missing or could not be parsed.",
  },
  MISSING_TOTAL: {
    severity: "error",
    impact: "review",
    message: "The invoice total is missing.",
  },
  INVALID_TOTAL: {
    severity: "error",
    impact: "review",
    message: "The invoice total must be greater than zero.",
  },
  MISSING_CURRENCY: {
    severity: "warning",
    impact: "review",
    message: "The invoice currency is missing.",
  },
  INVALID_CURRENCY: {
    severity: "warning",
    impact: "review",
    message: "The invoice currency is not a three-letter code.",
  },
  INVALID_DUE_DATE: {
    severity: "warning",
    impact: "review",
    message: "The due date could not be parsed.",
  },
  DUE_DATE_BEFORE_INVOICE_DATE: {
    severity: "warning",
    impact: "review",
    message: "The due date is before the invoice date.",
  },
  INVOICE_DATE_IN_FUTURE: {
    severity: "warning",
    impact: "review",
    message: "The invoice date is in the future.",
  },
  INVOICE_DATE_STALE: {
    severity: "warning",
    impact: "review",
    message: "The invoice date is more than 365 days old.",
  },
  DUE_DATE_TOO_FAR: {
    severity: "warning",
    impact: "review",
    message: "The due date is more than 365 days after the invoice date.",
  },
  TAX_MODE_UNKNOWN: {
    severity: "warning",
    impact: "review",
    message: "The tax treatment could not be determined.",
  },
  TAX_MODE_MISMATCH: {
    severity: "warning",
    impact: "review",
    message: "The tax mode conflicts with the extracted tax amount.",
  },
  LINE_ITEMS_MISSING: {
    severity: "warning",
    impact: "review",
    message: "No line items were extracted.",
  },
  LINE_QUANTITY_INVALID: {
    severity: "warning",
    impact: "review",
    message: "A line item quantity is zero, negative, or unreadable.",
  },
  ARITHMETIC_MISMATCH: {
    severity: "error",
    impact: "review",
    message: "The invoice totals do not reconcile within tolerance.",
  },
  ARITHMETIC_UNVERIFIED: {
    severity: "warning",
    impact: "review",
    message: "The invoice arithmetic could not be verified.",
  },
  PO_NOT_FOUND: {
    severity: "warning",
    impact: "review",
    message: "No matching purchase order was found.",
  },
  PO_VENDOR_MISMATCH: {
    severity: "error",
    impact: "review",
    message: "The purchase order belongs to a different vendor.",
  },
  PO_AMBIGUOUS: {
    severity: "warning",
    impact: "review",
    message:
      "Multiple purchase orders fit too closely to choose automatically.",
  },
  PO_OVER_REMAINING: {
    severity: "warning",
    impact: "review",
    message:
      "The invoice exceeds the remaining PO balance plus tolerance.",
  },
  PO_CURRENCY_MISMATCH: {
    severity: "warning",
    impact: "review",
    message: "The PO currency differs from the invoice currency.",
  },
  LINE_ITEM_UNMATCHED: {
    severity: "warning",
    impact: "review",
    message: "An invoice line did not match a PO line.",
  },
  LINE_PRICE_VARIANCE: {
    severity: "warning",
    impact: "review",
    message: "A line price differs from the PO line by more than 5%.",
  },
  LINE_QTY_EXCEEDED: {
    severity: "warning",
    impact: "review",
    message: "A line quantity exceeds the PO line quantity.",
  },
  LOW_EXTRACTION_CONFIDENCE: {
    severity: "warning",
    impact: "review",
    message: "The decision confidence is below the auto-approval threshold.",
  },
  PROCESSING_ERROR: {
    severity: "warning",
    impact: "review",
    message:
      "The decision engine encountered an unexpected processing error.",
  },
  ALL_CHECKS_PASSED: {
    severity: "info",
    impact: "none",
    message:
      "All validation, vendor, PO, and arithmetic checks passed.",
  },
};

export const MULTI_INSTANCE_REASON_CODES = new Set<ReasonCode>([
  "ARITHMETIC_MISMATCH",
  "ARITHMETIC_UNVERIFIED",
  "LINE_PRICE_VARIANCE",
  "LINE_QTY_EXCEEDED",
  "LINE_ITEM_UNMATCHED",
  "LINE_QUANTITY_INVALID",
]);

export const REJECT_REASON_CODES: ReasonCode[] = [
  "DOCUMENT_NOT_INVOICE",
  "DUPLICATE_FILE",
  "DUPLICATE_INVOICE_NUMBER",
  "VENDOR_BLOCKED",
  "PO_CANCELED",
];

export const REJECT_PRIORITY: Partial<Record<ReasonCode, number>> = {
  DOCUMENT_NOT_INVOICE: 0,
  DUPLICATE_FILE: 1,
  DUPLICATE_INVOICE_NUMBER: 1,
  VENDOR_BLOCKED: 2,
  PO_CANCELED: 3,
};

export const IMPACT_RANK: Record< ReasonImpact, number> = {
  reject: 0,
  review: 1,
  none: 2,
};

export const SEVERITY_RANK: Record<ReasonSeverity, number> = {
  error: 0,
  warning: 1,
  info: 2,
};
