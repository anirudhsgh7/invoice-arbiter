import { DEFAULT_RULE_SETTINGS } from "../rules/defaults";

import type { NormalizedLineItem, TaxMode } from "./types";

export const DEFAULT_ARITHMETIC_TOLERANCE_CENTS =
  DEFAULT_RULE_SETTINGS.arithmeticToleranceCents;

export type LineArithmeticStatus = "pass" | "fail" | "skipped";

export type LineArithmeticCheck = {
  index: number;
  status: LineArithmeticStatus;
  expectedAmountCents: number | null;
  differenceCents: number | null;
  reason:
    | "ok"
    | "missing_amount"
    | "missing_values"
    | "invalid_quantity"
    | "unsafe_value"
    | "mismatch";
};

function roundHalfUpCents(numerator: number): number | null {
  if (!Number.isSafeInteger(numerator)) {
    return null;
  }

  return Math.floor((numerator + 500) / 1000);
}

export function checkLineArithmetic(
  lineItems: NormalizedLineItem[],
  toleranceCents = DEFAULT_ARITHMETIC_TOLERANCE_CENTS,
): LineArithmeticCheck[] {
  return lineItems.map((line, index) => {
    if (line.amountCents === null) {
      return {
        index,
        status: "skipped",
        expectedAmountCents: null,
        differenceCents: null,
        reason: "missing_amount",
      };
    }

    if (line.quantityMilli === null || line.unitPriceCents === null) {
      return {
        index,
        status: "skipped",
        expectedAmountCents: null,
        differenceCents: null,
        reason: "missing_values",
      };
    }

    if (line.quantityMilli <= 0) {
      return {
        index,
        status: "skipped",
        expectedAmountCents: null,
        differenceCents: null,
        reason: "invalid_quantity",
      };
    }

    const product = line.quantityMilli * line.unitPriceCents;

    if (!Number.isSafeInteger(product)) {
      return {
        index,
        status: "skipped",
        expectedAmountCents: null,
        differenceCents: null,
        reason: "unsafe_value",
      };
    }

    const expectedAmountCents = roundHalfUpCents(product);

    if (expectedAmountCents === null) {
      return {
        index,
        status: "skipped",
        expectedAmountCents: null,
        differenceCents: null,
        reason: "unsafe_value",
      };
    }

    const differenceCents = Math.abs(line.amountCents - expectedAmountCents);

    return {
      index,
      status: differenceCents <= toleranceCents ? "pass" : "fail",
      expectedAmountCents,
      differenceCents,
      reason: differenceCents <= toleranceCents ? "ok" : "mismatch",
    };
  });
}

export type SubtotalArithmeticCheck = {
  status: "pass" | "fail" | "skipped";
  lineSumCents: number | null;
  subtotalCents: number | null;
  derivedSubtotalCents: number | null;
  differenceCents: number | null;
  complete: boolean;
  missingLineAmounts: number;
};

export function checkSubtotalArithmetic(
  subtotalCents: number | null,
  lineItems: NormalizedLineItem[],
  toleranceCents = DEFAULT_ARITHMETIC_TOLERANCE_CENTS,
): SubtotalArithmeticCheck {
  const missingLineAmounts = lineItems.filter(
    (line) => line.amountCents === null,
  ).length;

  if (lineItems.length === 0 || missingLineAmounts > 0) {
    return {
      status: "skipped",
      lineSumCents: null,
      subtotalCents,
      derivedSubtotalCents: null,
      differenceCents: null,
      complete: false,
      missingLineAmounts,
    };
  }

  const lineSumCents = lineItems.reduce(
    (total, line) => total + (line.amountCents ?? 0),
    0,
  );

  if (subtotalCents === null) {
    return {
      status: "pass",
      lineSumCents,
      subtotalCents: null,
      derivedSubtotalCents: lineSumCents,
      differenceCents: 0,
      complete: true,
      missingLineAmounts: 0,
    };
  }

  const differenceCents = Math.abs(subtotalCents - lineSumCents);

  return {
    status: differenceCents <= toleranceCents ? "pass" : "fail",
    lineSumCents,
    subtotalCents,
    derivedSubtotalCents: null,
    differenceCents,
    complete: true,
    missingLineAmounts: 0,
  };
}

export type TotalArithmeticCheck = {
  status: "pass" | "fail" | "skipped";
  expectedTotalCents: number | null;
  differenceCents: number | null;
  taxAdded: boolean;
  reason:
    | "ok"
    | "missing_total"
    | "missing_subtotal"
    | "missing_tax"
    | "mismatch";
};

export function checkTotalArithmetic(input: {
  subtotalCents: number | null;
  taxCents: number | null;
  shippingCents: number | null;
  totalCents: number | null;
  taxMode: TaxMode;
  toleranceCents?: number;
}): TotalArithmeticCheck {
  const toleranceCents =
    input.toleranceCents ?? DEFAULT_ARITHMETIC_TOLERANCE_CENTS;

  if (input.totalCents === null) {
    return {
      status: "skipped",
      expectedTotalCents: null,
      differenceCents: null,
      taxAdded: false,
      reason: "missing_total",
    };
  }

  if (input.subtotalCents === null) {
    return {
      status: "skipped",
      expectedTotalCents: null,
      differenceCents: null,
      taxAdded: false,
      reason: "missing_subtotal",
    };
  }

  const shippingCents = input.shippingCents ?? 0;
  const taxCents = input.taxCents;
  const taxAdded =
    input.taxMode === "separated" ||
    (input.taxMode === "unknown" && taxCents !== null && taxCents > 0);

  if (taxAdded && taxCents === null) {
    return {
      status: "skipped",
      expectedTotalCents: null,
      differenceCents: null,
      taxAdded,
      reason: "missing_tax",
    };
  }

  const expectedTotalCents =
    input.subtotalCents + (taxAdded ? (taxCents ?? 0) : 0) + shippingCents;
  const differenceCents = Math.abs(input.totalCents - expectedTotalCents);

  return {
    status: differenceCents <= toleranceCents ? "pass" : "fail",
    expectedTotalCents,
    differenceCents,
    taxAdded,
    reason: differenceCents <= toleranceCents ? "ok" : "mismatch",
  };
}
