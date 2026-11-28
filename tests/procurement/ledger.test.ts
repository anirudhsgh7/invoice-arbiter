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
      totalCents: 1_200_000,
      approvedCents: 600_000,
      pendingCents: 0,
      rejectedCents: 0,
      remainingCents: 600_000,
      toleranceCents: 24_000,
      utilizationPct: 50,
      currentOverRemainingCents: 0,
      currentOverToleranceCents: 0,
      projectedCents: 600_000,
      projectedRemainingCents: 600_000,
      projectedOverRemainingCents: 0,
      projectedOverToleranceCents: 0,
    });
  });

  it("projects the E3 split invoice over PO-3011", () => {
    const ledger = buildPurchaseOrderLedger(E3_AFTER_INPUT);

    expect(ledger).toMatchObject({
      approvedCents: 600_000,
      pendingCents: 630_000,
      rejectedCents: 0,
      remainingCents: 600_000,
      toleranceCents: 24_000,
      utilizationPct: 50,
      projectedCents: 1_230_000,
      projectedRemainingCents: -30_000,
      projectedUtilizationPct: 102.5,
      projectedOverRemainingCents: 30_000,
      projectedOverToleranceCents: 6_000,
    });
    expect(ledger.currentOverRemainingCents).toBe(0);
    expect(ledger.currentOverToleranceCents).toBe(0);
  });

  it("widens the E3 tolerance to 3% without an over-tolerance projection", () => {
    const ledger = buildPurchaseOrderLedger(E3_AFTER_INPUT, {
      poAmountTolerancePct: 0.03,
      poAmountToleranceMinCents: 10_000,
    });

    expect(ledger.toleranceCents).toBe(36_000);
    expect(ledger.projectedOverRemainingCents).toBe(30_000);
    expect(ledger.projectedOverToleranceCents).toBe(0);
  });

  it("narrows the E3 tolerance to 1%", () => {
    const ledger = buildPurchaseOrderLedger(E3_AFTER_INPUT, {
      poAmountTolerancePct: 0.01,
      poAmountToleranceMinCents: 10_000,
    });

    expect(ledger.toleranceCents).toBe(12_000);
    expect(ledger.projectedOverRemainingCents).toBe(30_000);
    expect(ledger.projectedOverToleranceCents).toBe(18_000);
  });

  it("projects PO-6002 over balance and tolerance", () => {
    const ledger = seedLedger("po-6002");

    expect(ledger).toMatchObject({
      totalCents: 280_000,
      approvedCents: 275_000,
      pendingCents: 125_000,
      toleranceCents: 10_000,
      remainingCents: 5_000,
      projectedCents: 400_000,
      projectedOverRemainingCents: 120_000,
      projectedOverToleranceCents: 110_000,
    });
  });

  it("projects PO-6003 within balance and tolerance", () => {
    const ledger = seedLedger("po-6003");

    expect(ledger).toMatchObject({
      totalCents: 750_000,
      approvedCents: 720_000,
      pendingCents: 25_000,
      toleranceCents: 15_000,
      remainingCents: 30_000,
      projectedCents: 745_000,
      projectedRemainingCents: 5_000,
      projectedOverRemainingCents: 0,
      projectedOverToleranceCents: 0,
    });
  });

  it("does not bill rejected runs against PO-6001", () => {
    const ledger = seedLedger("po-6001");

    expect(ledger).toMatchObject({
      totalCents: 420_000,
      approvedCents: 390_000,
      pendingCents: 0,
      rejectedCents: 390_000,
      approvedRunCount: 1,
      rejectedRunCount: 1,
      remainingCents: 30_000,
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
      totalCents: 150_000,
      approvedCents: 148_000,
      remainingCents: 2_000,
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
    expect(ledger.toleranceCents).toBe(10_000);
  });

  it("reports approved spend already over the PO total", () => {
    const ledger = buildPurchaseOrderLedger({
      totalCents: 100_000,
      approvedCents: 130_000,
      pendingCents: 0,
      rejectedCents: 0,
    });

    expect(ledger.remainingCents).toBe(-30_000);
    expect(ledger.utilizationPct).toBe(130);
    expect(ledger.currentOverRemainingCents).toBe(30_000);
    expect(ledger.currentOverToleranceCents).toBe(20_000);
  });

  it("uses the $100 tolerance minimum below 2%", () => {
    const ledger = buildPurchaseOrderLedger({
      totalCents: 400_000,
      approvedCents: 0,
      pendingCents: 0,
      rejectedCents: 0,
    });

    expect(ledger.toleranceCents).toBe(10_000);
    expect(
      buildPurchaseOrderLedger({
        totalCents: 1_000_000,
        approvedCents: 0,
        pendingCents: 0,
        rejectedCents: 0,
      }).toleranceCents,
    ).toBe(20_000);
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
