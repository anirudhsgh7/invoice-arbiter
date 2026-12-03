import { describe, expect, it } from "vitest";

import { buildPurchaseOrderLedger } from "../../lib/procurement/ledger";
import {
  E3_AFTER_INPUT,
  E3_BEFORE_INPUT,
  buildSeedPoLedgerFixtures,
} from "../fixtures/procurement";

function seedLedger(key: string) {
  const fixture = buildSeedPoLedgerFixtures().find(
    (item) => item.key === key,
  );

  if (!fixture) {
    throw new Error(`Missing seed PO fixture: ${key}`);
  }

  return buildPurchaseOrderLedger(fixture.input);
}

describe("purchase order ledger", () => {
  it("shows PO-3011 before the split invoice", () => {
    const ledger = buildPurchaseOrderLedger(E3_BEFORE_INPUT);

    expect(ledger).toMatchObject({
      totalCents: 120_000_000,
      approvedCents: 60_000_000,
      pendingCents: 0,
      rejectedCents: 0,
      remainingCents: 60_000_000,
      toleranceCents: 2_400_000,
      utilizationPct: 50,
      currentOverRemainingCents: 0,
      currentOverToleranceCents: 0,
      projectedCents: 60_000_000,
      projectedRemainingCents: 60_000_000,
      projectedOverRemainingCents: 0,
      projectedOverToleranceCents: 0,
    });
  });

  it("projects the E3 split invoice over PO-3011", () => {
    const ledger = buildPurchaseOrderLedger(E3_AFTER_INPUT);

    expect(ledger).toMatchObject({
      approvedCents: 60_000_000,
      pendingCents: 63_000_000,
      rejectedCents: 0,
      remainingCents: 60_000_000,
      toleranceCents: 2_400_000,
      utilizationPct: 50,
      projectedCents: 123_000_000,
      projectedRemainingCents: -3_000_000,
      projectedUtilizationPct: 102.5,
      projectedOverRemainingCents: 3_000_000,
      projectedOverToleranceCents: 600_000,
    });
    expect(ledger.currentOverRemainingCents).toBe(0);
    expect(ledger.currentOverToleranceCents).toBe(0);
  });

  it("widens the E3 tolerance to 3% without an over-tolerance projection", () => {
    const ledger = buildPurchaseOrderLedger(E3_AFTER_INPUT, {
      poAmountTolerancePct: 0.03,
      poAmountToleranceMinCents: 1_000_000,
    });

    expect(ledger.toleranceCents).toBe(3_600_000);
    expect(ledger.projectedOverRemainingCents).toBe(3_000_000);
    expect(ledger.projectedOverToleranceCents).toBe(0);
  });

  it("narrows the E3 tolerance to 1%", () => {
    const ledger = buildPurchaseOrderLedger(E3_AFTER_INPUT, {
      poAmountTolerancePct: 0.01,
      poAmountToleranceMinCents: 1_000_000,
    });

    expect(ledger.toleranceCents).toBe(1_200_000);
    expect(ledger.projectedOverRemainingCents).toBe(3_000_000);
    expect(ledger.projectedOverToleranceCents).toBe(1_800_000);
  });

  it("projects PO-6002 over balance and tolerance", () => {
    const ledger = seedLedger("po-6002");

    expect(ledger).toMatchObject({
      totalCents: 28_000_000,
      approvedCents: 27_500_000,
      pendingCents: 12_500_000,
      toleranceCents: 1_000_000,
      remainingCents: 500_000,
      projectedCents: 40_000_000,
      projectedOverRemainingCents: 12_000_000,
      projectedOverToleranceCents: 11_000_000,
    });
  });

  it("projects PO-6003 within balance and tolerance", () => {
    const ledger = seedLedger("po-6003");

    expect(ledger).toMatchObject({
      totalCents: 75_000_000,
      approvedCents: 72_000_000,
      pendingCents: 2_500_000,
      toleranceCents: 1_500_000,
      remainingCents: 3_000_000,
      projectedCents: 74_500_000,
      projectedRemainingCents: 500_000,
      projectedOverRemainingCents: 0,
      projectedOverToleranceCents: 0,
    });
  });

  it("does not bill rejected runs against PO-6001", () => {
    const ledger = seedLedger("po-6001");

    expect(ledger).toMatchObject({
      totalCents: 42_000_000,
      approvedCents: 39_000_000,
      pendingCents: 0,
      rejectedCents: 39_000_000,
      approvedRunCount: 1,
      rejectedRunCount: 1,
      remainingCents: 3_000_000,
      utilizationPct: 92.9,
    });
  });

  it("keeps a closed PO's historical ledger unchanged", () => {
    const fixture = buildSeedPoLedgerFixtures().find(
      (item) => item.key === "po-6004",
    );
    const ledger = seedLedger("po-6004");

    expect(fixture?.status).toBe("closed");
    expect(ledger).toMatchObject({
      totalCents: 15_000_000,
      approvedCents: 14_800_000,
      remainingCents: 200_000,
      utilizationPct: 98.7,
    });
  });

  it("handles a zero total without dividing by zero", () => {
    const ledger = buildPurchaseOrderLedger({
      totalCents: 0,
      approvedCents: 0,
      pendingCents: 0,
      rejectedCents: 0,
    });

    expect(ledger.totalCents).toBe(0);
    expect(ledger.utilizationPct).toBeNull();
    expect(ledger.projectedUtilizationPct).toBeNull();
    expect(ledger.remainingCents).toBe(0);
    expect(ledger.toleranceCents).toBe(1_000_000);
  });

  it("reports approved spend already over the PO total", () => {
    const ledger = buildPurchaseOrderLedger({
      totalCents: 10_000_000,
      approvedCents: 13_000_000,
      pendingCents: 0,
      rejectedCents: 0,
    });

    expect(ledger.remainingCents).toBe(-3_000_000);
    expect(ledger.utilizationPct).toBe(130);
    expect(ledger.currentOverRemainingCents).toBe(3_000_000);
    expect(ledger.currentOverToleranceCents).toBe(2_000_000);
  });

  it("uses the ₹10,000 tolerance minimum below 2%", () => {
    const ledger = buildPurchaseOrderLedger({
      totalCents: 400_000,
      approvedCents: 0,
      pendingCents: 0,
      rejectedCents: 0,
    });

    expect(ledger.toleranceCents).toBe(1_000_000);
    expect(
      buildPurchaseOrderLedger({
        totalCents: 100_000_000,
        approvedCents: 0,
        pendingCents: 0,
        rejectedCents: 0,
      }).toleranceCents,
    ).toBe(2_000_000);
  });

  it("preserves run counts and rounds utilization to one decimal", () => {
    const ledger = buildPurchaseOrderLedger({
      totalCents: 300_000,
      approvedCents: 100_000,
      pendingCents: 100_000,
      rejectedCents: 100_000,
      approvedRunCount: 2,
      pendingRunCount: 3,
      rejectedRunCount: 4,
    });

    expect(ledger.approvedRunCount).toBe(2);
    expect(ledger.pendingRunCount).toBe(3);
    expect(ledger.rejectedRunCount).toBe(4);
    expect(ledger.utilizationPct).toBe(33.3);
    expect(ledger.projectedUtilizationPct).toBe(66.7);

    const thirds = buildPurchaseOrderLedger({
      totalCents: 300,
      approvedCents: 200,
      pendingCents: 0,
      rejectedCents: 0,
    });

    expect(thirds.utilizationPct).toBe(66.7);
  });
});
