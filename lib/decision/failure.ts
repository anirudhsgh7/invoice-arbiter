import { PipelineError } from "../pipeline/errors";
import {
  DEFAULT_DECISION_OPTIONS,
  REASON_DEFINITIONS,
} from "./codes";
import { buildNextAction } from "./rationale";
import type {
  DecisionOptions,
  DecisionReason,
  DecisionResult,
  DuplicateCheck,
} from "./types";

export function emptyDuplicateCheck(): DuplicateCheck {
  return {
    found: false,
    type: null,
    originalRunId: null,
    originalInvoiceNumber: null,
    originalFileName: null,
    evidence: null,
  };
}

export type ProcessingErrorDecisionInput = {
  error: PipelineError;
  stageLabel: string | null;
  duplicate?: DuplicateCheck;
  options?: DecisionOptions;
};

export function buildProcessingErrorDecision(
  input: ProcessingErrorDecisionInput,
): DecisionResult {
  const definition = REASON_DEFINITIONS.PROCESSING_ERROR;
  const stage = input.stageLabel?.trim() || "processing";
  const reason: DecisionReason = {
    code: "PROCESSING_ERROR",
    severity: definition.severity,
    impact: definition.impact,
    message: `Processing failed during ${stage}: ${input.error.message}`,
    evidence: input.error.code,
    source: "decision",
  };
  const reasons = [reason];

  return {
    version: 1,
    status: "needs_review",
    confidence: 0,
    reasons,
    duplicate: input.duplicate ?? emptyDuplicateCheck(),
    nextAction: buildNextAction("needs_review", reasons),
    rationale:
      "The invoice could not be processed to a decision, so it was routed to human review.",
    scores: {
      extractionQuality: 0,
      vendorScore: 0,
      poScore: 0,
      arithmeticScore: 0,
    },
    options: input.options ?? DEFAULT_DECISION_OPTIONS,
  };
}
