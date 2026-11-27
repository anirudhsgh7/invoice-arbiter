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

function codes(input: ValidationInput): string[] {
  return validate(input).issues.map((issue) => issue.code);
}

describe("required fields", () => {
  it("passes the happy path with no validation issues", () => {
    const result = validate(buildValidationInput("happy"));

    expect(result.issues).toEqual([]);
    expect(result.reviewRequired).toBe(false);
    expect(result.rejectRecommended).toBe(false);
  });

  it("flags the scanned invoice for a missing invoice number", () => {
    const result = validate(buildValidationInput("missing-number-scan"));

    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]?.code).toBe("MISSING_INVOICE_NUMBER");
    expect(result.issues[0]?.severity).toBe("error");
    expect(result.issues[0]?.decision).toBe("review");
    expect(result.reviewRequired).toBe(true);
    expect(result.rejectRecommended).toBe(false);
  });

  it("flags a missing vendor", () => {
    const raw = rawFromSample("happy");
    raw.vendorName.value = null;

    expect(codes(inputFromRaw(raw))).toContain("VENDOR_UNKNOWN");
  });

  it("flags a missing invoice number", () => {
    const raw = rawFromSample("happy");
    raw.invoiceNumber.value = null;

    expect(codes(inputFromRaw(raw))).toContain("MISSING_INVOICE_NUMBER");
  });

  it("flags a missing invoice date", () => {
    const raw = rawFromSample("happy");
    raw.invoiceDate.value = null;

    expect(codes(inputFromRaw(raw))).toContain("MISSING_INVOICE_DATE");
  });

  it("flags a missing total", () => {
    const raw = rawFromSample("happy");
    raw.total.value = null;

    expect(codes(inputFromRaw(raw))).toContain("MISSING_TOTAL");
  });

  it("flags a zero total", () => {
    const raw = rawFromSample("happy");
    raw.total.value = "0.00";

    expect(codes(inputFromRaw(raw))).toContain("INVALID_TOTAL");
  });

  it("flags a missing currency", () => {
    const raw = rawFromSample("happy");
    raw.currency.value = null;

    expect(codes(inputFromRaw(raw))).toContain("MISSING_CURRENCY");
  });

  it("flags an invalid currency", () => {
    const raw = rawFromSample("happy");
    raw.currency.value = "US";

    expect(codes(inputFromRaw(raw))).toContain("INVALID_CURRENCY");
  });

  it("flags missing line items and unverified subtotal arithmetic", () => {
    const raw = rawFromSample("happy");
    raw.lineItems = [];

    const issueCodes = codes(inputFromRaw(raw));

    expect(issueCodes).toContain("LINE_ITEMS_MISSING");
    expect(issueCodes).toContain("ARITHMETIC_UNVERIFIED");
  });

  it("does not flag a missing due date", () => {
    const raw = rawFromSample("happy");
    raw.dueDate.value = null;

    const result = validate(inputFromRaw(raw));

    expect(result.issues).toEqual([]);
  });

  it("flags a malformed due date", () => {
    const raw = rawFromSample("happy");
    raw.dueDate.value = "not-a-date";

    expect(codes(inputFromRaw(raw))).toContain("INVALID_DUE_DATE");
  });
});
