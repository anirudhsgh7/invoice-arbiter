import { describe, expect, it } from "vitest";

import {
  buildValidationInput,
  inputFromRaw,
  rawFromSample,
} from "../fixtures/extraction";
import {
  buildMatchingDataset,
  poIdFor,
} from "../fixtures/matching";
import { matchInvoiceLines } from "../../lib/matching/lines";
import { matchInvoice } from "../../lib/matching/match";
import type { NormalizedLineItem } from "../../lib/validation/types";
import { validateExtraction } from "../../lib/validation/validate";

const TODAY = "2026-11-27";

function poLinesFor(key: string) {
  const po = buildMatchingDataset().purchaseOrders.find(
    (candidate) => candidate.id === poIdFor(key),
  );

  expect(po).toBeDefined();
  return po?.lineItems ?? [];
}

function matchSample(id: Parameters<typeof buildValidationInput>[0]) {
  const validation = validateExtraction(buildValidationInput(id), {
    today: TODAY,
  });

  return matchInvoice({
    validation,
    dataset: buildMatchingDataset(),
  });
}

describe("line matching", () => {
  it("matches the happy-path lines one to one", () => {
    const validation = validateExtraction(buildValidationInput("happy"), {
      today: TODAY,
    });
    const result = matchInvoiceLines(
      validation.normalized.lineItems,
      poLinesFor("po-1042"),
    );

    expect(result.matches).toHaveLength(2);
    expect(result.matches.every((match) => match.method === "single")).toBe(
      true,
    );
    expect(result.matchedCount).toBe(2);
    expect(result.unmatchedCount).toBe(0);
    expect(result.lineScore).toBeGreaterThan(0.99);
  });

  it("matches E3 at exactly 5% price variance without a variance issue", () => {
    const result = matchSample("split-overrun");
    const line = result.purchaseOrder.lineMatches[0];

    expect(line?.method).toBe("single");
    expect(line?.priceVariancePct).toBeCloseTo(0.05, 4);
    expect(result.issues.map((issue) => issue.code)).not.toContain(
      "LINE_PRICE_VARIANCE",
    );
  });

  it("flags a 6% price variance", () => {
    const raw = rawFromSample("split-overrun");
    const line = raw.lineItems[0];
    expect(line).toBeDefined();
    if (line) {
      line.unitPrice = "636000.00";
      line.amount = "636000.00";
    }
    raw.subtotal.value = "636000.00";
    raw.tax.value = "0.00";
    raw.total.value = "636000.00";

    const validation = validateExtraction(inputFromRaw(raw), {
      today: TODAY,
    });
    const result = matchInvoice({
      validation,
      dataset: buildMatchingDataset(),
    });

    expect(result.issues.map((issue) => issue.code)).toContain(
      "LINE_PRICE_VARIANCE",
    );
  });

  it("flags a quantity above the PO quantity", () => {
    const raw = rawFromSample("split-overrun");
    const line = raw.lineItems[0];
    expect(line).toBeDefined();
    if (line) {
      line.quantity = "2";
      line.unitPrice = "315000.00";
      line.amount = "630000.00";
    }
    raw.subtotal.value = "630000.00";
    raw.tax.value = "0.00";
    raw.total.value = "630000.00";

    const validation = validateExtraction(inputFromRaw(raw), {
      today: TODAY,
    });
    const result = matchInvoice({
      validation,
      dataset: buildMatchingDataset(),
    });

    expect(result.issues.map((issue) => issue.code)).toContain(
      "LINE_QTY_EXCEEDED",
    );
  });

  it("flags an unmatched invoice line", () => {
    const raw = rawFromSample("happy");
    raw.lineItems = [
      {
        description: "Unrelated consulting service",
        quantity: "1",
        unitPrice: "1000.00",
        amount: "1000.00",
        confidence: 0.98,
        evidence: "line",
      },
    ];
    raw.subtotal.value = "1000.00";
    raw.tax.value = "0.00";
    raw.shipping.value = "0.00";
    raw.total.value = "1000.00";
    raw.taxMode.value = "included";

    const validation = validateExtraction(inputFromRaw(raw), {
      today: TODAY,
    });
    const result = matchInvoice({
      validation,
      dataset: buildMatchingDataset(),
    });

    expect(result.issues.map((issue) => issue.code)).toContain(
      "LINE_ITEM_UNMATCHED",
    );
  });

  it("matches a bundled invoice line to two PO lines", () => {
    const invoiceLine: NormalizedLineItem = {
      description: "Shelving units and storage bins",
      quantity: "60",
      quantityMilli: 60_000,
      unitPriceCents: 666_667,
      amountCents: 40_000_000,
      confidence: 0.98,
      evidence: "bundle",
    };

    const result = matchInvoiceLines(
      [invoiceLine],
      poLinesFor("po-1042"),
    );

    expect(result.matches[0]?.method).toBe("bundled");
    expect(result.matches[0]?.poLineNumbers).toEqual([1, 2]);
    expect(result.matches[0]?.amountDeltaCents).toBe(0);
  });

  it("rejects a bundle whose amount differs by more than 5 cents", () => {
    const invoiceLine: NormalizedLineItem = {
      description: "Shelving units and storage bins",
      quantity: "60",
      quantityMilli: 60_000,
      unitPriceCents: 666_667,
      amountCents: 40_000_006,
      confidence: 0.98,
      evidence: "bundle",
    };

    const result = matchInvoiceLines(
      [invoiceLine],
      poLinesFor("po-1042"),
    );

    expect(result.matches[0]?.method).toBe("none");
  });
});
