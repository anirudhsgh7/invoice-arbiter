import type { RuleSettings, RuleSnapshot } from "./types";

export const RULES_SETTING_KEY = "rules";
export const RULES_SETTINGS_SCHEMA_VERSION = 1;
export const DEFAULT_RULES_VERSION = 1;

export const DEFAULT_RULE_SETTINGS: RuleSettings = {
  schemaVersion: RULES_SETTINGS_SCHEMA_VERSION,

  poAmountTolerancePct: 0.02,
  poAmountToleranceMinCents: 1_000_000,
  linePriceTolerancePct: 0.05,
  arithmeticToleranceCents: 5,

  vendorMatchMinScore: 0.82,
  vendorAmbiguityMargin: 0.08,
  poInferenceMinScore: 0.88,
  poInferenceMinMargin: 0.08,

  autoApproveMinConfidence: 0.85,
  duplicateWindowDays: 365,
};

export function defaultRuleSnapshot(): RuleSnapshot {
  return {
    version: DEFAULT_RULES_VERSION,
    source: "defaults",
    savedAt: null,
    settings: { ...DEFAULT_RULE_SETTINGS },
  };
}
