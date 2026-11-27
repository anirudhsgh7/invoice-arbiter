import type {
  DecisionReason,
  DecisionStatus,
  ReasonCode,
} from "./types";

const NEXT_ACTION_BY_CODE: Partial<Record<ReasonCode, string>> = {
  DUPLICATE_FILE: "Do not pay. This is a duplicate submission.",
  DUPLICATE_INVOICE_NUMBER:
    "Do not pay. This is a duplicate submission.",
  DOCUMENT_NOT_INVOICE: "Do not pay. Upload the vendor invoice instead.",
  VENDOR_BLOCKED: "Do not pay. Escalate to procurement.",
  PO_CANCELED:
    "Do not pay. The purchase order is closed or canceled.",
  MISSING_INVOICE_NUMBER:
    "Request the missing invoice information from the vendor.",
  MISSING_INVOICE_DATE:
    "Request the missing invoice information from the vendor.",
  MISSING_TOTAL:
    "Request the missing invoice information from the vendor.",
  INVALID_TOTAL:
    "Request a corrected invoice total from the vendor.",
  MISSING_CURRENCY:
    "Request the missing invoice information from the vendor.",
  INVALID_CURRENCY:
    "Confirm the invoice currency with the vendor.",
  INVALID_DUE_DATE:
    "Review the invoice dates with the vendor.",
  DUE_DATE_BEFORE_INVOICE_DATE:
    "Review the invoice dates with the vendor.",
  INVOICE_DATE_IN_FUTURE:
    "Review the invoice dates with the vendor.",
  INVOICE_DATE_STALE:
    "Review the invoice dates with the vendor.",
  DUE_DATE_TOO_FAR:
    "Review the invoice dates with the vendor.",
  TAX_MODE_UNKNOWN:
    "Review the tax treatment with the vendor.",
  TAX_MODE_MISMATCH:
    "Review the tax treatment with the vendor.",
  LINE_ITEMS_MISSING:
    "Request an itemised invoice from the vendor.",
  LINE_QUANTITY_INVALID:
    "Review the line items against the purchase order.",
  VENDOR_UNKNOWN:
    "Confirm the vendor identity and onboarding status.",
  VENDOR_PENDING:
    "Complete vendor onboarding before processing payment.",
  VENDOR_AMBIGUOUS:
    "Confirm the vendor identity and onboarding status.",
  PO_NOT_FOUND:
    "Confirm the purchase order and its remaining balance.",
  PO_VENDOR_MISMATCH:
    "Confirm the purchase order and vendor.",
  PO_AMBIGUOUS:
    "Confirm the purchase order reference or resolve the candidate ambiguity.",
  PO_OVER_REMAINING:
    "Review the PO remaining balance or split the invoice.",
  PO_CURRENCY_MISMATCH:
    "Confirm the purchase order currency.",
  LINE_ITEM_UNMATCHED:
    "Review the line items against the purchase order.",
  LINE_PRICE_VARIANCE:
    "Review the line items against the purchase order.",
  LINE_QTY_EXCEEDED:
    "Review the line items against the purchase order.",
  ARITHMETIC_MISMATCH:
    "Confirm the invoice arithmetic with the vendor.",
  ARITHMETIC_UNVERIFIED:
    "Confirm the invoice arithmetic with the vendor.",
  LOW_EXTRACTION_CONFIDENCE:
    "Review the extracted fields for accuracy.",
  PROCESSING_ERROR:
    "Retry the run or review the processing error.",
  ALL_CHECKS_PASSED: "Queued for payment.",
};

function firstReason(
  reasons: DecisionReason[],
  impact: "reject" | "review",
): DecisionReason | undefined {
  return reasons.find((reason) => reason.impact === impact);
}

export function buildNextAction(
  status: DecisionStatus,
  reasons: DecisionReason[],
): string {
  if (status === "auto_approved") {
    return "Queued for payment.";
  }

  const reason =
    firstReason(reasons, "reject") ??
    firstReason(reasons, "review");

  if (reason) {
    const action = NEXT_ACTION_BY_CODE[reason.code];

    if (action) {
      return action;
    }
  }

  return status === "rejected"
    ? "Do not pay. Escalate to accounts payable."
    : "Route to an AP analyst for review.";
}

function uniqueMessages(reasons: DecisionReason[], limit: number): string[] {
  const seen = new Set<string>();
  const messages: string[] = [];

  for (const reason of reasons) {
    if (reason.impact === "none") {
      continue;
    }

    if (!seen.has(reason.message)) {
      seen.add(reason.message);
      messages.push(reason.message);
    }

    if (messages.length >= limit) {
      break;
    }
  }

  return messages;
}

export function buildRationale(
  status: DecisionStatus,
  reasons: DecisionReason[],
): string {
  if (status === "auto_approved") {
    return "All checks passed. The invoice matches an approved vendor and an open PO within the remaining balance and tolerance.";
  }

  const rejectReason = firstReason(reasons, "reject");

  if (status === "rejected" && rejectReason) {
    switch (rejectReason.code) {
      case "DUPLICATE_FILE":
      case "DUPLICATE_INVOICE_NUMBER":
        return "This invoice duplicates an earlier run for the same vendor and invoice number. It must not be paid again.";
      case "DOCUMENT_NOT_INVOICE":
        return "The uploaded document is not an invoice, so it cannot be processed for payment.";
      case "VENDOR_BLOCKED":
        return "The vendor is blocked, so the invoice must not be paid.";
      case "PO_CANCELED":
        return "The purchase order is closed or canceled, so the invoice cannot be paid against it.";
      default:
        return rejectReason.message;
    }
  }

  const processingError = reasons.find(
    (reason) => reason.code === "PROCESSING_ERROR",
  );

  if (processingError) {
    return "The decision engine encountered an unexpected processing error and failed closed.";
  }

  const messages = uniqueMessages(reasons, 3);

  return messages.length > 0
    ? `The invoice needs a human decision. ${messages.join(" ")}`
    : "The invoice needs a human decision.";
}
