import { describe, expect, it } from "vitest";

import {
  buildValidationInput,
  inputFromRaw,
  rawFromSample,
} from "../fixtures/extraction";
import type { ValidationResult } from "../../lib/validation/types";
import { validateExtraction } from "../../lib/validation/validate";

const TODAY = "2026-11-27";

function validate(input = buildValidationInput("happy")): ValidationResult {
  return validateExtraction(input, { today: TODAY });
}

function assertScoresInRange(result: ValidationResult): void {
  for (const score of [
    result.coverage,
    result.confidenceScore,
    result.evidenceCoverage,
    result.extractionQuality,
  ]) {
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  }
}

describe("coverage and extraction quality", () => {
  it("scores the happy path at full coverage", () => {
    const result = validate();

    expect(result.coverage).toBe(1);
    expect(result.confidenceScore).toBeCloseTo(0.98, 2);
    expect(result.evidenceCoverage).toBe(1);
    expect(result.extractionQuality).toBeGreaterThan(0.9);
    assertScoresInRange(result);
  });

  it("penalizes the scan for its missing invoice number", () => {
    const result = validate(buildValidationInput("missing-number-scan"));

    expect(result.coverage).toBe(0.857);
    expect(result.evidenceCoverage).toBe(0.75);
    expect(result.extractionQuality).toBeGreaterThanOrEqual(0.8);
    expect(result.extractionQuality).toBeLessThan(1);
    expect(result.summary.errors).toBe(1);
    assertScoresInRange(result);
  });

  it("scores a heavily incomplete extraction low", () => {
    const raw = rawFromSample("happy");
    raw.vendorName.value = null;
    raw.invoiceNumber.value = null;
    raw.invoiceDate.value = null;
    raw.total.value = null;
    raw.lineItems = [];

    const result = validate(inputFromRaw(raw));

    expect(result.coverage).toBeLessThan(0.5);
    expect(result.extractionQuality).toBeLessThan(0.5);
    expect(result.reviewRequired).toBe(true);
    assertScoresInRange(result);
  });

  it("keeps all five catalog samples within the quality floor", () => {
    for (const id of [
      "happy",
      "missing-number-scan",
      "duplicate",
      "split-overrun",
      "ambiguous-po",
    ] as const) {
      const result = validate(buildValidationInput(id));
      expect(result.extractionQuality).toBeGreaterThanOrEqual(0.8);
      assertScoresInRange(result);
    }
  });
});
