import { createMatchingIssue } from "./codes";
import { MATCHING_OPTIONS, PO_CANDIDATE_LIMIT } from "./defaults";
import { matchInvoiceLines } from "./lines";
import {
  daysBetween,
  ratioScore,
  roundScore,
} from "./similarity";
import type {
  InvoiceLineMatch,
  MatchingDataset,
  MatchingIssue,
  MatchingOptions,
  MatchingPurchaseOrder,
  PoCandidate,
  PurchaseOrderMatch,
  VendorMatch,
} from "./types";
import type { ValidationResult } from "../validation/types";

export type PurchaseOrderMatchResult = {
  match: PurchaseOrderMatch;
  issues: MatchingIssue[];
};

function findVendorName(
  dataset: MatchingDataset,
  vendorId: string,
): string {
  return dataset.vendors.find((vendor) => vendor.id === vendorId)?.name ??
    vendorId;
}

function buildCandidate(
  po: MatchingPurchaseOrder,
  validation: ValidationResult,
  dataset: MatchingDataset,
  options: MatchingOptions,
): PoCandidate {
  const invoiceTotal = validation.normalized.totalCents ?? 0;
  const billedCents = dataset.billedByPoId[po.id] ?? 0;
  const remainingCents = po.totalCents - billedCents;
  const toleranceCents = Math.max(
    Math.round(po.totalCents * options.poAmountTolerancePct),
    options.poAmountToleranceMinCents,
  );
  const overRemainingCents = Math.max(0, invoiceTotal - remainingCents);
  const overToleranceCents = Math.max(
    0,
    invoiceTotal - remainingCents - toleranceCents,
  );
  const lineResult = matchInvoiceLines(
    validation.normalized.lineItems,
    po.lineItems,
  );
  const amountScore = ratioScore(invoiceTotal, remainingCents);
  const invoiceDate = validation.normalized.invoiceDate;
  const ageDays =
    invoiceDate === null ? 0 : daysBetween(po.issuedAt, invoiceDate);
  const dateScore =
    invoiceDate === null || ageDays < 0
      ? 0
      : roundScore(Math.max(0, 1 - ageDays / 90));
  const score = roundScore(
    0.55 * amountScore + 0.2 * dateScore + 0.25 * lineResult.lineScore,
  );

  return {
    poId: po.id,
    poNumber: po.poNumber,
    vendorId: po.vendorId,
    vendorName: findVendorName(dataset, po.vendorId),
    status: po.status,
    currency: po.currency,
    score,
    amountScore: roundScore(amountScore),
    dateScore: roundScore(dateScore),
    lineScore: roundScore(lineResult.lineScore),
    billedCents,
    remainingCents,
    toleranceCents,
    overRemainingCents,
    overToleranceCents,
    withinTolerance: overToleranceCents === 0,
    lineMatches: lineResult.matches,
  };
}

function lineIssues(
  lineMatches: InvoiceLineMatch[],
  options: MatchingOptions,
): MatchingIssue[] {
  const issues: MatchingIssue[] = [];

  for (const line of lineMatches) {
    if (line.method === "none") {
      issues.push(
        createMatchingIssue("LINE_ITEM_UNMATCHED", {
          message: `Invoice line ${line.invoiceLineIndex + 1} did not match a PO line.`,
          evidence: `Invoice line ${line.invoiceLineIndex + 1}`,
        }),
      );
      continue;
    }

    if (
      line.method === "single" &&
      line.priceVariancePct !== null &&
      line.priceVariancePct > options.linePriceTolerancePct
    ) {
      issues.push(
        createMatchingIssue("LINE_PRICE_VARIANCE", {
          message: `Invoice line ${line.invoiceLineIndex + 1} price differs from the PO line by ${(line.priceVariancePct * 100).toFixed(1)}%.`,
          evidence: `PO line ${line.poLineNumbers.join(", ")}`,
        }),
      );
    }

    if (
      line.quantityDeltaMilli !== null &&
      line.quantityDeltaMilli > 0
    ) {
      issues.push(
        createMatchingIssue("LINE_QTY_EXCEEDED", {
          message: `Invoice line ${line.invoiceLineIndex + 1} quantity exceeds the PO line quantity.`,
          evidence: `PO line ${line.poLineNumbers.join(", ")}`,
        }),
      );
    }
  }

  return issues;
}

function candidateIssues(
  candidate: PoCandidate,
  options: MatchingOptions,
): MatchingIssue[] {
  const issues: MatchingIssue[] = [];

  if (candidate.overToleranceCents > 0) {
    issues.push(
      createMatchingIssue("PO_OVER_REMAINING", {
        evidence:
          `Invoice ${candidate.overRemainingCents} cents over remaining; ` +
          `${candidate.overToleranceCents} cents beyond tolerance.`,
      }),
    );
  }

  issues.push(...lineIssues(candidate.lineMatches, options));

  return issues;
}

function emptyMatch(method: PurchaseOrderMatch["method"]): PurchaseOrderMatch {
  return {
    matched: false,
    ambiguous: false,
    poId: null,
    poNumber: null,
    method,
    score: 0,
    vendorConsistent: null,
    status: null,
    currency: null,
    billedCents: null,
    remainingCents: null,
    toleranceCents: null,
    overRemainingCents: null,
    overToleranceCents: null,
    withinTolerance: null,
    candidates: [],
    lineMatches: [],
  };
}

function explicitMatch(
  explicitPoNumber: string,
  validation: ValidationResult,
  vendor: VendorMatch,
  dataset: MatchingDataset,
  options: MatchingOptions,
): PurchaseOrderMatchResult {
  const po = dataset.purchaseOrders.find(
    (candidate) => candidate.normalizedPoNumber === explicitPoNumber,
  );

  if (!po) {
    return {
      match: {
        ...emptyMatch("explicit"),
        poNumber: validation.normalized.poNumber,
      },
      issues: [
        createMatchingIssue("PO_NOT_FOUND", {
          message: `No purchase order matched ${validation.normalized.poNumber ?? "the reference"}.`,
        }),
      ],
    };
  }

  const candidate = buildCandidate(po, validation, dataset, options);
  const vendorConsistent =
    vendor.matched && vendor.vendorId !== null
      ? po.vendorId === vendor.vendorId
      : null;
  const issues: MatchingIssue[] = [];

  if (vendorConsistent === false) {
    issues.push(
      createMatchingIssue("PO_VENDOR_MISMATCH", {
        message: `Purchase order ${po.poNumber} belongs to ${candidate.vendorName}, not ${vendor.name ?? "the extracted vendor"}.`,
      }),
    );
  }

  if (po.status !== "open") {
    issues.push(
      createMatchingIssue("PO_CANCELED", {
        message: `Purchase order ${po.poNumber} is ${po.status}.`,
      }),
    );
  }

  if (
    validation.normalized.currency !== null &&
    po.currency !== validation.normalized.currency
  ) {
    issues.push(
      createMatchingIssue("PO_CURRENCY_MISMATCH", {
        message: `Purchase order ${po.poNumber} is in ${po.currency}, not ${validation.normalized.currency}.`,
      }),
    );
  }

  issues.push(...candidateIssues(candidate, options));

  return {
    match: {
      matched: true,
      ambiguous: false,
      poId: po.id,
      poNumber: po.poNumber,
      method: "explicit",
      score: 1,
      vendorConsistent,
      status: po.status,
      currency: po.currency,
      billedCents: candidate.billedCents,
      remainingCents: candidate.remainingCents,
      toleranceCents: candidate.toleranceCents,
      overRemainingCents: candidate.overRemainingCents,
      overToleranceCents: candidate.overToleranceCents,
      withinTolerance: candidate.withinTolerance,
      candidates: [candidate],
      lineMatches: candidate.lineMatches,
    },
    issues,
  };
}

function impliedMatch(
  validation: ValidationResult,
  vendor: VendorMatch,
  dataset: MatchingDataset,
  options: MatchingOptions,
): PurchaseOrderMatchResult {
  if (
    !vendor.matched ||
    vendor.vendorId === null ||
    validation.normalized.invoiceDate === null
  ) {
    return {
      match: emptyMatch("none"),
      issues: [],
    };
  }

  const candidates = dataset.purchaseOrders
    .filter((po) => po.vendorId === vendor.vendorId)
    .filter((po) => po.status === "open")
    .filter(
      (po) =>
        validation.normalized.currency === null ||
        po.currency === validation.normalized.currency,
    )
    .filter((po) => po.issuedAt <= validation.normalized.invoiceDate!)
    .map((po) => buildCandidate(po, validation, dataset, options))
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.poNumber.localeCompare(right.poNumber),
    )
    .slice(0, PO_CANDIDATE_LIMIT);

  if (candidates.length === 0) {
    return {
      match: emptyMatch("implied"),
      issues: [
        createMatchingIssue("PO_NOT_FOUND", {
          message:
            "No open purchase order for this vendor matches the invoice amount and date.",
        }),
      ],
    };
  }

  const top = candidates[0];
  const runnerUp = candidates[1];

  if (!top) {
    return {
      match: emptyMatch("implied"),
      issues: [createMatchingIssue("PO_NOT_FOUND")],
    };
  }

  if (top.score < options.poInferenceMinScore) {
    return {
      match: {
        ...emptyMatch("implied"),
        score: top.score,
        candidates,
      },
      issues: [
        createMatchingIssue("PO_NOT_FOUND", {
          message:
            "No purchase order scored high enough to match this invoice.",
        }),
      ],
    };
  }

  const margin = top.score - (runnerUp?.score ?? 0);

  if (margin < options.poInferenceMinMargin) {
    return {
      match: {
        ...emptyMatch("implied"),
        ambiguous: true,
        score: top.score,
        candidates,
      },
      issues: [
        createMatchingIssue("PO_AMBIGUOUS", {
          evidence: candidates
            .slice(0, 2)
            .map((candidate) => `${candidate.poNumber}: ${candidate.score}`)
            .join(", "),
        }),
      ],
    };
  }

  return {
    match: {
      matched: true,
      ambiguous: false,
      poId: top.poId,
      poNumber: top.poNumber,
      method: "implied",
      score: top.score,
      vendorConsistent: true,
      status: top.status,
      currency: top.currency,
      billedCents: top.billedCents,
      remainingCents: top.remainingCents,
      toleranceCents: top.toleranceCents,
      overRemainingCents: top.overRemainingCents,
      overToleranceCents: top.overToleranceCents,
      withinTolerance: top.withinTolerance,
      candidates,
      lineMatches: top.lineMatches,
    },
    issues: candidateIssues(top, options),
  };
}

export function matchPurchaseOrder(
  validation: ValidationResult,
  vendor: VendorMatch,
  dataset: MatchingDataset,
  options: MatchingOptions = MATCHING_OPTIONS,
): PurchaseOrderMatchResult {
  const explicitPoNumber = validation.normalized.normalizedPoNumber;

  if (explicitPoNumber !== null) {
    return explicitMatch(
      explicitPoNumber,
      validation,
      vendor,
      dataset,
      options,
    );
  }

  return impliedMatch(validation, vendor, dataset, options);
}
