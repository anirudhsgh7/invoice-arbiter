import { AUTO_APPROVE_MIN_CONFIDENCE } from "./codes";
import type {
  DecisionExplanation,
  DecisionInput,
  DecisionScores,
} from "./types";

function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(1, Math.max(0, value));
}

function round3(value: number): number {
  return Math.round(clamp01(value) * 1000) / 1000;
}

function arithmeticScore(input: DecisionInput): number {
  if (
    input.validation.issues.some(
      (issue) => issue.code === "ARITHMETIC_MISMATCH",
    )
  ) {
    return 0;
  }

  if (
    input.validation.issues.some(
      (issue) =>
        issue.code === "ARITHMETIC_UNVERIFIED" ||
        issue.code === "TAX_MODE_UNKNOWN",
    )
  ) {
    return 0.5;
  }

  return 1;
}

export function computeDecisionConfidence(
  input: DecisionInput,
): DecisionExplanation {
  const extractionQuality = clamp01(
    input.validation.extractionQuality,
  );
  const vendorScore = input.matching.vendor.matched
    ? clamp01(input.matching.vendor.score)
    : 0;
  const poScore = input.matching.purchaseOrder.matched
    ? clamp01(input.matching.purchaseOrder.score)
    : input.matching.purchaseOrder.ambiguous
      ? clamp01(
          input.matching.purchaseOrder.candidates[0]?.score ?? 0,
        )
      : 0;
  const arithmetic = arithmeticScore(input);
  const rawConfidence = clamp01(
    0.35 * extractionQuality +
      0.25 * vendorScore +
      0.3 * poScore +
      0.1 * arithmetic,
  );
  const scores: DecisionScores = {
    extractionQuality: round3(extractionQuality),
    vendorScore: round3(vendorScore),
    poScore: round3(poScore),
    arithmeticScore: round3(arithmetic),
  };

  return {
    rawConfidence,
    roundedConfidence: round3(rawConfidence),
    scores,
  };
}

export function isLowConfidence(
  rawConfidence: number,
  threshold = AUTO_APPROVE_MIN_CONFIDENCE,
): boolean {
  return rawConfidence < threshold;
}
