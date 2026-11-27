import type {
  MatchingIssue,
  MatchingIssueCode,
} from "./types";

type IssueDefinition = {
  severity: "warning" | "error";
  decision: "review" | "reject";
  message: string;
};

export const MATCHING_ISSUE_DEFINITIONS: Record<
  MatchingIssueCode,
  IssueDefinition
> = {
  VENDOR_UNKNOWN: {
    severity: "warning",
    decision: "review",
    message: "The vendor could not be matched to the vendor master.",
  },
  VENDOR_AMBIGUOUS: {
    severity: "warning",
    decision: "review",
    message: "The vendor match is ambiguous.",
  },
  VENDOR_PENDING: {
    severity: "warning",
    decision: "review",
    message: "The vendor is pending onboarding.",
  },
  VENDOR_BLOCKED: {
    severity: "error",
    decision: "reject",
    message: "The vendor is blocked in the approved vendor list.",
  },
  PO_NOT_FOUND: {
    severity: "warning",
    decision: "review",
    message: "No matching purchase order was found.",
  },
  PO_VENDOR_MISMATCH: {
    severity: "error",
    decision: "review",
    message: "The purchase order belongs to a different vendor.",
  },
  PO_AMBIGUOUS: {
    severity: "warning",
    decision: "review",
    message:
      "Multiple purchase orders fit too closely to choose automatically.",
  },
  PO_CANCELED: {
    severity: "error",
    decision: "reject",
    message: "The purchase order is closed or canceled.",
  },
  PO_OVER_REMAINING: {
    severity: "warning",
    decision: "review",
    message:
      "The invoice exceeds the remaining PO balance plus tolerance.",
  },
  PO_CURRENCY_MISMATCH: {
    severity: "warning",
    decision: "review",
    message: "The PO currency differs from the invoice currency.",
  },
  LINE_ITEM_UNMATCHED: {
    severity: "warning",
    decision: "review",
    message: "An invoice line did not match a PO line.",
  },
  LINE_PRICE_VARIANCE: {
    severity: "warning",
    decision: "review",
    message: "A line price differs from the PO line by more than 5%.",
  },
  LINE_QTY_EXCEEDED: {
    severity: "warning",
    decision: "review",
    message: "A line quantity exceeds the PO line quantity.",
  },
};

export function createMatchingIssue(
  code: MatchingIssueCode,
  options: {
    message?: string;
    evidence?: string;
  } = {},
): MatchingIssue {
  const definition = MATCHING_ISSUE_DEFINITIONS[code];

  return {
    code,
    severity: definition.severity,
    decision: definition.decision,
    message: options.message ?? definition.message,
    ...(options.evidence ? { evidence: options.evidence } : {}),
  };
}
