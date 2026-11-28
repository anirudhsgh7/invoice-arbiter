import { describe, expect, it } from "vitest";

import {
  buildProcessingErrorDecision,
  emptyDuplicateCheck,
} from "../../lib/decision/failure";
import { PipelineError } from "../../lib/pipeline/errors";

function timeoutError() {
  return new PipelineError(
    "EXTRACTION_TIMEOUT",
    504,
    true,
    "The extraction provider did not respond in time.",
  );
}

describe("fail-closed processing decisions", () => {
  it("always routes to human review with zero confidence", () => {
    const decision = buildProcessingErrorDecision({
      error: timeoutError(),
      stageLabel: "extraction",
    });

    expect(decision.status).toBe("needs_review");
    expect(decision.confidence).toBe(0);
    expect(decision.scores).toEqual({
      extractionQuality: 0,
      vendorScore: 0,
      poScore: 0,
      arithmeticScore: 0,
    });
    expect(decision.reasons).toHaveLength(1);
    expect(decision.reasons[0]?.code).toBe("PROCESSING_ERROR");
    expect(decision.reasons[0]?.impact).toBe("review");
    expect(decision.reasons[0]?.severity).toBe("warning");
    expect(decision.reasons[0]?.evidence).toBe("EXTRACTION_TIMEOUT");
    expect(decision.reasons[0]?.message).toContain("extraction");
    expect(decision.nextAction).toBe(
      "Wait a moment, then run the invoice again.",
    );
    expect(decision.rationale).toMatch(/routed to human review/i);
    expect(decision.duplicate.found).toBe(false);
    expect(decision.options).toEqual({
      autoApproveMinConfidence: 0.85,
      duplicateWindowDays: 365,
    });
  });

  it("never emits ALL_CHECKS_PASSED", () => {
    const decision = buildProcessingErrorDecision({
      error: new PipelineError(
        "DATABASE_ERROR",
        500,
        false,
        "The matching dataset could not be read.",
      ),
      stageLabel: "matching",
    });

    expect(
      decision.reasons.some(
        (reason) => reason.code === "ALL_CHECKS_PASSED",
      ),
    ).toBe(false);
  });

  it("uses code-specific next actions", () => {
    const rateLimited = buildProcessingErrorDecision({
      error: new PipelineError(
        "EXTRACTION_RATE_LIMITED",
        429,
        true,
        "The extraction provider is rate limited.",
      ),
      stageLabel: "extraction",
    });
    const auth = buildProcessingErrorDecision({
      error: new PipelineError(
        "EXTRACTION_AUTH_ERROR",
        502,
        false,
        "The extraction provider rejected the credential.",
      ),
      stageLabel: "extraction",
    });

    expect(rateLimited.nextAction).toContain("Wait");
    expect(auth.nextAction).toContain("configuration");
  });

  it("preserves a duplicate summary when one was already found", () => {
    const duplicate = {
      ...emptyDuplicateCheck(),
      found: true as const,
      type: "invoice_number" as const,
      originalRunId: "run-original",
      originalInvoiceNumber: "BL-8841",
      originalFileName: "original.pdf",
    };
    const decision = buildProcessingErrorDecision({
      error: timeoutError(),
      stageLabel: "decision",
      duplicate,
    });

    expect(decision.duplicate).toEqual(duplicate);
  });
});
