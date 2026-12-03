import { describe, expect, it } from "vitest";

import {
  buildValidationInput,
  inputFromRaw,
  rawFromSample,
} from "../fixtures/extraction";
import {
  buildMatchingDataset,
  cloneDataset,
} from "../fixtures/matching";
import { MATCHING_OPTIONS } from "../../lib/matching/defaults";
import { matchInvoice } from "../../lib/matching/match";
import type { MatchingOptions } from "../../lib/matching/types";
import { validateExtraction } from "../../lib/validation/validate";

const TODAY = "2026-11-27";

function matchSample(
  id: Parameters<typeof buildValidationInput>[0],
  options: MatchingOptions = MATCHING_OPTIONS,
) {
  const validation = validateExtraction(buildValidationInput(id), {
    today: TODAY,
  });

  return matchInvoice(
    {
      validation,
      dataset: buildMatchingDataset(),
    },
    options,
  );
}

function matchRaw(raw = rawFromSample("happy")) {
  const validation = validateExtraction(inputFromRaw(raw), {
    today: TODAY,
  });

  return matchInvoice({
    validation,
    dataset: buildMatchingDataset(),
  });
}

describe("explicit PO matching", () => {
  it("matches HAPPY to PO-1042 with the full remaining balance", () => {
    const result = matchSample("happy");

    expect(result.purchaseOrder.poId).toBe("po-po-1042");
    expect(result.purchaseOrder.poNumber).toBe("PO-1042");
    expect(result.purchaseOrder.method).toBe("explicit");
    expect(result.purchaseOrder.remainingCents).toBe(50_000_000);
    expect(result.purchaseOrder.overRemainingCents).toBe(0);
    expect(result.issues).toEqual([]);
    expect(result.reviewRequired).toBe(false);
  });

  it("matches E1 to PO-2087 without a matching issue", () => {
    const result = matchSample("missing-number-scan");

    expect(result.vendor.vendorId).toBe("vendor-meghdoot");
    expect(result.purchaseOrder.poId).toBe("po-po-2087");
    expect(result.purchaseOrder.remainingCents).toBe(36_000_000);
    expect(result.issues).toEqual([]);
  });

  it("matches E2 to PO-4108 with prior approved spend", () => {
    const result = matchSample("duplicate");

    expect(result.vendor.vendorId).toBe("vendor-brightline");
    expect(result.purchaseOrder.poId).toBe("po-po-4108");
    expect(result.purchaseOrder.billedCents).toBe(12_400_000);
    expect(result.purchaseOrder.remainingCents).toBe(12_600_000);
    expect(result.issues).toEqual([]);
  });

  it("computes E3 cumulative overage and tolerance", () => {
    const result = matchSample("split-overrun");

    expect(result.purchaseOrder.poId).toBe("po-po-3011");
    expect(result.purchaseOrder.billedCents).toBe(60_000_000);
    expect(result.purchaseOrder.remainingCents).toBe(60_000_000);
    expect(result.purchaseOrder.toleranceCents).toBe(2_400_000);
    expect(result.purchaseOrder.overRemainingCents).toBe(3_000_000);
    expect(result.purchaseOrder.overToleranceCents).toBe(600_000);
    expect(result.purchaseOrder.withinTolerance).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain(
      "PO_OVER_REMAINING",
    );
    expect(result.issues.map((issue) => issue.code)).not.toContain(
      "LINE_PRICE_VARIANCE",
    );
    expect(result.reviewRequired).toBe(true);
    expect(result.rejectRecommended).toBe(false);
  });

  it("uses custom PO amount tolerances for E3", () => {
    const wide = matchSample("split-overrun", {
      ...MATCHING_OPTIONS,
      poAmountTolerancePct: 0.03,
    });

    expect(wide.purchaseOrder.toleranceCents).toBe(3_600_000);
    expect(wide.purchaseOrder.overToleranceCents).toBe(0);
    expect(wide.purchaseOrder.withinTolerance).toBe(true);
    expect(wide.issues.map((issue) => issue.code)).not.toContain(
      "PO_OVER_REMAINING",
    );

    const narrow = matchSample("split-overrun", {
      ...MATCHING_OPTIONS,
      poAmountTolerancePct: 0.01,
    });

    expect(narrow.purchaseOrder.toleranceCents).toBe(1_200_000);
    expect(narrow.purchaseOrder.overToleranceCents).toBe(1_800_000);
    expect(narrow.purchaseOrder.withinTolerance).toBe(false);
    expect(narrow.issues.map((issue) => issue.code)).toContain(
      "PO_OVER_REMAINING",
    );
  });

  it("flags an explicit PO that does not exist", () => {
    const raw = rawFromSample("happy");
    raw.poNumber.value = "PO-9999";

    const result = matchRaw(raw);

    expect(result.purchaseOrder.poId).toBeNull();
    expect(result.purchaseOrder.method).toBe("explicit");
    expect(result.issues.map((issue) => issue.code)).toContain(
      "PO_NOT_FOUND",
    );
  });

  it("flags an explicit PO from another vendor", () => {
    const raw = rawFromSample("happy");
    raw.vendorName.value = "Brightline Office Solutions Pvt. Ltd.";

    const result = matchRaw(raw);

    expect(result.purchaseOrder.poId).toBe("po-po-1042");
    expect(result.purchaseOrder.vendorConsistent).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain(
      "PO_VENDOR_MISMATCH",
    );
  });

  it("flags a closed PO", () => {
    const raw = rawFromSample("happy");
    raw.vendorName.value = "Sahyadri Components Pvt. Ltd.";
    raw.poNumber.value = "PO-6004";
    raw.invoiceNumber.value = "SC-9999";
    raw.invoiceDate.value = "2026-11-16";
    raw.dueDate.value = "2026-12-16";
    raw.lineItems = [
      {
        description: "Sahyadri components — October",
        quantity: "1",
        unitPrice: "148000.00",
        amount: "148000.00",
        confidence: 0.98,
        evidence: "line",
      },
    ];
    raw.subtotal.value = "148000.00";
    raw.tax.value = "0.00";
    raw.shipping.value = "0.00";
    raw.total.value = "148000.00";
    raw.taxMode.value = "separated";

    const result = matchRaw(raw);

    expect(result.purchaseOrder.poId).toBe("po-po-6004");
    expect(result.issues.map((issue) => issue.code)).toContain(
      "PO_CANCELED",
    );
    expect(result.rejectRecommended).toBe(true);
  });

  it("flags a currency mismatch", () => {
    const dataset = cloneDataset(buildMatchingDataset());
    const po = dataset.purchaseOrders.find(
      (candidate) => candidate.id === "po-po-1042",
    );
    expect(po).toBeDefined();
    if (po) po.currency = "EUR";

    const validation = validateExtraction(buildValidationInput("happy"), {
      today: TODAY,
    });
    const result = matchInvoice({ validation, dataset });

    expect(result.issues.map((issue) => issue.code)).toContain(
      "PO_CURRENCY_MISMATCH",
    );
  });
});

describe("implied PO matching", () => {
  it("returns E4 near-tied candidates without assigning a PO", () => {
    const result = matchSample("ambiguous-po");

    expect(result.purchaseOrder.poId).toBeNull();
    expect(result.purchaseOrder.method).toBe("implied");
    expect(result.purchaseOrder.ambiguous).toBe(true);
    expect(result.purchaseOrder.candidates.map((candidate) => candidate.poNumber)).toEqual([
      "PO-5018",
      "PO-5021",
    ]);
    expect(
      result.purchaseOrder.candidates.every(
        (candidate) => candidate.score >= 0.88,
      ),
    ).toBe(true);
    expect(
      result.purchaseOrder.candidates[0]!.score -
        result.purchaseOrder.candidates[1]!.score,
    ).toBeLessThan(0.08);
    expect(result.issues.map((issue) => issue.code)).toContain(
      "PO_AMBIGUOUS",
    );
    expect(result.reviewRequired).toBe(true);
  });

  it("selects the only strong implied candidate", () => {
    const dataset = cloneDataset(buildMatchingDataset());
    const second = dataset.purchaseOrders.find(
      (candidate) => candidate.id === "po-po-5021",
    );
    expect(second).toBeDefined();
    if (second) second.status = "closed";

    const validation = validateExtraction(
      buildValidationInput("ambiguous-po"),
      { today: TODAY },
    );
    const result = matchInvoice({ validation, dataset });

    expect(result.purchaseOrder.poId).toBe("po-po-5018");
    expect(result.purchaseOrder.method).toBe("implied");
    expect(result.purchaseOrder.ambiguous).toBe(false);
    expect(result.issues.map((issue) => issue.code)).not.toContain(
      "PO_AMBIGUOUS",
    );
  });

  it("reports no PO when no implied candidate exists", () => {
    const dataset = cloneDataset(buildMatchingDataset());

    for (const po of dataset.purchaseOrders) {
      if (po.vendorId === "vendor-meridian") po.status = "closed";
    }

    const validation = validateExtraction(
      buildValidationInput("ambiguous-po"),
      { today: TODAY },
    );
    const result = matchInvoice({ validation, dataset });

    expect(result.purchaseOrder.poId).toBeNull();
    expect(result.issues.map((issue) => issue.code)).toContain(
      "PO_NOT_FOUND",
    );
  });

  it("does not infer a PO when the vendor is unknown", () => {
    const raw = rawFromSample("happy");
    raw.vendorName.value = "Unknown Vendor";
    raw.poNumber.value = null;

    const result = matchRaw(raw);

    expect(result.purchaseOrder.method).toBe("none");
    expect(result.purchaseOrder.poId).toBeNull();
    expect(result.issues.map((issue) => issue.code)).toContain(
      "VENDOR_UNKNOWN",
    );
    expect(result.issues.map((issue) => issue.code)).not.toContain(
      "PO_NOT_FOUND",
    );
  });
});
