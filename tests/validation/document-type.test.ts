import { describe, expect, it } from "vitest";

import {
  buildValidationInput,
  inputFromRaw,
  rawFromSample,
} from "../fixtures/extraction";
import { validateExtraction } from "../../lib/validation/validate";

const TODAY = "2026-11-27";

function validate(raw = rawFromSample("happy")) {
  return validateExtraction(inputFromRaw(raw), { today: TODAY });
}

describe("document type", () => {
  it("passes an invoice", () => {
    const result = validate();

    expect(
      result.issues.some((issue) => issue.code === "DOCUMENT_NOT_INVOICE"),
    ).toBe(false);
    expect(result.rejectRecommended).toBe(false);
  });

  it("rejects a credit note", () => {
    const raw = rawFromSample("happy");
    raw.documentType.value = "credit_note";

    const result = validate(raw);

    expect(
      result.issues.some((issue) => issue.code === "DOCUMENT_NOT_INVOICE"),
    ).toBe(true);
    expect(result.rejectRecommended).toBe(true);
    expect(result.reviewRequired).toBe(true);
  });

  it("rejects a statement and an unknown document type", () => {
    for (const documentType of ["statement", "other"] as const) {
      const raw = rawFromSample("happy");
      raw.documentType.value = documentType;

      expect(
        validate(raw).issues.some(
          (issue) => issue.code === "DOCUMENT_NOT_INVOICE",
        ),
      ).toBe(true);
    }
  });

  it("keeps the happy sample valid as an invoice", () => {
    expect(validate(buildValidationInput("happy").raw).issues).toEqual([]);
  });
});
