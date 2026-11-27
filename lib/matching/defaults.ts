import type { MatchingOptions } from "./types";

export const VENDOR_CANDIDATE_LIMIT = 5;
export const PO_CANDIDATE_LIMIT = 5;
export const LINE_MATCH_MIN_SCORE = 0.65;
export const LINE_BUNDLE_MAX_LINES = 3;
export const BUNDLE_AMOUNT_TOLERANCE_CENTS = 5;

export const MATCHING_OPTIONS: MatchingOptions = {
  vendorMatchMinScore: 0.82,
  vendorAmbiguityMargin: 0.08,
  poInferenceMinScore: 0.88,
  poInferenceMinMargin: 0.08,
  poAmountTolerancePct: 0.02,
  poAmountToleranceMinCents: 10_000,
  lineMatchMinScore: LINE_MATCH_MIN_SCORE,
  linePriceTolerancePct: 0.05,
};
