import { humanizeCode } from "../report/format";
import type {
  DashboardDecisionStatus,
  DashboardRunStatus,
  DashboardStatusBadge,
} from "./types";

const EXCEPTION_REASON_LABELS: Record<string, string> = {
  ARITHMETIC_MISMATCH: "Math mismatch",
  ARITHMETIC_UNVERIFIED: "Math unverified",
  DOCUMENT_NOT_INVOICE: "Not an invoice",
  DUPLICATE_FILE: "Duplicate file",
  DUPLICATE_INVOICE_NUMBER: "Duplicate",
  DUE_DATE_BEFORE_INVOICE_DATE: "Due date issue",
  DUE_DATE_TOO_FAR: "Due date issue",
  INVALID_CURRENCY: "Invalid currency",
  INVALID_DUE_DATE: "Invalid due date",
  INVALID_TOTAL: "Invalid total",
  INVOICE_DATE_IN_FUTURE: "Future date",
  INVOICE_DATE_STALE: "Stale date",
  LINE_ITEMS_MISSING: "No line items",
  LINE_ITEM_UNMATCHED: "Unmatched line",
  LINE_PRICE_VARIANCE: "Price variance",
  LINE_QTY_EXCEEDED: "Quantity exceeded",
  LINE_QUANTITY_INVALID: "Invalid quantity",
  LOW_EXTRACTION_CONFIDENCE: "Low confidence",
  MISSING_CURRENCY: "Missing currency",
  MISSING_INVOICE_DATE: "Missing date",
  MISSING_INVOICE_NUMBER: "Missing number",
  MISSING_TOTAL: "Missing total",
  PO_AMBIGUOUS: "Ambiguous PO",
  PO_CANCELED: "PO closed",
  PO_CURRENCY_MISMATCH: "PO currency",
  PO_NOT_FOUND: "No PO",
  PO_OVER_REMAINING: "PO over balance",
  PO_VENDOR_MISMATCH: "Vendor mismatch",
  PROCESSING_ERROR: "Processing error",
  TAX_MODE_MISMATCH: "Tax mismatch",
  TAX_MODE_UNKNOWN: "Unknown tax",
  VENDOR_AMBIGUOUS: "Ambiguous vendor",
  VENDOR_BLOCKED: "Blocked vendor",
  VENDOR_PENDING: "Vendor pending",
  VENDOR_UNKNOWN: "Unknown vendor",
};

export function exceptionReasonLabel(code: string): string {
  return EXCEPTION_REASON_LABELS[code] ?? humanizeCode(code);
}

export function parseConfidenceString(
  value: string | null,
): number | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return null;
  }

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  return Math.min(1, Math.max(0, Math.round(parsed * 1000) / 1000));
}

export function formatTrendLabel(date: string): string {
  const timestamp = Date.parse(`${date}T00:00:00.000Z`);

  if (!Number.isFinite(timestamp)) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(timestamp));
}

export function buildIntegerTicks(maxValue: number): number[] {
  const max = Number.isFinite(maxValue)
    ? Math.max(1, Math.ceil(maxValue))
    : 1;
  const step = max <= 5 ? 1 : Math.ceil(max / 4);
  const ticks: number[] = [];

  for (let value = 0; value <= max; value += step) {
    ticks.push(value);
  }

  if (ticks[ticks.length - 1] !== max) {
    ticks.push(max);
  }

  return ticks;
}

export function dashboardStatus(input: {
  status: DashboardRunStatus;
  decision: DashboardDecisionStatus | null;
}): DashboardStatusBadge {
  switch (input.decision) {
    case "auto_approved":
      return { label: "Auto-approved", variant: "approved" };
    case "needs_review":
      return { label: "Needs review", variant: "review" };
    case "rejected":
      return { label: "Rejected", variant: "rejected" };
    default:
      break;
  }

  switch (input.status) {
    case "processing":
      return { label: "Processing", variant: "info" };
    case "queued":
      return { label: "Queued", variant: "neutral" };
    case "failed":
      return { label: "Failed", variant: "rejected" };
    default:
      return { label: "No decision", variant: "neutral" };
  }
}
