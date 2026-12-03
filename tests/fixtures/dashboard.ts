import {
  seedPurchaseOrders,
  seedRuns,
  seedVendors,
} from "../../scripts/lib/seed-data";
import type {
  DashboardExceptionRow,
  DashboardMetricsRow,
  DashboardPoRow,
  DashboardRunRow,
} from "../../lib/dashboard/types";

export function buildSeedMetricsRows(): DashboardMetricsRow[] {
  return seedRuns.map((run) => ({
    id: `run-${run.key}`,
    status: "completed",
    decision: run.decision,
    totalCents: run.totalCents,
    currency: "INR",
    createdAt: run.createdAt,
    completedAt: run.completedAt,
  }));
}

export function buildSeedRunRows(): DashboardRunRow[] {
  return [...seedRuns]
    .sort((left, right) =>
      right.createdAt.localeCompare(left.createdAt),
    )
    .map((run) => {
      const vendor = seedVendors.find(
        (item) => item.key === run.vendorKey,
      );
      const po = run.poKey
        ? seedPurchaseOrders.find(
            (item) => item.key === run.poKey,
          )
        : undefined;

      return {
        id: `run-${run.key}`,
        invoiceNumber: run.invoiceNumber,
        fileName: `${run.key}.pdf`,
        vendorName: vendor?.name ?? null,
        poNumber: po?.poNumber ?? null,
        decision: run.decision,
        status: "completed" as const,
        confidence: Number(run.confidence),
        totalCents: run.totalCents,
        currency: "INR",
        createdAt: run.createdAt,
      };
    });
}

export function buildSeedExceptionRows(): DashboardExceptionRow[] {
  return seedRuns.flatMap((run) => {
    if (
      run.decision !== "needs_review" &&
      run.decision !== "rejected"
    ) {
      return [];
    }

    const vendor = seedVendors.find(
      (item) => item.key === run.vendorKey,
    );

    return [
      {
        id: `run-${run.key}`,
        invoiceNumber: run.invoiceNumber,
        fileName: `${run.key}.pdf`,
        vendorName: vendor?.name ?? null,
        totalCents: run.totalCents,
        currency: "INR",
        decision: run.decision,
        reasonsJson: run.reasonCodes.map((code) => ({ code })),
        createdAt: run.createdAt,
      },
    ];
  });
}

export function buildSeedPoRows(): DashboardPoRow[] {
  return seedPurchaseOrders
    .filter((po) => po.status === "open")
    .map((po) => {
      const vendor = seedVendors.find(
        (item) => item.key === po.vendorKey,
      );
      const billedCents = seedRuns
        .filter(
          (run) =>
            run.decision === "auto_approved" &&
            run.poKey === po.key,
        )
        .reduce((total, run) => total + run.totalCents, 0);

      return {
        id: `po-${po.key}`,
        poNumber: po.poNumber,
        vendorName: vendor?.name ?? "Unknown vendor",
        status: po.status,
        totalCents: po.totalCents,
        currency: "INR",
        billedCents,
      };
    });
}

export function makeMetricsRow(
  overrides: Partial<DashboardMetricsRow> = {},
): DashboardMetricsRow {
  return {
    id: "run-test",
    status: "completed",
    decision: "auto_approved",
    totalCents: 100000,
    currency: "INR",
    createdAt: "2026-11-22T10:00:00.000Z",
    completedAt: "2026-11-22T10:00:05.000Z",
    ...overrides,
  };
}

export function makeExceptionRow(
  overrides: Partial<DashboardExceptionRow> = {},
): DashboardExceptionRow {
  return {
    id: "run-test",
    invoiceNumber: "INV-1",
    fileName: "test.pdf",
    vendorName: "Test Vendor",
    totalCents: 100000,
    currency: "INR",
    decision: "needs_review",
    reasonsJson: [{ code: "MISSING_INVOICE_DATE" }],
    createdAt: "2026-11-22T10:00:00.000Z",
    ...overrides,
  };
}

export function makePoRow(
  overrides: Partial<DashboardPoRow> = {},
): DashboardPoRow {
  return {
    id: "po-test",
    poNumber: "PO-1",
    vendorName: "Test Vendor",
    status: "open",
    totalCents: 100000,
    currency: "INR",
    billedCents: 50000,
    ...overrides,
  };
}
