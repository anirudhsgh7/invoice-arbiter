import { DEFAULT_RULE_SETTINGS } from "./defaults";
import type { RuleFormValues, RuleSettings } from "./types";

export function ruleSettingsToFormValues(
  settings: RuleSettings,
): RuleFormValues {
  return {
    poAmountTolerancePct: percentValue(
      settings.poAmountTolerancePct,
    ),
    poAmountToleranceMinCents: moneyValue(
      settings.poAmountToleranceMinCents,
    ),
    linePriceTolerancePct: percentValue(
      settings.linePriceTolerancePct,
    ),
    arithmeticToleranceCents: moneyValue(
      settings.arithmeticToleranceCents,
    ),
    vendorMatchMinScore: percentValue(
      settings.vendorMatchMinScore,
    ),
    vendorAmbiguityMargin: percentValue(
      settings.vendorAmbiguityMargin,
    ),
    poInferenceMinScore: percentValue(
      settings.poInferenceMinScore,
    ),
    poInferenceMinMargin: percentValue(
      settings.poInferenceMinMargin,
    ),
    autoApproveMinConfidence: percentValue(
      settings.autoApproveMinConfidence,
    ),
    duplicateWindowDays: String(settings.duplicateWindowDays),
  };
}

export function defaultRuleFormValues(): RuleFormValues {
  return ruleSettingsToFormValues(DEFAULT_RULE_SETTINGS);
}

function percentValue(fraction: number): string {
  return (fraction * 100).toFixed(1);
}

function moneyValue(cents: number): string {
  return (cents / 100).toFixed(2);
}
