import { describe, expect, it } from "vitest";

import {
  buildIntegerTicks,
  dashboardStatus,
  exceptionReasonLabel,
  formatTrendLabel,
  parseConfidenceString,
} from "../../lib/dashboard/format";
import {
  buildDashboardSummary,
  buildDecisionTrend,
  buildExceptionItems,
  buildPoUtilization,
} from "../../lib/dashboard/metrics";
import {
  buildSeedExceptionRows,
  buildSeedMetricsRows,
  buildSeedPoRows,
  makeExceptionRow,
  makeMetricsRow,
  makePoRow,
} from "../fixtures/dashboard";

describe("dashboard summary", () => {
  it("matches the seeded metrics", () => {
    const summary = buildDashboardSummary(buildSeedMetricsRows());

    expect(summary).toMatchObject({
      runsProcessed: 12,
      approved: 7,
      review: 3,
      rejected: 2,
      exceptions: 5,
      processing: 0,
      failed: 0,
      valueProcessedCents: 363_500_000,
      approvedValueCents: 245_200_000,
      nonInrDecisions: 0,
    });
    expect(summary.autoApprovedRate).toBeCloseTo(0.583, 3);
  });

  it("counts in-progress and failed runs without making them decisions", () => {
    const summary = buildDashboardSummary([
      ...buildSeedMetricsRows(),
      makeMetricsRow({
        id: "processing",
        status: "processing",
        decision: null,
        totalCents: null,
      }),
      makeMetricsRow({
        id: "failed",
        status: "failed",
        decision: null,
        totalCents: null,
      }),
      makeMetricsRow({
        id: "completed-no-decision",
        status: "completed",
        decision: null,
      }),
    ]);

    expect(summary.runsProcessed).toBe(12);
    expect(summary.processing).toBe(1);
    expect(summary.failed).toBe(1);
  });

  it("handles empty and null totals", () => {
    const empty = buildDashboardSummary([]);

    expect(empty.runsProcessed).toBe(0);
    expect(empty.autoApprovedRate).toBeNull();
    expect(empty.valueProcessedCents).toBe(0);
    expect(empty.approvedValueCents).toBe(0);
    expect(empty.nonInrDecisions).toBe(0);

    const withNull = buildDashboardSummary([
      makeMetricsRow({ totalCents: null }),
    ]);

    expect(withNull.valueProcessedCents).toBe(0);
  });

  it("keeps the INR value KPI separate from other currencies", () => {
    const summary = buildDashboardSummary([
      ...buildSeedMetricsRows(),
      makeMetricsRow({
        id: "eur",
        currency: "EUR",
        totalCents: 500000,
      }),
    ]);

    expect(summary.runsProcessed).toBe(13);
    expect(summary.approved).toBe(8);
    expect(summary.valueProcessedCents).toBe(363_500_000);
    expect(summary.approvedValueCents).toBe(245_200_000);
    expect(summary.nonInrDecisions).toBe(1);
  });
});

describe("decision trend", () => {
  it("builds the seeded 14-day window and totals", () => {
    const trend = buildDecisionTrend(buildSeedMetricsRows());

    expect(trend.startDate).toBe("2026-11-09");
    expect(trend.endDate).toBe("2026-11-22");
    expect(trend.days).toHaveLength(14);
    expect(trend.totals).toEqual({
      approved: 7,
      review: 3,
      rejected: 2,
      total: 12,
    });

    const byDate = new Map(
      trend.days.map((day) => [day.date, day]),
    );

    expect(byDate.get("2026-11-09")).toMatchObject({
      approved: 0,
      review: 0,
      rejected: 0,
      total: 0,
    });
    expect(byDate.get("2026-11-10")).toMatchObject({
      approved: 1,
      total: 1,
    });
    expect(byDate.get("2026-11-18")).toMatchObject({
      review: 1,
      total: 1,
    });
    expect(byDate.get("2026-11-19")).toMatchObject({
      rejected: 1,
      total: 1,
    });
    expect(byDate.get("2026-11-22")).toMatchObject({
      review: 1,
      total: 1,
    });
    expect(byDate.get("2026-11-10")?.label).toBe("Nov 10");
  });

  it("includes the UTC boundaries and excludes the day before", () => {
    const trend = buildDecisionTrend([
      makeMetricsRow({
        id: "end",
        completedAt: "2026-11-22T23:59:59.000Z",
      }),
      makeMetricsRow({
        id: "start",
        completedAt: "2026-11-09T00:00:00.000Z",
      }),
      makeMetricsRow({
        id: "before",
        completedAt: "2026-11-08T23:59:59.000Z",
      }),
    ]);

    expect(trend.startDate).toBe("2026-11-09");
    expect(trend.endDate).toBe("2026-11-22");
    expect(trend.totals.total).toBe(2);
  });

  it("aggregates multiple decisions on one day", () => {
    const trend = buildDecisionTrend([
      makeMetricsRow({
        id: "one",
        completedAt: "2026-11-20T09:00:00.000Z",
      }),
      makeMetricsRow({
        id: "two",
        completedAt: "2026-11-20T18:00:00.000Z",
        decision: "needs_review",
      }),
    ]);
    const day = trend.days.find(
      (item) => item.date === "2026-11-20",
    );

    expect(day).toMatchObject({
      approved: 1,
      review: 1,
      rejected: 0,
      total: 2,
    });
  });

  it("falls back to createdAt when completedAt is null", () => {
    const trend = buildDecisionTrend([
      makeMetricsRow({
        completedAt: null,
        createdAt: "2026-11-18T10:00:00.000Z",
      }),
    ]);

    expect(trend.endDate).toBe("2026-11-18");
    expect(trend.totals.total).toBe(1);
  });

  it("prefers the completion date for the anchor", () => {
    const trend = buildDecisionTrend([
      makeMetricsRow({
        id: "late",
        createdAt: "2026-12-01T10:00:00.000Z",
        completedAt: "2026-11-20T10:00:00.000Z",
      }),
    ]);

    expect(trend.endDate).toBe("2026-11-20");
    expect(trend.startDate).toBe("2026-11-07");
    expect(trend.totals.total).toBe(1);
  });

  it("returns an empty trend when there are no decisions", () => {
    expect(buildDecisionTrend([])).toEqual({
      days: [],
      startDate: null,
      endDate: null,
      totals: {
        approved: 0,
        review: 0,
        rejected: 0,
        total: 0,
      },
    });
  });
});

describe("exceptions queue", () => {
  it("returns the five most recent exceptions, newest first", () => {
    const items = buildExceptionItems(buildSeedExceptionRows());

    expect(items.map((item) => item.id)).toEqual([
      "run-bluepeak-mismatch",
      "run-redwood-missing-date",
      "run-summit-duplicate",
      "run-apex-rejected",
      "run-verdant-review",
    ]);
    expect(items[0]).toMatchObject({
      invoiceNumber: "BP-1184",
      decision: "needs_review",
      totalCents: 2_500_000,
      reasonCodes: ["ARITHMETIC_MISMATCH"],
    });
    expect(items[2]).toMatchObject({
      invoiceNumber: "SC-7710",
      decision: "rejected",
      reasonCodes: ["DUPLICATE_INVOICE_NUMBER"],
    });
  });

  it("caps the list at five", () => {
    const rows = Array.from({ length: 7 }, (_, index) =>
      makeExceptionRow({
        id: `run-${index}`,
        createdAt: `2026-11-${String(index + 10).padStart(2, "0")}T10:00:00.000Z`,
      }),
    );

    expect(buildExceptionItems(rows)).toHaveLength(5);
  });

  it("keeps two reason codes and reports the rest", () => {
    const items = buildExceptionItems([
      makeExceptionRow({
        reasonsJson: [
          { code: "FIRST" },
          { code: "SECOND" },
          { code: "THIRD" },
          { code: "FIRST" },
        ],
      }),
    ]);

    expect(items[0]).toMatchObject({
      reasonCodes: ["FIRST", "SECOND"],
      reasonCodeCount: 3,
    });
  });

  it("survives missing or malformed reasons", () => {
    const items = buildExceptionItems([
      makeExceptionRow({ reasonsJson: null }),
      makeExceptionRow({
        id: "malformed",
        reasonsJson: [{ nope: true }, "bad"],
      }),
    ]);

    for (const item of items) {
      expect(item.reasonCodes).toEqual([]);
      expect(item.reasonCodeCount).toBe(0);
    }
  });
});

describe("PO utilization", () => {
  it("returns the seeded top five open POs", () => {
    const pos = buildPoUtilization(buildSeedPoRows());

    expect(pos.map((po) => po.poNumber)).toEqual([
      "PO-6002",
      "PO-6005",
      "PO-6003",
      "PO-6001",
      "PO-3011",
    ]);
    expect(pos[0]).toMatchObject({
      billedCents: 27_500_000,
      totalCents: 28_000_000,
      remainingCents: 500_000,
      utilizationPct: 98.2,
    });
    expect(pos[2]).toMatchObject({
      utilizationPct: 96,
      remainingCents: 3_000_000,
    });
    expect(pos[4]).toMatchObject({
      utilizationPct: 50,
      remainingCents: 60_000_000,
    });
  });

  it("excludes closed and canceled POs", () => {
    expect(
      buildPoUtilization([
        makePoRow({ status: "closed" }),
        makePoRow({ id: "canceled", status: "canceled" }),
      ]),
    ).toEqual([]);
  });

  it("handles zero totals and over-PO balances", () => {
    const [zero] = buildPoUtilization([
      makePoRow({ totalCents: 0, billedCents: 0 }),
    ]);

    expect(zero).toMatchObject({
      utilizationPct: null,
      remainingCents: 0,
    });

    const [over] = buildPoUtilization([
      makePoRow({ totalCents: 100000, billedCents: 120000 }),
    ]);

    expect(over).toMatchObject({
      utilizationPct: 120,
      remainingCents: -20000,
    });
  });

  it("limits to five and sorts by utilization then PO number", () => {
    const rows = [
      makePoRow({ id: "a", poNumber: "PO-A", billedCents: 10000 }),
      makePoRow({ id: "b", poNumber: "PO-B", billedCents: 90000 }),
      makePoRow({ id: "c", poNumber: "PO-C", billedCents: 80000 }),
      makePoRow({ id: "d", poNumber: "PO-D", billedCents: 70000 }),
      makePoRow({ id: "e", poNumber: "PO-E", billedCents: 60000 }),
      makePoRow({ id: "f", poNumber: "PO-F", billedCents: 50000 }),
    ];

    expect(
      buildPoUtilization(rows).map((po) => po.poNumber),
    ).toEqual(["PO-B", "PO-C", "PO-D", "PO-E", "PO-F"]);
  });
});

describe("dashboard formatting", () => {
  it("maps run statuses to badges", () => {
    expect(
      dashboardStatus({
        status: "completed",
        decision: "auto_approved",
      }),
    ).toEqual({ label: "Auto-approved", variant: "approved" });
    expect(
      dashboardStatus({
        status: "completed",
        decision: "needs_review",
      }),
    ).toEqual({ label: "Needs review", variant: "review" });
    expect(
      dashboardStatus({
        status: "completed",
        decision: "rejected",
      }),
    ).toEqual({ label: "Rejected", variant: "rejected" });
    expect(
      dashboardStatus({ status: "processing", decision: null }),
    ).toEqual({ label: "Processing", variant: "info" });
    expect(
      dashboardStatus({ status: "queued", decision: null }),
    ).toEqual({ label: "Queued", variant: "neutral" });
    expect(
      dashboardStatus({ status: "failed", decision: null }),
    ).toEqual({ label: "Failed", variant: "rejected" });
    expect(
      dashboardStatus({ status: "completed", decision: null }),
    ).toEqual({ label: "No decision", variant: "neutral" });
  });

  it("parses confidence strings and formats trend labels", () => {
    expect(parseConfidenceString("1.000")).toBe(1);
    expect(parseConfidenceString("0.958")).toBe(0.958);
    expect(parseConfidenceString("bad")).toBeNull();
    expect(parseConfidenceString(null)).toBeNull();
    expect(formatTrendLabel("2026-11-09")).toBe("Nov 9");
    expect(formatTrendLabel("bad")).toBe("—");
  });

  it("builds integer chart ticks without an empty top tick", () => {
    expect(buildIntegerTicks(1)).toEqual([0, 1]);
    expect(buildIntegerTicks(2)).toEqual([0, 1, 2]);
    expect(buildIntegerTicks(5)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(buildIntegerTicks(6)).toEqual([0, 2, 4, 6]);
    expect(buildIntegerTicks(7)).toEqual([0, 2, 4, 6, 7]);
    expect(buildIntegerTicks(0)).toEqual([0, 1]);
    expect(buildIntegerTicks(-3)).toEqual([0, 1]);
    expect(buildIntegerTicks(Number.NaN)).toEqual([0, 1]);
  });

  it("humanizes exception reason codes", () => {
    expect(exceptionReasonLabel("ARITHMETIC_MISMATCH")).toBe(
      "Math mismatch",
    );
    expect(exceptionReasonLabel("MISSING_INVOICE_DATE")).toBe(
      "Missing date",
    );
    expect(exceptionReasonLabel("DUPLICATE_INVOICE_NUMBER")).toBe(
      "Duplicate",
    );
    expect(exceptionReasonLabel("PO_NOT_FOUND")).toBe("No PO");
    expect(exceptionReasonLabel("VENDOR_PENDING")).toBe(
      "Vendor pending",
    );
    expect(exceptionReasonLabel("VENDOR_BLOCKED")).toBe(
      "Blocked vendor",
    );
    expect(exceptionReasonLabel("SOME_NEW_CODE")).toBe("Some new code");
  });
});
