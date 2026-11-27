import { createMatchingIssue } from "./codes";
import { MATCHING_OPTIONS } from "./defaults";
import { matchPurchaseOrder } from "./purchase-orders";
import type {
  MatchingInput,
  MatchingIssue,
  MatchingResult,
} from "./types";
import { matchVendor } from "./vendors";

function vendorIssues(
  vendor: ReturnType<typeof matchVendor>,
): MatchingIssue[] {
  if (vendor.ambiguous) {
    return [
      createMatchingIssue("VENDOR_AMBIGUOUS", {
        evidence: vendor.candidates
          .slice(0, 2)
          .map((candidate) => `${candidate.name}: ${candidate.score}`)
          .join(", "),
      }),
    ];
  }

  if (!vendor.matched) {
    return [
      createMatchingIssue("VENDOR_UNKNOWN", {
        evidence: vendor.candidates[0]?.normalizedName ?? undefined,
      }),
    ];
  }

  if (vendor.status === "blocked") {
    return [
      createMatchingIssue("VENDOR_BLOCKED", {
        evidence: vendor.name ?? undefined,
      }),
    ];
  }

  if (vendor.status === "pending") {
    return [
      createMatchingIssue("VENDOR_PENDING", {
        evidence: vendor.name ?? undefined,
      }),
    ];
  }

  return [];
}

export function matchInvoice(input: MatchingInput): MatchingResult {
  const { validation, dataset } = input;
  const vendor = matchVendor(
    validation.normalized.normalizedVendorName,
    dataset.vendors,
  );
  const purchaseOrderResult = matchPurchaseOrder(
    validation,
    vendor,
    dataset,
  );
  const issues = [
    ...vendorIssues(vendor),
    ...purchaseOrderResult.issues,
  ];
  const lineMatches = purchaseOrderResult.match.lineMatches;
  const matchedLines = lineMatches.filter(
    (match) => match.method !== "none",
  ).length;

  return {
    version: 1,
    vendor,
    purchaseOrder: purchaseOrderResult.match,
    issues,
    reviewRequired: issues.some(
      (issue) => issue.decision === "review" || issue.decision === "reject",
    ),
    rejectRecommended: issues.some(
      (issue) => issue.decision === "reject",
    ),
    summary: {
      vendorCandidates: vendor.candidates.length,
      poCandidates: purchaseOrderResult.match.candidates.length,
      matchedLines,
      unmatchedLines:
        validation.normalized.lineItems.length - matchedLines,
    },
    options: MATCHING_OPTIONS,
  };
}
