import type {
  DecisionOptions,
} from "../decision/types";
import { MATCHING_OPTIONS } from "../matching/defaults";
import type { MatchingOptions } from "../matching/types";
import type { ValidationOptions } from "../validation/types";

import type { RuleSettings } from "./types";

export type PurchaseOrderToleranceOptions = Pick<
  RuleSettings,
  "poAmountTolerancePct" | "poAmountToleranceMinCents"
>;

export function toMatchingOptions(
  settings: RuleSettings,
): MatchingOptions {
  return {
    ...MATCHING_OPTIONS,
    vendorMatchMinScore: settings.vendorMatchMinScore,
    vendorAmbiguityMargin: settings.vendorAmbiguityMargin,
    poInferenceMinScore: settings.poInferenceMinScore,
    poInferenceMinMargin: settings.poInferenceMinMargin,
    poAmountTolerancePct: settings.poAmountTolerancePct,
    poAmountToleranceMinCents:
      settings.poAmountToleranceMinCents,
    linePriceTolerancePct: settings.linePriceTolerancePct,
  };
}

export function toDecisionOptions(
  settings: RuleSettings,
): DecisionOptions {
  return {
    autoApproveMinConfidence: settings.autoApproveMinConfidence,
    duplicateWindowDays: settings.duplicateWindowDays,
  };
}

export function toValidationOptions(
  settings: RuleSettings,
): Pick<ValidationOptions, "arithmeticToleranceCents"> {
  return {
    arithmeticToleranceCents: settings.arithmeticToleranceCents,
  };
}

export function toPurchaseOrderToleranceOptions(
  settings: RuleSettings,
): PurchaseOrderToleranceOptions {
  return {
    poAmountTolerancePct: settings.poAmountTolerancePct,
    poAmountToleranceMinCents:
      settings.poAmountToleranceMinCents,
  };
}
