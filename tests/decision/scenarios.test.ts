import { describe, expect, it } from "vitest";

import { decideInvoice } from "../../lib/decision/decision";
import { decideSample } from "../fixtures/decision";

describe("decision scenarios", () => {
  it("auto-approves HAPPY", () => {
    const { decision } = decideSample("happy");

    expect(decision.status).toBe("auto_approved");
    expect(decision.reasons).toHaveLength(1);
    expect(decision.reasons[0]?.code).toBe("ALL_CHECKS_PASSED");
    expect(decision.reasons[0]?.impact).toBe("none");
    expect(decision.duplicate.found).toBe(false);
    expect(decision.confidence).toBeGreaterThanOrEqual(0.85);
    expect(decision.nextAction).toBe("Queued for payment.");
  });

  it("sends the missing-number scan to review", () => {
    const { decision } = decideSample("missing-number-scan");

    expect(decision.status).toBe("needs_review");
    expect(decision.reasons.map((reason) => reason.code)).toContain(
      "MISSING_INVOICE_NUMBER",
    );
    expect(decision.reasons.some((reason) => reason.impact === "reject")).toBe(
      false,
    );
    expect(decision.nextAction).toBe(
      "Request the missing invoice information from the vendor.",
    );
  });

  it("rejects the duplicate and links the seeded original", () => {
    const { decision, previousRuns } = decideSample("duplicate");
    const original = previousRuns.find(
      (run) =>
        run.invoiceNumber === "BL-8841" &&
        run.decision === "auto_approved",
    );

    expect(original).toBeDefined();
    expect(decision.status).toBe("rejected");
    expect(decision.reasons.map((reason) => reason.code)).toContain(
      "DUPLICATE_INVOICE_NUMBER",
    );
    expect(decision.duplicate.originalRunId).toBe(original?.id);
    expect(decision.nextAction).toBe(
      "Do not pay. This is a duplicate submission.",
    );
    expect(decision.rationale).toMatch(/duplicates an earlier run/i);
  });

  it("sends the split overrun to review", () => {
    const { decision } = decideSample("split-overrun");

    expect(decision.status).toBe("needs_review");
    expect(decision.reasons.map((reason) => reason.code)).toContain(
      "PO_OVER_REMAINING",
    );
    expect(decision.reasons.some((reason) => reason.impact === "reject")).toBe(
      false,
    );
    expect(decision.nextAction).toBe(
      "Review the PO remaining balance or split the invoice.",
    );
  });

  it("sends the ambiguous PO to review", () => {
    const { decision } = decideSample("ambiguous-po");

    expect(decision.status).toBe("needs_review");
    expect(decision.reasons.map((reason) => reason.code)).toContain(
      "PO_AMBIGUOUS",
    );
    expect(decision.reasons.some((reason) => reason.impact === "reject")).toBe(
      false,
    );
    expect(decision.nextAction).toBe(
      "Confirm the purchase order reference or resolve the candidate ambiguity.",
    );
  });

  it("uses custom auto-approve and duplicate options", () => {
    const sample = decideSample("happy");
    const result = decideInvoice(
      {
        validation: sample.validation,
        matching: sample.matching,
        duplicate: sample.duplicate,
      },
      {
        autoApproveMinConfidence: 1.01,
        duplicateWindowDays: 30,
      },
    );

    expect(result.status).toBe("needs_review");
    expect(result.reasons.map((reason) => reason.code)).toContain(
      "LOW_EXTRACTION_CONFIDENCE",
    );
    expect(result.options).toEqual({
      autoApproveMinConfidence: 1.01,
      duplicateWindowDays: 30,
    });
  });

  it("keeps confidence and rationale present for every scenario", () => {
    for (const id of [
      "happy",
      "missing-number-scan",
      "duplicate",
      "split-overrun",
      "ambiguous-po",
      "price-variance",
      "quantity-mismatch",
      "gst-mismatch",
      "missing-po",
      "closed-po",
    ] as const) {
      const { decision } = decideSample(id);

      expect(decision.confidence).toBeGreaterThanOrEqual(0);
      expect(decision.confidence).toBeLessThanOrEqual(1);
      expect(decision.reasons.length).toBeGreaterThan(0);
      expect(decision.nextAction.length).toBeGreaterThan(0);
      expect(decision.rationale.length).toBeGreaterThan(0);
    }
  });

  it("routes the new edge-case samples to their expected outcomes", () => {
    const cases = [
      {
        id: "price-variance",
        status: "needs_review",
        reason: "LINE_PRICE_VARIANCE",
      },
      {
        id: "quantity-mismatch",
        status: "needs_review",
        reason: "LINE_QTY_EXCEEDED",
      },
      {
        id: "gst-mismatch",
        status: "needs_review",
        reason: "ARITHMETIC_MISMATCH",
      },
      {
        id: "missing-po",
        status: "needs_review",
        reason: "PO_NOT_FOUND",
      },
      {
        id: "closed-po",
        status: "rejected",
        reason: "PO_CANCELED",
      },
    ] as const;

    for (const testCase of cases) {
      const { decision } = decideSample(testCase.id);

      expect(decision.status).toBe(testCase.status);
      expect(decision.reasons.map((reason) => reason.code)).toContain(
        testCase.reason,
      );
    }
  });
});
