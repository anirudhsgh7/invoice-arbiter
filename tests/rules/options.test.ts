import { describe, expect, it } from "vitest";

import { MATCHING_OPTIONS } from "../../lib/matching/defaults";
import { DEFAULT_RULE_SETTINGS } from "../../lib/rules/defaults";
import {
  toDecisionOptions,
  toMatchingOptions,
  toPurchaseOrderToleranceOptions,
  toValidationOptions,
} from "../../lib/rules/options";
import type { RuleSettings } from "../../lib/rules/types";

const CUSTOM: RuleSettings = {
  ...DEFAULT_RULE_SETTINGS,
  poAmountTolerancePct: 0.03,
  poAmountToleranceMinCents: 25_000,
  linePriceTolerancePct: 0.04,
  arithmeticToleranceCents: 10,
  vendorMatchMinScore: 0.9,
  vendorAmbiguityMargin: 0.1,
  poInferenceMinScore: 0.95,
  poInferenceMinMargin: 0.12,
  autoApproveMinConfidence: 0.9,
  duplicateWindowDays: 30,
};

describe("rule option mapping", () => {
  it("maps matching controls and preserves non-editable constants", () => {
    const options = toMatchingOptions(CUSTOM);

    expect(options).toMatchObject({
      vendorMatchMinScore: 0.9,
      vendorAmbiguityMargin: 0.1,
      poInferenceMinScore: 0.95,
      poInferenceMinMargin: 0.12,
      poAmountTolerancePct: 0.03,
      poAmountToleranceMinCents: 25_000,
      linePriceTolerancePct: 0.04,
      lineMatchMinScore: MATCHING_OPTIONS.lineMatchMinScore,
    });
  });

  it("maps decision and validation options", () => {
    expect(toDecisionOptions(CUSTOM)).toEqual({
      autoApproveMinConfidence: 0.9,
      duplicateWindowDays: 30,
    });
    expect(toValidationOptions(CUSTOM)).toEqual({
      arithmeticToleranceCents: 10,
    });
  });

  it("maps procurement tolerance options", () => {
    expect(toPurchaseOrderToleranceOptions(CUSTOM)).toEqual({
      poAmountTolerancePct: 0.03,
      poAmountToleranceMinCents: 25_000,
    });
  });

  it("uses the same defaults as the built-in settings", () => {
    expect(toMatchingOptions(DEFAULT_RULE_SETTINGS)).toEqual(
      MATCHING_OPTIONS,
    );
  });
});
