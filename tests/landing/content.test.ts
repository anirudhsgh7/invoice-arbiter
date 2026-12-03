import { describe, expect, it } from "vitest";

import {
  landingEdgeCases,
  landingPipelineCases,
} from "../../lib/landing/demo-cases";
import { sampleCatalog } from "../../lib/samples/catalog";
import { seedRuns, seedVendors } from "../../scripts/lib/seed-data";

function findSample(id: string) {
  const sample = sampleCatalog.find((item) => item.id === id);

  if (!sample) {
    throw new Error(`Missing sample ${id}`);
  }

  return sample;
}

function findSeedRun(invoiceNumber: string, decision: string) {
  const run = seedRuns.find(
    (item) =>
      item.invoiceNumber === invoiceNumber && item.decision === decision,
  );

  if (!run) {
    throw new Error(
      `Missing seeded run ${invoiceNumber} (${decision})`,
    );
  }

  return run;
}

function findEdgeCase(title: string) {
  const edgeCase = landingEdgeCases.find((item) => item.title === title);

  if (!edgeCase) {
    throw new Error(`Missing landing edge case ${title}`);
  }

  return edgeCase;
}

function statusLabels(title: string) {
  return findEdgeCase(title).statuses.map((status) => status.label);
}

describe("landing demo content", () => {
  it("matches the seeded pipeline records", () => {
    for (const item of landingPipelineCases) {
      const seedRun = findSeedRun(item.invoiceNumber, item.decision);

      expect(seedRun.totalCents).toBe(item.amountCents);
      expect(seedRun.reasonCodes).toContain(item.reasonCode);
    }
  });

  it("shows three unique invoice examples", () => {
    const invoiceNumbers = landingPipelineCases.map(
      (item) => item.invoiceNumber,
    );

    expect(new Set(invoiceNumbers).size).toBe(invoiceNumbers.length);
    expect(invoiceNumbers).toHaveLength(3);
  });

  it("maps the six representative tiles to seeded or sample outcomes", () => {
    expect(landingEdgeCases).toHaveLength(6);

    expect(statusLabels("Clean PO Match")).toEqual(["Auto-approved"]);
    expect(findSample("happy").expected.decision).toBe("auto_approved");

    expect(statusLabels("Arithmetic Mismatch")).toEqual(["Needs review"]);
    const arithmetic = findSeedRun("BP-1184", "needs_review");
    expect(arithmetic.reasonCodes).toContain("ARITHMETIC_MISMATCH");

    expect(statusLabels("Missing Invoice Date")).toEqual(["Needs review"]);
    const missingDate = findSeedRun("RL-3322", "needs_review");
    expect(missingDate.reasonCodes).toContain("MISSING_INVOICE_DATE");

    expect(statusLabels("Split PO Overrun")).toEqual(["Needs review"]);
    const split = findSample("split-overrun").expected;
    expect(split.decision).toBe("needs_review");
    expect(split.reasonCodes).toContain("PO_OVER_REMAINING");

    expect(statusLabels("Duplicate Invoice")).toEqual(["Rejected"]);
    const duplicate = findSample("duplicate").expected;
    expect(duplicate.decision).toBe("rejected");
    expect(duplicate.reasonCodes).toContain(
      "DUPLICATE_INVOICE_NUMBER",
    );

    expect(statusLabels("Blocked / Pending Vendor")).toEqual([
      "Blocked → Rejected",
      "Pending → Needs review",
    ]);
    const blocked = findSeedRun("AG-9001", "rejected");
    const blockedVendor = seedVendors.find(
      (vendor) => vendor.key === blocked.vendorKey,
    );
    expect(blocked.reasonCodes).toContain("VENDOR_BLOCKED");
    expect(blockedVendor?.status).toBe("blocked");

    const pending = findSeedRun("VP-5510", "needs_review");
    const pendingVendor = seedVendors.find(
      (vendor) => vendor.key === pending.vendorKey,
    );
    expect(pending.reasonCodes).toContain("VENDOR_PENDING");
    expect(pendingVendor?.status).toBe("pending");

    for (const edgeCase of landingEdgeCases) {
      expect(edgeCase.title.length).toBeGreaterThan(0);
      expect(edgeCase.statuses.length).toBeGreaterThan(0);

      for (const status of edgeCase.statuses) {
        expect(status.label.length).toBeGreaterThan(0);
      }
    }
  });

  it("confirms the sample-inbox cases not shown as tiles", () => {
    const missingNumber = findSample("missing-number-scan").expected;
    expect(missingNumber.decision).toBe("needs_review");
    expect(missingNumber.reasonCodes).toContain(
      "MISSING_INVOICE_NUMBER",
    );

    const ambiguousPo = findSample("ambiguous-po").expected;
    expect(ambiguousPo.decision).toBe("needs_review");
    expect(ambiguousPo.reasonCodes).toContain("PO_AMBIGUOUS");

    const cases = [
      ["price-variance", "needs_review", "LINE_PRICE_VARIANCE"],
      ["quantity-mismatch", "needs_review", "LINE_QTY_EXCEEDED"],
      ["gst-mismatch", "needs_review", "ARITHMETIC_MISMATCH"],
      ["missing-po", "needs_review", "PO_NOT_FOUND"],
      ["closed-po", "rejected", "PO_CANCELED"],
    ] as const;

    for (const [id, decision, reason] of cases) {
      const expected = findSample(id).expected;

      expect(expected.decision).toBe(decision);
      expect(expected.reasonCodes).toContain(reason);
    }
  });
});
