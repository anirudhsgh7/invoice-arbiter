import { DEFAULT_RULE_SETTINGS } from "../rules/defaults";

import type { MatchingOptions } from "./types";

export const VENDOR_CANDIDATE_LIMIT = 5;
export const PO_CANDIDATE_LIMIT = 5;
export const LINE_MATCH_MIN_SCORE = 0.65;
export const LINE_BUNDLE_MAX_LINES = 3;
export const BUNDLE_AMOUNT_TOLERANCE_CENTS = 5;

export const MATCHING_OPTIONS: MatchingOptions = {
  vendorMatchMinScore: DEFAULT_RULE_SETTINGS.vendorMatchMinScore,
  vendorAmbiguityMargin:
    DEFAULT_RULE_SETTINGS.vendorAmbiguityMargin,
  poInferenceMinScore: DEFAULT_RULE_SETTINGS.poInferenceMinScore,
  poInferenceMinMargin:
    DEFAULT_RULE_SETTINGS.poInferenceMinMargin,
  poAmountTolerancePct:
    DEFAULT_RULE_SETTINGS.poAmountTolerancePct,
  poAmountToleranceMinCents:
    DEFAULT_RULE_SETTINGS.poAmountToleranceMinCents,
  lineMatchMinScore: LINE_MATCH_MIN_SCORE,
  linePriceTolerancePct:
    DEFAULT_RULE_SETTINGS.linePriceTolerancePct,
};
