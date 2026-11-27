import type { ValidationResult } from "../validation/types";

export type MatchingVendor = {
  id: string;
  name: string;
  normalizedName: string;
  aliases: string[];
  status: "approved" | "pending" | "blocked";
};

export type MatchingPoLine = {
  id: string;
  poId: string;
  lineNumber: number;
  description: string;
  quantityMilli: number;
  unitPriceCents: number;
  amountCents: number;
};

export type MatchingPurchaseOrder = {
  id: string;
  poNumber: string;
  normalizedPoNumber: string;
  vendorId: string;
  totalCents: number;
  currency: string;
  issuedAt: string;
  status: "open" | "closed" | "canceled";
  lineItems: MatchingPoLine[];
};

export type MatchingDataset = {
  vendors: MatchingVendor[];
  purchaseOrders: MatchingPurchaseOrder[];
  billedByPoId: Record<string, number>;
};

export type VendorCandidate = {
  vendorId: string;
  name: string;
  normalizedName: string;
  status: "approved" | "pending" | "blocked";
  score: number;
  method: "exact_name" | "exact_alias" | "fuzzy";
};

export type VendorMatch = {
  matched: boolean;
  ambiguous: boolean;
  vendorId: string | null;
  name: string | null;
  normalizedName: string | null;
  status: "approved" | "pending" | "blocked" | null;
  score: number;
  method: "exact_name" | "exact_alias" | "fuzzy" | "none";
  candidates: VendorCandidate[];
};

export type InvoiceLineMatch = {
  invoiceLineIndex: number;
  poLineIds: string[];
  poLineNumbers: number[];
  score: number;
  method: "single" | "bundled" | "none";
  descriptionScore: number;
  quantityScore: number;
  priceScore: number;
  amountScore: number;
  quantityDeltaMilli: number | null;
  priceVariancePct: number | null;
  amountDeltaCents: number | null;
};

export type PoCandidate = {
  poId: string;
  poNumber: string;
  vendorId: string;
  vendorName: string;
  status: "open" | "closed" | "canceled";
  currency: string;
  score: number;
  amountScore: number;
  dateScore: number;
  lineScore: number;
  billedCents: number;
  remainingCents: number;
  toleranceCents: number;
  overRemainingCents: number;
  overToleranceCents: number;
  withinTolerance: boolean;
  lineMatches: InvoiceLineMatch[];
};

export type PurchaseOrderMatch = {
  matched: boolean;
  ambiguous: boolean;
  poId: string | null;
  poNumber: string | null;
  method: "explicit" | "implied" | "none";
  score: number;
  vendorConsistent: boolean | null;
  status: "open" | "closed" | "canceled" | null;
  currency: string | null;
  billedCents: number | null;
  remainingCents: number | null;
  toleranceCents: number | null;
  overRemainingCents: number | null;
  overToleranceCents: number | null;
  withinTolerance: boolean | null;
  candidates: PoCandidate[];
  lineMatches: InvoiceLineMatch[];
};

export type MatchingIssueCode =
  | "VENDOR_UNKNOWN"
  | "VENDOR_AMBIGUOUS"
  | "VENDOR_PENDING"
  | "VENDOR_BLOCKED"
  | "PO_NOT_FOUND"
  | "PO_VENDOR_MISMATCH"
  | "PO_AMBIGUOUS"
  | "PO_CANCELED"
  | "PO_OVER_REMAINING"
  | "PO_CURRENCY_MISMATCH"
  | "LINE_ITEM_UNMATCHED"
  | "LINE_PRICE_VARIANCE"
  | "LINE_QTY_EXCEEDED";

export type MatchingIssue = {
  code: MatchingIssueCode;
  severity: "warning" | "error";
  decision: "review" | "reject";
  message: string;
  evidence?: string;
};

export type MatchingOptions = {
  vendorMatchMinScore: number;
  vendorAmbiguityMargin: number;
  poInferenceMinScore: number;
  poInferenceMinMargin: number;
  poAmountTolerancePct: number;
  poAmountToleranceMinCents: number;
  lineMatchMinScore: number;
  linePriceTolerancePct: number;
};

export type MatchingResult = {
  version: 1;
  vendor: VendorMatch;
  purchaseOrder: PurchaseOrderMatch;
  issues: MatchingIssue[];
  reviewRequired: boolean;
  rejectRecommended: boolean;
  summary: {
    vendorCandidates: number;
    poCandidates: number;
    matchedLines: number;
    unmatchedLines: number;
  };
  options: MatchingOptions;
};

export type MatchingInput = {
  validation: ValidationResult;
  dataset: MatchingDataset;
};
