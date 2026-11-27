import { describe, expect, it } from "vitest";

import { computeDecisionConfidence } from "../../lib/decision/confidence";
import { decideInvoice } from "../../lib/decision/decision";
import type { ValidationIssue } from "../../lib/validation/types";
import { decideSample } from "../fixtures/decision";

function confidenceFor(id: Parameters<typeof decideSample>[0]) {
  const sample = decideSample(id);

  return {
    ...sample,
    explanation: computeDecisionConfidence({
      validation: sample.validation,
      matching: sample.matching,
      duplicate: sample.duplicate,
    }),
  };
}

describe("decision confidence", () => {
  it("computes the weighted formula for HAPPY", () => {
    const result = confidenceFor("happy");

    expect(result.explanation.scores.extractionQuality).toBeCloseTo(
      0.994,
      3,
    );
    expect(result.explanation.scores.vendorScore).toBe(1);
    expect(result.explanation.scores.poScore).toBe(1);
    expect(result.explanation.scores.arithmeticScore).toBe(1);
    expect(result.explanation.roundedConfidence).toBeCloseTo(0.998, 3);
    expect(result.decision.confidence).toBe(
      result.explanation.roundedConfidence,
    );
  });

  it("computes confidence for E1, E3, and E4", () => {
    expect(confidenceFor("missing-number-scan").explanation.roundedConfidence).toBe(
      0.956,
    );
    expect(confidenceFor("split-overrun").explanation.roundedConfidence).toBe(
      0.998,
    );
    expect(confidenceFor("ambiguous-po").explanation.roundedConfidence).toBe(
      0.988,
    );
  });

  it("uses 0.5 arithmetic consistency when arithmetic is unverified", () => {
    const sample = decideSample("happy");
    const issue: ValidationIssue = {
      code: "ARITHMETIC_UNVERIFIED",
      severity: "warning",
      decision: "review",
      checkCode: "total_arithmetic",
      message: "Arithmetic could not be verified.",
    };
    sample.validation.issues.push(issue);

    const explanation = computeDecisionConfidence({
      validation: sample.validation,
      matching: sample.matching,
      duplicate: sample.duplicate,
    });

    expect(explanation.scores.arithmeticScore).toBe(0.5);
  });

  it("adds LOW_EXTRACTION_CONFIDENCE below 0.85", () => {
    const sample = decideSample("happy");
    sample.validation.extractionQuality = 0.5;

    const decision = decideInvoice({
      validation: sample.validation,
      matching: sample.matching,
      duplicate: sample.duplicate,
    });

    expect(decision.confidence).toBeLessThan(0.85);
    expect(decision.status).toBe("needs_review");
    expect(decision.reasons.map((reason) => reason.code)).toContain(
      "LOW_EXTRACTION_CONFIDENCE",
    );
    expect(decision.nextAction).toBe(
      "Review the extracted fields for accuracy.",
    );
  });

  it("allows exactly 0.85 when the unrounded value reaches the threshold", () => {
    const sample = decideSample("happy");
    sample.validation.extractionQuality = 0.5714285715;

    const explanation = computeDecisionConfidence({
      validation: sample.validation,
      matching: sample.matching,
      duplicate: sample.duplicate,
    });
    const decision = decideInvoice({
      validation: sample.validation,
      matching: sample.matching,
      duplicate: sample.duplicate,
    });

    expect(explanation.rawConfidence).toBeGreaterThanOrEqual(0.85);
    expect(explanation.roundedConfidence).toBe(0.85);
    expect(decision.status).toBe("auto_approved");
  });
});
