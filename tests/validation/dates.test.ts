import { describe, expect, it } from "vitest";

import {
  inputFromRaw,
  rawFromSample,
} from "../fixtures/extraction";
import {
  checkDateSanity,
  normalizeDate,
} from "../../lib/validation/dates";
import { validateExtraction } from "../../lib/validation/validate";

const TODAY = "2026-11-27";

function issueCodes(raw = rawFromSample("happy")): string[] {
  return validateExtraction(inputFromRaw(raw), { today: TODAY }).issues.map(
    (issue) => issue.code,
  );
}

describe("date normalization", () => {
  it("parses ISO dates", () => {
    expect(normalizeDate("2026-11-18")).toMatchObject({
      value: "2026-11-18",
      format: "iso",
      issue: null,
    });
  });

  it("parses year-first and unambiguous US dates", () => {
    expect(normalizeDate("2026/11/18").value).toBe("2026-11-18");
    expect(normalizeDate("11/18/2026").value).toBe("2026-11-18");
    expect(normalizeDate("11/18/2026").format).toBe("us");
  });

  it("does not guess ambiguous US dates", () => {
    const result = normalizeDate("11/10/2026");

    expect(result.value).toBeNull();
    expect(result.issue).toMatch(/ambiguous/i);
  });

  it("parses month-name dates", () => {
    expect(normalizeDate("November 18, 2026").value).toBe("2026-11-18");
    expect(normalizeDate("18 November 2026").value).toBe("2026-11-18");
  });

  it("rejects invalid dates and date-time strings", () => {
    expect(normalizeDate("2026-02-30").value).toBeNull();
    expect(normalizeDate("2026-11-18T00:00:00Z").value).toBeNull();
    expect(normalizeDate(null).value).toBeNull();
  });
});

describe("date sanity", () => {
  it("allows today and one day in the future", () => {
    expect(
      checkDateSanity("2026-11-27", "2026-12-27", { today: TODAY }).future,
    ).toBe(false);
    expect(
      checkDateSanity("2026-11-28", "2026-12-28", { today: TODAY }).future,
    ).toBe(false);
  });

  it("flags an invoice more than one day in the future", () => {
    expect(
      checkDateSanity("2026-11-29", "2026-12-29", { today: TODAY }).future,
    ).toBe(true);
  });

  it("keeps the 365-day staleness boundary inclusive", () => {
    expect(
      checkDateSanity("2025-11-27", "2025-12-27", { today: TODAY }).stale,
    ).toBe(false);
    expect(
      checkDateSanity("2025-11-26", "2025-12-26", { today: TODAY }).stale,
    ).toBe(true);
  });

  it("flags due dates before the invoice and too far after it", () => {
    expect(
      checkDateSanity("2026-11-18", "2026-11-17", { today: TODAY })
        .dueBeforeInvoice,
    ).toBe(true);
    expect(
      checkDateSanity("2026-11-18", "2027-11-19", { today: TODAY })
        .dueTooFar,
    ).toBe(true);
  });
});

describe("date validation issues", () => {
  it("flags a future invoice date", () => {
    const raw = rawFromSample("happy");
    raw.invoiceDate.value = "2026-12-30";

    expect(issueCodes(raw)).toContain("INVOICE_DATE_IN_FUTURE");
  });

  it("flags a stale invoice date", () => {
    const raw = rawFromSample("happy");
    raw.invoiceDate.value = "2025-01-01";

    expect(issueCodes(raw)).toContain("INVOICE_DATE_STALE");
  });

  it("flags a due date before the invoice date", () => {
    const raw = rawFromSample("happy");
    raw.dueDate.value = "2026-11-01";

    expect(issueCodes(raw)).toContain("DUE_DATE_BEFORE_INVOICE_DATE");
  });

  it("flags a due date more than a year after the invoice date", () => {
    const raw = rawFromSample("happy");
    raw.dueDate.value = "2028-12-18";

    expect(issueCodes(raw)).toContain("DUE_DATE_TOO_FAR");
  });

  it("flags a malformed due date", () => {
    const raw = rawFromSample("happy");
    raw.dueDate.value = "not-a-date";

    expect(issueCodes(raw)).toContain("INVALID_DUE_DATE");
  });

  it("does not flag a missing due date", () => {
    const raw = rawFromSample("happy");
    raw.dueDate.value = null;

    expect(issueCodes(raw)).not.toContain("INVALID_DUE_DATE");
    expect(issueCodes(raw)).not.toContain("DUE_DATE_BEFORE_INVOICE_DATE");
  });
});
