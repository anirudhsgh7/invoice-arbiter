import {
  seedPurchaseOrders,
  seedRuns,
  seedVendors,
} from "../../scripts/lib/seed-data";
import type {
  PurchaseOrderLedgerInput,
  PurchaseOrderStatus,
  VendorStatus,
} from "../../lib/procurement/types";

export const TEST_PO_ID = "11111111-1111-4111-8111-111111111111";
export const TEST_VENDOR_ID = "22222222-2222-4222-8222-222222222222";
export const TEST_RUN_ID = "33333333-3333-4333-8333-333333333333";

export const E3_BEFORE_INPUT: PurchaseOrderLedgerInput = {
  totalCents: 120_000_000,
  approvedCents: 60_000_000,
  pendingCents: 0,
  rejectedCents: 0,
  approvedRunCount: 1,
  pendingRunCount: 0,
  rejectedRunCount: 0,
};

export const E3_AFTER_INPUT: PurchaseOrderLedgerInput = {
  totalCents: 120_000_000,
  approvedCents: 60_000_000,
  pendingCents: 63_000_000,
  rejectedCents: 0,
  approvedRunCount: 1,
  pendingRunCount: 1,
  rejectedRunCount: 0,
};

export type SeedPoLedgerFixture = {
  key: string;
  poNumber: string;
  vendorKey: string;
  status: PurchaseOrderStatus;
  input: PurchaseOrderLedgerInput;
};

export type SeedVendorFixture = {
  key: string;
  name: string;
  status: VendorStatus;
  poCount: number;
  openPoCount: number;
  closedPoCount: number;
  runCount: number;
  approvedCount: number;
  reviewCount: number;
  rejectedCount: number;
  approvedSpendCents: number;
  exceptions: number;
};

export function buildSeedPoLedgerFixtures(): SeedPoLedgerFixture[] {
  return seedPurchaseOrders.map((po) => {
    const runs = seedRuns.filter((run) => run.poKey === po.key);
    let approvedCents = 0;
    let pendingCents = 0;
    let rejectedCents = 0;
    let approvedRunCount = 0;
    let pendingRunCount = 0;
    let rejectedRunCount = 0;

    for (const run of runs) {
      switch (run.decision) {
        case "auto_approved":
          approvedCents += run.totalCents;
          approvedRunCount += 1;
          break;
        case "needs_review":
          pendingCents += run.totalCents;
          pendingRunCount += 1;
          break;
        case "rejected":
          rejectedCents += run.totalCents;
          rejectedRunCount += 1;
          break;
        default:
          break;
      }
    }

    return {
      key: po.key,
      poNumber: po.poNumber,
      vendorKey: po.vendorKey,
      status: po.status,
      input: {
        totalCents: po.totalCents,
        approvedCents,
        pendingCents,
        rejectedCents,
        approvedRunCount,
        pendingRunCount,
        rejectedRunCount,
      },
    };
  });
}

export function buildSeedVendorFixtures(): SeedVendorFixture[] {
  return seedVendors.map((vendor) => {
    const pos = seedPurchaseOrders.filter(
      (po) => po.vendorKey === vendor.key,
    );
    const runs = seedRuns.filter(
      (run) => run.vendorKey === vendor.key,
    );
    const approvedCount = runs.filter(
      (run) => run.decision === "auto_approved",
    ).length;
    const reviewCount = runs.filter(
      (run) => run.decision === "needs_review",
    ).length;
    const rejectedCount = runs.filter(
      (run) => run.decision === "rejected",
    ).length;

    return {
      key: vendor.key,
      name: vendor.name,
      status: vendor.status,
      poCount: pos.length,
      openPoCount: pos.filter((po) => po.status === "open")
        .length,
      closedPoCount: pos.filter(
        (po) => po.status === "closed",
      ).length,
      runCount: runs.length,
      approvedCount,
      reviewCount,
      rejectedCount,
      approvedSpendCents: runs
        .filter((run) => run.decision === "auto_approved")
        .reduce((total, run) => total + run.totalCents, 0),
      exceptions: reviewCount + rejectedCount,
    };
  });
}
