import { describe, expect, it } from "vitest";

import { decideInvoice } from "../../lib/decision/decision";
import {
  REASON_DEFINITIONS,
  REJECT_REASON_CODES,
} from "../../lib/decision/codes";
import { findDuplicate } from "../../lib/decision/duplicate";
import type {
  DuplicateCheck,
  PreviousRun,
  ReasonCode,
} from "../../lib/decision/types";
import { matchInvoice } from "../../lib/matching/match";
import { validateExtraction } from "../../lib/validation/validate";
import type { ValidationResult } from "../../lib/validation/types";
import {
  inputFromRaw,
  rawFromSample,
} from "../fixtures/extraction";
import { buildMatchingDataset } from "../fixtures/matching";
import { TODAY } from "../fixtures/decision";

function emptyDuplicate(): DuplicateCheck {
  return {
    found: false,
    type: null,
    originalRunId: null,
    originalInvoiceNumber: null,
    originalFileName: null,
    evidence: null,
  };
}

function decideRaw(raw = rawFromSample("happy")) {
  const validation = validateExtraction(inputFromRaw(raw), {
    today: TODAY,
  });
  const matching = matchInvoice({
    validation,
    dataset: buildMatchingDataset(),
  });
  const duplicate = findDuplicate(
    {
      fileHash: "test-hash",
      vendorId: matching.vendor.vendorId,
      normalizedInvoiceNumber:
        validation.normalized.normalizedInvoiceNumber,
      today: TODAY,
    },
    [] as PreviousRun[],
  );

  return decideInvoice({ validation, matching, duplicate });
}

function decideValidation(validation: ValidationResult) {
  const matching = matchInvoice({
    validation,
    dataset: buildMatchingDataset(),
  });

  return decideInvoice({
    validation,
    matching,
    duplicate: emptyDuplicate(),
  });
}

describe("reason policy", () => {
  it("keeps rejection to objective disqualifiers", () => {
    for (const code of REJECT_REASON_CODES) {
      expect(REASON_DEFINITIONS[code].impact).toBe("reject");
    }

    for (const [code, definition] of Object.entries(REASON_DEFINITIONS)) {
      if (!REJECT_REASON_CODES.includes(code as ReasonCode)) {
        expect(definition.impact).not.toBe("reject");
      }
    }
  });

  it("reviews missing invoice information instead of rejecting", () => {
    const result = decideRaw(rawFromSample("missing-number-scan"));

    expect(result.status).toBe("needs_review");
    expect(result.reasons.map((reason) => reason.code)).toContain(
      "MISSING_INVOICE_NUMBER",
    );
    expect(result.reasons.some((reason) => reason.impact === "reject")).toBe(
      false,
    );
  });

  it("rejects a credit note", () => {
    const raw = rawFromSample("happy");
    raw.documentType.value = "credit_note";

    const result = decideRaw(raw);

    expect(result.status).toBe("rejected");
    expect(result.reasons.map((reason) => reason.code)).toContain(
      "DOCUMENT_NOT_INVOICE",
    );
  });

  it("rejects a blocked vendor", () => {
    const raw = rawFromSample("happy");
    raw.vendorName.value = "Apex Global Traders";
    raw.poNumber.value = null;

    const result = decideRaw(raw);

    expect(result.status).toBe("rejected");
    expect(result.reasons.map((reason) => reason.code)).toContain(
      "VENDOR_BLOCKED",
    );
  });

  it("rejects a closed purchase order", () => {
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

    const result = decideRaw(raw);

    expect(result.status).toBe("rejected");
    expect(result.reasons.map((reason) => reason.code)).toContain(
      "PO_CANCELED",
    );
  });

  it("merges VENDOR_UNKNOWN from validation and matching", () => {
    const raw = rawFromSample("happy");
    raw.vendorName.value = null;
    raw.poNumber.value = null;

    const result = decideRaw(raw);
    const unknownReasons = result.reasons.filter(
      (reason) => reason.code === "VENDOR_UNKNOWN",
    );

    expect(unknownReasons).toHaveLength(1);
    expect(result.status).toBe("needs_review");
  });

  it("adds ALL_CHECKS_PASSED only to an approved run", () => {
    expect(
      decideRaw().reasons.some(
        (reason) => reason.code === "ALL_CHECKS_PASSED",
      ),
    ).toBe(true);

    const raw = rawFromSample("happy");
    raw.total.value = "0.00";
    expect(
      decideRaw(raw).reasons.some(
        (reason) => reason.code === "ALL_CHECKS_PASSED",
      ),
    ).toBe(false);
  });

  it("fails closed when validation reports an unexplained review state", () => {
    const raw = rawFromSample("happy");
    const validation = validateExtraction(inputFromRaw(raw), {
      today: TODAY,
    });
    validation.reviewRequired = true;
    validation.issues = [];

    const result = decideValidation(validation);

    expect(result.status).toBe("needs_review");
    expect(result.reasons.map((reason) => reason.code)).toContain(
      "PROCESSING_ERROR",
    );
  });
});
