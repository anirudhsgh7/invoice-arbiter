import { describe, expect, it } from "vitest";

import {
  buildValidationInput,
  inputFromRaw,
  rawFromSample,
} from "../fixtures/extraction";
import type { ValidationInput } from "../../lib/validation/types";
import { validateExtraction } from "../../lib/validation/validate";

const TODAY = "2026-11-27";

function validate(input: ValidationInput) {
  return validateExtraction(input, { today: TODAY });
}

function issueCodes(input: ValidationInput): string[] {
  return validate(input).issues.map((issue) => issue.code);
}

function checkStatus(input: ValidationInput, code: string) {
  return validate(input).checks.find((check) => check.code === code)?.status;
}

describe("arithmetic", () => {
  it("passes line, subtotal, and separated-total arithmetic", () => {
    const result = validate(buildValidationInput("happy"));

    expect(result.issues).toEqual([]);
    expect(result.checks.find((check) => check.code === "line_arithmetic")?.status).toBe("pass");
    expect(result.checks.find((check) => check.code === "subtotal_arithmetic")?.status).toBe("pass");
    expect(result.checks.find((check) => check.code === "total_arithmetic")?.status).toBe("pass");
  });

  it("passes included-tax and exempt totals without adding tax", () => {
    expect(validate(buildValidationInput("duplicate")).issues).toEqual([]);
    expect(validate(buildValidationInput("split-overrun")).issues).toEqual([]);
    expect(validate(buildValidationInput("ambiguous-po")).issues).toEqual([]);
  });

  it("passes a total difference of exactly 5 cents", () => {
    const raw = rawFromSample("happy");
    raw.total.value = "472000.05";

    const input = inputFromRaw(raw);

    expect(issueCodes(input)).not.toContain("ARITHMETIC_MISMATCH");
    expect(checkStatus(input, "total_arithmetic")).toBe("pass");
  });

  it("fails a total difference of 6 cents", () => {
    const raw = rawFromSample("happy");
    raw.total.value = "472000.06";

    const input = inputFromRaw(raw);

    expect(issueCodes(input)).toContain("ARITHMETIC_MISMATCH");
    expect(checkStatus(input, "total_arithmetic")).toBe("fail");
  });

  it("passes a line amount difference of exactly 5 cents", () => {
    const raw = rawFromSample("happy");
    const firstLine = raw.lineItems[0];
    expect(firstLine).toBeDefined();
    if (firstLine) firstLine.amount = "240000.05";

    const input = inputFromRaw(raw);

    expect(issueCodes(input)).not.toContain("ARITHMETIC_MISMATCH");
    expect(checkStatus(input, "line_arithmetic")).toBe("pass");
  });

  it("fails a line amount difference of 6 cents", () => {
    const raw = rawFromSample("happy");
    const firstLine = raw.lineItems[0];
    expect(firstLine).toBeDefined();
    if (firstLine) firstLine.amount = "240000.06";

    const input = inputFromRaw(raw);

    expect(issueCodes(input)).toContain("ARITHMETIC_MISMATCH");
    expect(checkStatus(input, "line_arithmetic")).toBe("fail");
  });

  it("derives a missing subtotal from line amounts", () => {
    const raw = rawFromSample("happy");
    raw.subtotal.value = null;

    const result = validate(inputFromRaw(raw));
    const subtotalCheck = result.checks.find(
      (check) => check.code === "subtotal_arithmetic",
    );

    expect(result.normalized.subtotalCents).toBe(40_000_000);
    expect(subtotalCheck?.status).toBe("pass");
    expect(subtotalCheck?.details?.derived).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it("marks separated arithmetic unverified when tax is missing", () => {
    const raw = rawFromSample("happy");
    raw.tax.value = null;

    const issueCodesResult = issueCodes(inputFromRaw(raw));

    expect(issueCodesResult).toContain("ARITHMETIC_UNVERIFIED");
    expect(issueCodesResult).not.toContain("ARITHMETIC_MISMATCH");
  });

  it("flags an exempt invoice with a nonzero tax amount", () => {
    const raw = rawFromSample("split-overrun");
    raw.taxMode.value = "exempt";
    raw.tax.value = "10.00";

    expect(issueCodes(inputFromRaw(raw))).toContain("TAX_MODE_MISMATCH");
  });

  it("flags an unknown tax mode", () => {
    const raw = rawFromSample("happy");
    raw.taxMode.value = "unknown";

    expect(issueCodes(inputFromRaw(raw))).toContain("TAX_MODE_UNKNOWN");
  });

  it("flags invalid line quantities", () => {
    const raw = rawFromSample("happy");
    const firstLine = raw.lineItems[0];
    expect(firstLine).toBeDefined();
    if (firstLine) firstLine.quantity = "0";

    expect(issueCodes(inputFromRaw(raw))).toContain("LINE_QUANTITY_INVALID");
  });
});
