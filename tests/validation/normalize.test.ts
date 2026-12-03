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
    expect(normalizeVendorName("Sundara Industrial Supplies Pvt. Ltd.")).toBe(
      "sundara industrial supplies",
    );
    expect(normalizeVendorName("Brightline Office Solutions Pvt. Ltd.")).toBe(
      "brightline office solutions",
    );
    expect(normalizeVendorName("The Brightline Office Solutions Company")).toBe(
      "brightline office solutions",
    );
    expect(normalizeVendorName("Verdant Packaging LLP")).toBe(
      "verdant packaging",
    );
  });

  it("normalizes ampersands and leaves service names intact", () => {
    expect(normalizeVendorName("Meghdoot Print & Mail Pvt. Ltd.")).toBe(
      "meghdoot print and mail",
    );
    expect(normalizeVendorName("Cascade Facility Services Pvt. Ltd.")).toBe(
      "cascade facility services",
    );
    expect(normalizeVendorName("Meridian Industrial Supply Pvt. Ltd.")).toBe(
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
    expect(compactReference("SIS-2026-0417")).toBe("sis20260417");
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
    expect(normalizeCurrencyCode("eur")).toBe("EUR");
    expect(normalizeCurrencyCode(" EUR ")).toBe("EUR");
    expect(normalizeCurrencyCode("inr")).toBe("INR");
    expect(normalizeCurrencyCode(" INR ")).toBe("INR");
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
