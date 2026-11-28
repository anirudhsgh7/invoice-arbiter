import { MATCHING_OPTIONS } from "../matching/defaults";

import type {
  PurchaseOrderLedger,
  PurchaseOrderLedgerInput,
} from "./types";

export const PO_TOLERANCE_PCT =
  MATCHING_OPTIONS.poAmountTolerancePct;
export const PO_TOLERANCE_MIN_CENTS =
  MATCHING_OPTIONS.poAmountToleranceMinCents;

function nonNegativeInt(value: number): number {
  return Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : 0;
}

function nonNegativeCount(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.trunc(value))
    : 0;
}

function percentage(
  part: number,
  total: number,
): number | null {
  if (total <= 0) {
    return null;
  }

  return Math.round((part / total) * 1000) / 10;
}

export function buildPurchaseOrderLedger(
  input: PurchaseOrderLedgerInput,
): PurchaseOrderLedger {
  const totalCents = nonNegativeInt(input.totalCents);
  const approvedCents = nonNegativeInt(input.approvedCents);
  const pendingCents = nonNegativeInt(input.pendingCents);
  const rejectedCents = nonNegativeInt(input.rejectedCents);
  const toleranceCents = Math.max(
    Math.round(totalCents * PO_TOLERANCE_PCT),
    PO_TOLERANCE_MIN_CENTS,
  );
  const remainingCents = totalCents - approvedCents;
  const projectedCents = approvedCents + pendingCents;
  const projectedRemainingCents = totalCents - projectedCents;

  return {
    totalCents,
    approvedCents,
    pendingCents,
    rejectedCents,
    approvedRunCount: nonNegativeCount(input.approvedRunCount),
    pendingRunCount: nonNegativeCount(input.pendingRunCount),
    rejectedRunCount: nonNegativeCount(input.rejectedRunCount),
    remainingCents,
    utilizationPct: percentage(approvedCents, totalCents),
    toleranceCents,
    currentOverRemainingCents: Math.max(
      0,
      approvedCents - totalCents,
    ),
    currentOverToleranceCents: Math.max(
      0,
      approvedCents - totalCents - toleranceCents,
    ),
    projectedCents,
    projectedRemainingCents,
    projectedUtilizationPct: percentage(
      projectedCents,
      totalCents,
    ),
    projectedOverRemainingCents: Math.max(
      0,
      projectedCents - totalCents,
    ),
    projectedOverToleranceCents: Math.max(
      0,
      projectedCents - totalCents - toleranceCents,
    ),
  };
}
