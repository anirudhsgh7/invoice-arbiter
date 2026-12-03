import { describe, expect, it } from "vitest";

import {
  parseExtraction,
  parseMoneyToCents,
} from "../../lib/pipeline/parse";
import { rawFromSample } from "../fixtures/extraction";

describe("money parsing", () => {
  it("accepts Indian rupee markers and grouping", () => {
    expect(parseMoneyToCents("₹1,23,456.00")).toBe(12_345_600);
    expect(parseMoneyToCents("Rs. 1,23,456")).toBe(12_345_600);
    expect(parseMoneyToCents("rs 123456.00")).toBe(12_345_600);
    expect(parseMoneyToCents("INR 123456.00")).toBe(12_345_600);
    expect(parseMoneyToCents("inr 1,23,456.50")).toBe(12_345_650);
    expect(parseMoneyToCents("1,23,456.50")).toBe(12_345_650);
    expect(parseMoneyToCents(" 472000.00 ")).toBe(47_200_000);
    expect(parseMoneyToCents("0.00")).toBe(0);
  });

  it("rejects negative, malformed, and unsafe amounts", () => {
    expect(parseMoneyToCents("-₹5.00")).toBeNull();
    expect(parseMoneyToCents("₹1.2.3")).toBeNull();
    expect(parseMoneyToCents("₹")).toBeNull();
    expect(parseMoneyToCents("not an amount")).toBeNull();
    expect(parseMoneyToCents("₹1,23,456.789")).toBeNull();
    expect(parseMoneyToCents(null)).toBeNull();
  });
});

describe("currency inference", () => {
  it("keeps a printed ISO currency code", () => {
    const raw = rawFromSample("happy");
    const result = parseExtraction(raw);

    expect(result.currency).toBe("INR");
    expect(result.warnings).not.toContain(
      "Currency code was not printed; inferred INR from rupee amounts.",
    );
  });

  it("infers INR from rupee evidence when the code is absent", () => {
    const raw = rawFromSample("happy");
    raw.currency = { value: null, confidence: 0.4, evidence: "" };
    raw.total.evidence = "Total ₹4,72,000.00";

    const result = parseExtraction(raw);

    expect(result.currency).toBe("INR");
    expect(result.warnings).toContain(
      "Currency code was not printed; inferred INR from rupee amounts.",
    );
  });

  it("does not guess INR when no currency evidence exists", () => {
    const raw = rawFromSample("happy");
    raw.currency = { value: null, confidence: 0.4, evidence: "" };

    const result = parseExtraction(raw);

    expect(result.currency).toBeNull();
  });
});
