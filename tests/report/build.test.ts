import { describe, expect, it } from "vitest";

import { buildRunReport } from "../../lib/report/build";
import { DEFAULT_RULE_SETTINGS } from "../../lib/rules/defaults";
import type {
  ReportPoLine,
  ReportPurchaseOrderSource,
  ReportSource,
  ReportVendor,
  RunReport,
} from "../../lib/report/types";
import {
  makeLiveReportSource,
  makeSeededReportSource,
} from "../fixtures/report";

const CASCADE_VENDOR: ReportVendor = {
  id: "vendor-cascade",
  name: "Cascade Facility Services",
  normalizedName: "cascade facility services",
  aliases: ["Cascade Facilities", "Cascade"],
  status: "approved",
  taxId: "27AAACC3456D1Z4",
  country: "IN",
};

const PO_3011: ReportPurchaseOrderSource = {
  id: "po-3011",
  poNumber: "PO-3011",
  vendorId: "vendor-cascade",
  description: "Facilities services — Q4",
  totalCents: 1200000,
  currency: "INR",
  issuedAt: "2026-10-28",
  status: "open",
};

const PO_3011_LINES: ReportPoLine[] = [
  {
    id: "line-po-3011-1",
    lineNumber: 1,
    description: "Janitorial services — November",
    quantity: "1.000",
    unitPriceCents: 600000,
    amountCents: 600000,
  },
  {
    id: "line-po-3011-2",
    lineNumber: 2,
    description: "Window cleaning — Q4",
    quantity: "1.000",
    unitPriceCents: 600000,
    amountCents: 600000,
  },
];

const MERIDIAN_VENDOR: ReportVendor = {
  id: "vendor-meridian",
  name: "Meridian Industrial Supply",
  normalizedName: "meridian industrial supply",
  aliases: ["Meridian Industrial", "Meridian"],
  status: "approved",
  taxId: "33AAACM7890E1Z1",
  country: "IN",
};

function splitOverrunSource(): ReportSource {
  return makeLiveReportSource({
    run: {
      id: "33333333-3333-4333-8333-333333333333",
      decision: "needs_review",
      confidence: "1.000",
      vendorId: CASCADE_VENDOR.id,
      poId: "po-3011",
      invoiceNumber: "CF-2274",
      normalizedInvoiceNumber: "cf-2274",
      invoiceDate: "2026-11-24",
      dueDate: "2026-12-24",
      vendorNameRaw: CASCADE_VENDOR.name,
      poNumberRaw: "PO-3011",
      subtotalCents: 630000,
      taxCents: 0,
      shippingCents: 0,
      totalCents: 630000,
      extractionJson: {
        version: 1,
        fields: {
          vendorName: {
            value: CASCADE_VENDOR.name,
            confidence: 0.98,
            evidence: "Cascade Facility Services",
          },
          invoiceNumber: {
            value: "CF-2274",
            confidence: 0.98,
            evidence: "Invoice CF-2274",
          },
          poNumber: {
            value: "PO-3011",
            confidence: 0.98,
            evidence: "PO 3011",
          },
          total: {
            value: "6300.00",
            confidence: 0.98,
            evidence: "Total 6300.00",
          },
        },
        lineItems: [
          {
            description:
              "Window cleaning — Q4 (high-access included)",
            quantity: "1",
            unitPrice: "6300.00",
            amount: "6300.00",
            confidence: 0.98,
            evidence: "Window cleaning",
          },
        ],
        totals: {
          subtotalCents: 630000,
          taxCents: 0,
          shippingCents: 0,
          totalCents: 630000,
        },
      },
      validationJson: {
        checks: [
          {
            code: "total_arithmetic",
            label: "Total arithmetic",
            status: "pass",
            message: "Invoice total reconciles.",
          },
        ],
      },
      matchJson: {
        version: 1,
        vendor: {
          matched: true,
          ambiguous: false,
          vendorId: CASCADE_VENDOR.id,
          name: CASCADE_VENDOR.name,
          normalizedName: CASCADE_VENDOR.normalizedName,
          status: "approved",
          score: 1,
          method: "exact_name",
          candidates: [],
        },
        purchaseOrder: {
          matched: true,
          ambiguous: false,
          poId: "po-3011",
          poNumber: "PO-3011",
          method: "explicit",
          score: 1,
          vendorConsistent: true,
          status: "open",
          currency: "INR",
          billedCents: 600000,
          remainingCents: 600000,
          toleranceCents: 24000,
          overRemainingCents: 30000,
          overToleranceCents: 6000,
          withinTolerance: false,
          candidates: [],
          lineMatches: [
            {
              invoiceLineIndex: 0,
              poLineIds: ["line-po-3011-2"],
              poLineNumbers: [2],
              score: 0.99,
              method: "single",
              descriptionScore: 0.95,
              quantityScore: 1,
              priceScore: 0.95,
              amountScore: 0.95,
              quantityDeltaMilli: 0,
              priceVariancePct: 0.05,
              amountDeltaCents: 30000,
            },
          ],
        },
        issues: [
          {
            code: "PO_OVER_REMAINING",
            severity: "warning",
            decision: "review",
            message:
              "The invoice exceeds the remaining PO balance plus tolerance.",
          },
        ],
        reviewRequired: true,
        rejectRecommended: false,
        summary: {
          vendorCandidates: 1,
          poCandidates: 0,
          matchedLines: 1,
          unmatchedLines: 0,
        },
        options: {
          vendorMatchMinScore: 0.82,
          vendorAmbiguityMargin: 0.08,
          poInferenceMinScore: 0.88,
          poInferenceMinMargin: 0.08,
          poAmountTolerancePct: 0.02,
          poAmountToleranceMinCents: 10000,
          lineMatchMinScore: 0.65,
          linePriceTolerancePct: 0.05,
        },
      },
      reasonsJson: [
        {
          code: "PO_OVER_REMAINING",
          severity: "warning",
          impact: "review",
          message:
            "The invoice exceeds the remaining PO balance plus tolerance.",
          source: "matching",
        },
      ],
      nextAction:
        "Review the PO remaining balance or split the invoice.",
    },
    events: [],
    vendor: CASCADE_VENDOR,
    purchaseOrder: PO_3011,
    poLines: PO_3011_LINES,
    currentBilledCents: 600000,
  });
}

function ambiguousSource(): ReportSource {
  return makeLiveReportSource({
    run: {
      id: "44444444-4444-4444-8444-444444444444",
      decision: "needs_review",
      confidence: "0.987",
      vendorId: MERIDIAN_VENDOR.id,
      poId: null,
      invoiceNumber: "MI-9912",
      normalizedInvoiceNumber: "mi-9912",
      invoiceDate: "2026-11-21",
      dueDate: "2026-12-21",
      vendorNameRaw: MERIDIAN_VENDOR.name,
      poNumberRaw: null,
      subtotalCents: 841000,
      taxCents: 0,
      shippingCents: 0,
      totalCents: 841000,
      extractionJson: {
        version: 1,
        fields: {
          vendorName: {
            value: MERIDIAN_VENDOR.name,
            confidence: 0.99,
            evidence: "Meridian Industrial Supply",
          },
          invoiceNumber: {
            value: "MI-9912",
            confidence: 0.98,
            evidence: "Invoice MI-9912",
          },
          poNumber: {
            value: null,
            confidence: 0.2,
            evidence: "",
          },
          total: {
            value: "8410.00",
            confidence: 0.99,
            evidence: "Total 8410.00",
          },
        },
        lineItems: [
          {
            description: "Precision Fitting",
            quantity: "500",
            unitPrice: "16.82",
            amount: "8410.00",
            confidence: 0.98,
            evidence: "500 Precision Fitting",
          },
        ],
        totals: {
          subtotalCents: 841000,
          taxCents: 0,
          shippingCents: 0,
          totalCents: 841000,
        },
      },
      validationJson: {
        checks: [
          {
            code: "total_arithmetic",
            label: "Total arithmetic",
            status: "pass",
            message: "Invoice total reconciles.",
          },
        ],
      },
      matchJson: {
        version: 1,
        vendor: {
          matched: true,
          ambiguous: false,
          vendorId: MERIDIAN_VENDOR.id,
          name: MERIDIAN_VENDOR.name,
          normalizedName: MERIDIAN_VENDOR.normalizedName,
          status: "approved",
          score: 0.99,
          method: "exact_name",
          candidates: [],
        },
        purchaseOrder: {
          matched: false,
          ambiguous: true,
          poId: null,
          poNumber: null,
          method: "implied",
          score: 0.966,
          vendorConsistent: true,
          status: null,
          currency: "INR",
          billedCents: null,
          remainingCents: null,
          toleranceCents: null,
          overRemainingCents: null,
          overToleranceCents: null,
          withinTolerance: null,
          candidates: [
            {
              poId: "po-5018",
              poNumber: "PO-5018",
              vendorId: MERIDIAN_VENDOR.id,
              vendorName: MERIDIAN_VENDOR.name,
              status: "open",
              currency: "INR",
              score: 0.966,
              amountScore: 0.999,
              dateScore: 1,
              lineScore: 0.866,
              billedCents: 0,
              remainingCents: 840000,
              toleranceCents: 16800,
              overRemainingCents: 1000,
              overToleranceCents: 0,
              withinTolerance: true,
              lineMatches: [],
            },
            {
              poId: "po-5021",
              poNumber: "PO-5021",
              vendorId: MERIDIAN_VENDOR.id,
              vendorName: MERIDIAN_VENDOR.name,
              status: "open",
              currency: "INR",
              score: 0.963,
              amountScore: 0.996,
              dateScore: 1,
              lineScore: 0.866,
              billedCents: 0,
              remainingCents: 845000,
              toleranceCents: 16900,
              overRemainingCents: 0,
              overToleranceCents: 0,
              withinTolerance: true,
              lineMatches: [],
            },
          ],
          lineMatches: [],
        },
        issues: [
          {
            code: "PO_AMBIGUOUS",
            severity: "warning",
            decision: "review",
            message:
              "Multiple purchase orders fit too closely to choose automatically.",
          },
        ],
        reviewRequired: true,
        rejectRecommended: false,
        summary: {
          vendorCandidates: 1,
          poCandidates: 2,
          matchedLines: 0,
          unmatchedLines: 1,
        },
        options: {
          vendorMatchMinScore: 0.82,
          vendorAmbiguityMargin: 0.08,
          poInferenceMinScore: 0.88,
          poInferenceMinMargin: 0.08,
          poAmountTolerancePct: 0.02,
          poAmountToleranceMinCents: 10000,
          lineMatchMinScore: 0.65,
          linePriceTolerancePct: 0.05,
        },
      },
      reasonsJson: [
        {
          code: "PO_AMBIGUOUS",
          severity: "warning",
          impact: "review",
          message:
            "Multiple purchase orders fit too closely to choose automatically.",
          source: "matching",
        },
      ],
      nextAction:
        "Confirm the purchase order reference or resolve the candidate ambiguity.",
    },
    events: [],
    vendor: MERIDIAN_VENDOR,
    purchaseOrder: null,
    poLines: [],
    currentBilledCents: null,
  });
}

function field(report: RunReport, key: string) {
  const found = report.fields.find((item) => item.key === key);

  expect(found).toBeDefined();
  return found!;
}

function check(report: RunReport, code: string) {
  const found = report.checks.find((item) => item.code === code);

  expect(found).toBeDefined();
  return found!;
}

describe("run report builder", () => {
  it("builds a live approved report from the full JSON shape", () => {
    const report = buildRunReport(makeLiveReportSource({}));

    expect(report.provenance).toBe("live");
    expect(report.decision?.status).toBe("auto_approved");
    expect(report.decision?.confidence).toBe(1);
    expect(report.decision?.rationaleSource).toBe("recorded");
    expect(report.decision?.rationale).toMatch(/all checks passed/i);
    expect(report.decision?.nextAction).toBe("Queued for payment.");
    expect(report.decision?.nextActionSource).toBe("recorded");
    expect(report.decision?.reasons).toHaveLength(1);
    expect(report.decision?.reasons[0]?.code).toBe(
      "ALL_CHECKS_PASSED",
    );
    expect(report.checks).toHaveLength(4);
    expect(report.fields).toHaveLength(12);
    expect(report.lineItems).toHaveLength(2);
    expect(report.lineMatches).toHaveLength(2);
    expect(report.lineMatches[0]?.method).toBe("single");
    expect(report.lineMatches[0]?.poLineNumbers).toEqual([1]);
    expect(report.events).toHaveLength(9);

    expect(report.purchaseOrder?.poNumber).toBe("PO-1042");
    expect(report.poPosition?.source).toBe("decision");
    expect(report.poPosition?.billedCents).toBe(0);
    expect(report.poPosition?.remainingCents).toBe(50_000_000);
    expect(report.poPosition?.toleranceCents).toBe(1_000_000);
    expect(report.poPosition?.withinTolerance).toBe(true);
    expect(report.poPosition?.currentBilledCents).toBe(0);

    expect(report.audit.model).toBe("gemini-3.5-flash-lite");
    expect(report.audit.promptVersion).toBe("extract-v2");
    expect(report.audit.rulesVersion).toBe(1);
    expect(report.audit.matchingOptions?.poInferenceMinMargin).toBe(
      0.08,
    );
  });

  it("parses the recorded rules snapshot and keeps the raw JSON", () => {
    const snapshot = {
      version: 2,
      source: "settings" as const,
      savedAt: "2026-11-28T10:04:00.000Z",
      settings: {
        ...DEFAULT_RULE_SETTINGS,
        poAmountTolerancePct: 0.03,
      },
    };
    const report = buildRunReport(
      makeLiveReportSource({ run: { rulesJson: snapshot } }),
    );

    expect(report.audit.rulesSnapshot).toEqual(snapshot);
    expect(report.raw.rulesJson).toEqual(snapshot);
  });

  it("does not fabricate a rules snapshot from malformed data", () => {
    const report = buildRunReport(
      makeLiveReportSource({
        run: {
          rulesJson: {
            version: 2,
            source: "settings",
            settings: { poAmountTolerancePct: 0.03 },
          },
        },
      }),
    );

    expect(report.audit.rulesSnapshot).toBeNull();
  });

  it("maps extracted fields, confidence, evidence, and check details", () => {
    const report = buildRunReport(makeLiveReportSource({}));

    expect(field(report, "documentType")).toMatchObject({
      value: "Invoice",
      source: "extraction",
      confidence: 0.99,
    });
    expect(field(report, "invoiceNumber")).toMatchObject({
      value: "SIS-2026-0417",
      source: "extraction",
    });
    expect(field(report, "taxMode")).toMatchObject({
      value: "Separated",
      source: "extraction",
    });
    expect(field(report, "subtotal")).toMatchObject({
      value: "400000.00",
      source: "extraction",
    });
    expect(field(report, "total")).toMatchObject({
      value: "472000.00",
      source: "extraction",
    });

    expect(check(report, "total_arithmetic").details).toContainEqual({
      label: "Difference",
      value: "₹0.00",
    });
    expect(check(report, "extraction_quality").details).toContainEqual(
      {
        label: "Coverage",
        value: "100.0%",
      },
    );
  });

  it("builds the split-overrun report with the exact E3 position", () => {
    const report = buildRunReport(splitOverrunSource());

    expect(report.decision?.status).toBe("needs_review");
    expect(report.decision?.confidence).toBe(1);
    expect(report.decision?.rationaleSource).toBe("derived");
    expect(report.decision?.rationale).toMatch(/needs a human decision/i);
    expect(report.decision?.nextAction).toBe(
      "Review the PO remaining balance or split the invoice.",
    );

    expect(report.poPosition).toMatchObject({
      source: "decision",
      poTotalCents: 1200000,
      billedCents: 600000,
      remainingCents: 600000,
      toleranceCents: 24000,
      overRemainingCents: 30000,
      overToleranceCents: 6000,
      withinTolerance: false,
      currentBilledCents: 600000,
      currentRemainingCents: 600000,
    });
    expect(report.lineMatches[0]?.priceVariancePct).toBe(0.05);
    expect(report.lineMatches[0]?.tolerancePct).toBe(0.05);
    expect(report.lineMatches[0]?.amountDeltaCents).toBe(30000);
    expect(report.decision?.reasons.map((reason) => reason.code)).toContain(
      "PO_OVER_REMAINING",
    );
  });

  it("builds the ambiguous-PO report without forcing a candidate", () => {
    const report = buildRunReport(ambiguousSource());

    expect(report.decision?.status).toBe("needs_review");
    expect(report.purchaseOrder).toBeNull();
    expect(report.poPosition).toBeNull();
    expect(report.candidates).toHaveLength(2);
    expect(report.candidates[0]).toMatchObject({
      poNumber: "PO-5018",
      score: 0.966,
      remainingCents: 840000,
      withinTolerance: true,
    });
    expect(report.candidates[1]).toMatchObject({
      poNumber: "PO-5021",
      score: 0.963,
      remainingCents: 845000,
    });
    expect(
      report.candidates[0]!.score - report.candidates[1]!.score,
    ).toBeCloseTo(0.003, 3);
    expect(report.audit.matchingOptions?.poInferenceMinMargin).toBe(
      0.08,
    );
    expect(report.lineMatches).toHaveLength(0);
    expect(report.decision?.reasons[0]?.code).toBe("PO_AMBIGUOUS");
  });

  it("maps bundled line matches to both PO lines", () => {
    const source = makeLiveReportSource({});
    const matchJson = source.run.matchJson as {
      purchaseOrder: {
        lineMatches: unknown[];
        [key: string]: unknown;
      };
      [key: string]: unknown;
    };
    const modified: ReportSource = {
      ...source,
      run: {
        ...source.run,
        matchJson: {
          ...matchJson,
          purchaseOrder: {
            ...matchJson.purchaseOrder,
            lineMatches: [
              {
                invoiceLineIndex: 0,
                poLineIds: [
                  "line-po-1042-1",
                  "line-po-1042-2",
                ],
                poLineNumbers: [1, 2],
                score: 0.98,
                method: "bundled",
                descriptionScore: 0.95,
                quantityScore: 0.98,
                priceScore: 0.97,
                amountScore: 0.99,
                quantityDeltaMilli: 0,
                priceVariancePct: null,
                amountDeltaCents: 0,
              },
            ],
          },
        },
      },
    };
    const report = buildRunReport(modified);

    expect(report.lineMatches).toHaveLength(1);
    expect(report.lineMatches[0]).toMatchObject({
      method: "bundled",
      poLineNumbers: [1, 2],
    });
    expect(report.lineMatches[0]?.poLines).toHaveLength(2);
  });

  it("builds a seeded approved report with legacy fallbacks", () => {
    const report = buildRunReport(makeSeededReportSource());

    expect(report.provenance).toBe("seeded");
    expect(report.decision?.status).toBe("auto_approved");
    expect(report.decision?.rationaleSource).toBe("derived");
    expect(report.decision?.rationale).toMatch(/all checks passed/i);
    expect(report.decision?.nextActionSource).toBe("recorded");
    expect(report.checks).toHaveLength(5);
    expect(report.checks.map((item) => item.label)).toEqual([
      "Required fields",
      "Arithmetic",
      "Vendor status",
      "Duplicate check",
      "PO reference",
    ]);

    expect(field(report, "vendorName")).toMatchObject({
      value: "Brightline Office Solutions Pvt. Ltd.",
      source: "extraction",
    });
    expect(field(report, "documentType")).toMatchObject({
      value: "Invoice",
      source: "run",
    });
    expect(field(report, "taxMode")).toMatchObject({
      value: null,
      source: "missing",
    });
    expect(field(report, "subtotal")).toMatchObject({
      value: "₹1,24,000.00",
      source: "run",
    });

    expect(report.lineItems).toHaveLength(1);
    expect(report.lineItems[0]).toMatchObject({
      description: "Ergonomic Task Chair",
      unitPriceCents: 620_000,
      amountCents: 12_400_000,
    });
    expect(report.lineMatches).toHaveLength(0);
    expect(report.poPosition).toMatchObject({
      source: "current",
      poTotalCents: 25_000_000,
      billedCents: 12_400_000,
      remainingCents: 12_600_000,
      toleranceCents: null,
      withinTolerance: null,
    });
    expect(report.duplicateOf).toBeNull();
    expect(report.extraction).toMatchObject({
      method: "text",
      model: "seed-fixture",
      promptVersion: "seed-v1",
      warnings: [],
    });
    expect(report.events).toHaveLength(9);
  });

  it("builds a seeded duplicate report linked to the original", () => {
    const report = buildRunReport(
      makeSeededReportSource("summit-duplicate"),
    );

    expect(report.provenance).toBe("seeded");
    expect(report.decision?.status).toBe("rejected");
    expect(report.decision?.reasons.map((item) => item.code)).toContain(
      "DUPLICATE_INVOICE_NUMBER",
    );
    expect(report.decision?.rationale).toMatch(/duplicates an earlier run/i);
    expect(report.duplicateOf).toMatchObject({
      runId: "run-summit-original",
      invoiceNumber: "SC-7710",
      fileName: "summit-original.pdf",
      decision: "auto_approved",
      available: true,
      type: "invoice_number",
    });
  });

  it("builds a seeded pending-vendor review with no PO", () => {
    const report = buildRunReport(
      makeSeededReportSource("verdant-review"),
    );

    expect(report.decision?.status).toBe("needs_review");
    expect(report.purchaseOrder).toBeNull();
    expect(report.candidates).toHaveLength(0);
    expect(report.decision?.reasons.map((item) => item.code)).toEqual(
      expect.arrayContaining(["VENDOR_PENDING", "PO_NOT_FOUND"]),
    );
    expect(report.decision?.rationale).toMatch(/needs a human decision/i);
    expect(report.decision?.reasons[0]?.impact).toBe("review");
  });

  it("builds a seeded blocked-vendor rejection", () => {
    const report = buildRunReport(
      makeSeededReportSource("apex-rejected"),
    );

    expect(report.decision?.status).toBe("rejected");
    expect(report.decision?.reasons[0]).toMatchObject({
      code: "VENDOR_BLOCKED",
      severity: "error",
      impact: "reject",
    });
    expect(report.purchaseOrder).toBeNull();
    expect(report.lineMatches).toHaveLength(0);
  });

  it("keeps a missing invoice date missing instead of inventing one", () => {
    const report = buildRunReport(
      makeSeededReportSource("redwood-missing-date"),
    );

    expect(field(report, "invoiceDate")).toMatchObject({
      value: null,
      source: "missing",
    });
    expect(check(report, "required_fields").status).toBe("fail");
    expect(report.decision?.status).toBe("needs_review");
    expect(report.decision?.reasons.map((item) => item.code)).toContain(
      "MISSING_INVOICE_DATE",
    );
  });

  it("renders a processing run without a decision", () => {
    const report = buildRunReport(
      makeLiveReportSource({
        run: {
          status: "processing",
          decision: null,
          confidence: null,
          nextAction: null,
          completedAt: null,
          durationMs: null,
          extractionJson: null,
          validationJson: null,
          matchJson: null,
          reasonsJson: null,
          poId: null,
          vendorId: null,
        },
        events: [],
        vendor: null,
        purchaseOrder: null,
        poLines: [],
        currentBilledCents: null,
      }),
    );

    expect(report.run.status).toBe("processing");
    expect(report.decision).toBeNull();
    expect(report.checks).toHaveLength(0);
    expect(report.lineItems).toHaveLength(0);
    expect(report.lineMatches).toHaveLength(0);
    expect(report.purchaseOrder).toBeNull();
    expect(report.poPosition).toBeNull();
    expect(report.events).toHaveLength(0);
  });

  it("renders a failed run with its failure reason and no decision", () => {
    const report = buildRunReport(
      makeLiveReportSource({
        run: {
          status: "failed",
          decision: null,
          confidence: null,
          failureReason:
            "DATABASE_ERROR: The run could not be saved.",
          nextAction: null,
          completedAt: null,
          validationJson: null,
          matchJson: null,
          reasonsJson: null,
        },
        events: [],
      }),
    );

    expect(report.run.status).toBe("failed");
    expect(report.run.failureReason).toContain("DATABASE_ERROR");
    expect(report.decision).toBeNull();
    expect(report.checks).toHaveLength(0);
  });

  it("keeps processing detail on a completed review run", () => {
    const report = buildRunReport(
      makeLiveReportSource({
        run: {
          status: "completed",
          decision: "needs_review",
          confidence: "0.000",
          failureReason:
            "EXTRACTION_TIMEOUT: The extraction provider did not respond in time.",
          nextAction: "Wait a moment, then run the invoice again.",
          reasonsJson: [
            {
              code: "PROCESSING_ERROR",
              severity: "warning",
              impact: "review",
              message:
                "Processing failed during extraction: The extraction provider did not respond in time.",
              evidence: "EXTRACTION_TIMEOUT",
              source: "decision",
            },
          ],
        },
        events: [],
      }),
    );

    expect(report.run.status).toBe("completed");
    expect(report.run.failureReason).toContain("EXTRACTION_TIMEOUT");
    expect(report.decision?.status).toBe("needs_review");
    expect(report.decision?.reasons[0]?.evidence).toBe(
      "EXTRACTION_TIMEOUT",
    );
  });

  it("survives malformed JSON without throwing", () => {
    const report = buildRunReport(
      makeLiveReportSource({
        run: {
          extractionJson: null,
          validationJson: { checks: "nope" },
          matchJson: [],
          reasonsJson: { foo: "bar" },
          poId: null,
          vendorId: null,
        },
        vendor: null,
        purchaseOrder: null,
        poLines: [],
        currentBilledCents: null,
      }),
    );

    expect(report.checks).toEqual([]);
    expect(report.lineItems).toEqual([]);
    expect(report.lineMatches).toEqual([]);
    expect(report.candidates).toEqual([]);
    expect(report.duplicateOf).toBeNull();
    expect(report.fields).toHaveLength(12);
    expect(report.purchaseOrder).toBeNull();
  });

  it("keeps an unknown reason code with safe fallbacks", () => {
    const report = buildRunReport(
      makeLiveReportSource({
        run: {
          decision: "needs_review",
          confidence: "0.500",
          reasonsJson: [
            {
              code: "FUTURE_REASON",
              message: "A future reason.",
            },
          ],
        },
      }),
    );

    expect(report.decision?.reasons[0]).toMatchObject({
      code: "FUTURE_REASON",
      label: "Future reason",
      severity: "warning",
      impact: "review",
      message: "A future reason.",
      known: false,
    });
  });

  it("falls back safely when confidence is malformed", () => {
    const report = buildRunReport(
      makeLiveReportSource({ run: { confidence: "bad" } }),
    );

    expect(report.decision?.confidence).toBeNull();
  });

  it("handles a missing duplicate original without a link", () => {
    const report = buildRunReport(
      makeLiveReportSource({
        run: {
          duplicateOfRunId: "99999999-9999-4999-8999-999999999999",
          decision: "rejected",
          reasonsJson: [
            {
              code: "DUPLICATE_INVOICE_NUMBER",
              severity: "error",
              impact: "reject",
              message: "Duplicate invoice.",
            },
          ],
        },
        duplicateOriginal: null,
      }),
    );

    expect(report.duplicateOf).toMatchObject({
      runId: "99999999-9999-4999-8999-999999999999",
      available: false,
      type: "invoice_number",
    });
  });
});
