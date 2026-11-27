import { describe, expect, it } from "vitest";

import {
  compactReference,
  formatQuantityMilli,
  normalizeCurrencyCode,
  normalizeInvoiceNumber,
  normalizePoNumber,
  normalizeVendorName,
  parseQuantityToMilli,
} from "../../lib/validation/normalize";

describe("vendor normalization", () => {
  it("strips legal suffixes and normalizes punctuation", () => {
    expect(normalizeVendorName("Northwind Supply Co.")).toBe(
      "northwind supply",
    );
    expect(normalizeVendorName("Brightline Office Co.")).toBe(
      "brightline office",
    );
    expect(normalizeVendorName("The Brightline Office Company")).toBe(
      "brightline office",
    );
  });

  it("normalizes ampersands and leaves service names intact", () => {
    expect(normalizeVendorName("Helios Print & Mail")).toBe(
      "helios print and mail",
    );
    expect(normalizeVendorName("Cascade Facility Services")).toBe(
      "cascade facility services",
    );
    expect(normalizeVendorName("Meridian Industrial Supply")).toBe(
      "meridian industrial supply",
    );
  });

  it("returns null for empty values", () => {
    expect(normalizeVendorName(null)).toBeNull();
    expect(normalizeVendorName("   ")).toBeNull();
  });
});

describe("reference normalization", () => {
  it("canonicalizes invoice-number separators", () => {
    expect(normalizeInvoiceNumber("BL-8841")).toBe("bl-8841");
    expect(normalizeInvoiceNumber("BL 8841")).toBe("bl-8841");
    expect(normalizeInvoiceNumber("BL/8841")).toBe("bl-8841");
    expect(normalizeInvoiceNumber("#8841")).toBe("8841");
  });

  it("keeps compact forms for duplicate comparisons", () => {
    expect(compactReference("BL-8841")).toBe("bl8841");
    expect(compactReference("BL 8841")).toBe("bl8841");
    expect(compactReference("NW-2026-0417")).toBe("nw20260417");
  });

  it("canonicalizes PO references", () => {
    expect(normalizePoNumber("PO-1042")).toBe("po-1042");
    expect(normalizePoNumber("PO 1042")).toBe("po-1042");
    expect(normalizePoNumber("PO/1042")).toBe("po-1042");
    expect(normalizePoNumber(null)).toBeNull();
  });
});

describe("currency normalization", () => {
  it("accepts three-letter codes only", () => {
    expect(normalizeCurrencyCode("usd")).toBe("USD");
    expect(normalizeCurrencyCode(" USD ")).toBe("USD");
    expect(normalizeCurrencyCode("US")).toBeNull();
    expect(normalizeCurrencyCode("US1")).toBeNull();
    expect(normalizeCurrencyCode(null)).toBeNull();
  });
});

describe("quantity normalization", () => {
  it("parses decimal quantities to thousandths", () => {
    expect(parseQuantityToMilli("40")).toBe(40_000);
    expect(parseQuantityToMilli("10,000")).toBe(10_000_000);
    expect(parseQuantityToMilli("1.5")).toBe(1_500);
    expect(parseQuantityToMilli("0")).toBe(0);
  });

  it("rejects negative, excessive, and non-numeric quantities", () => {
    expect(parseQuantityToMilli("-1")).toBeNull();
    expect(parseQuantityToMilli("1.2345")).toBeNull();
    expect(parseQuantityToMilli("abc")).toBeNull();
    expect(parseQuantityToMilli(null)).toBeNull();
  });

  it("formats thousandths without trailing zeros", () => {
    expect(formatQuantityMilli(40_000)).toBe("40");
    expect(formatQuantityMilli(1_500)).toBe("1.5");
    expect(formatQuantityMilli(1_250)).toBe("1.25");
    expect(formatQuantityMilli(null)).toBeNull();
  });
});
