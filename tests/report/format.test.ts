import { describe, expect, it } from "vitest";

import {
  formatPercent,
  formatScore,
  formatSignedCents,
  formatSignedQuantityMilli,
  formatUtcDate,
  formatUtcDateTime,
  formatYesNo,
  humanizeCode,
} from "../../lib/report/format";
import {
  buildContentDisposition,
  isRunId,
  sanitizeFileName,
  shortRunId,
} from "../../lib/report/http";

describe("report formatting", () => {
  it("formats UTC dates and date-times deterministically", () => {
    expect(formatUtcDate("2026-11-18")).toBe("Nov 18, 2026");
    expect(formatUtcDate("2026-11-28T09:14:00.000Z")).toBe(
      "Nov 28, 2026",
    );
    expect(formatUtcDate("not-a-date")).toBe("—");
    expect(formatUtcDate(null)).toBe("—");

    expect(
      formatUtcDateTime("2026-11-28T09:14:02.120Z"),
    ).toBe("Nov 28, 2026 · 09:14:02 UTC");
    expect(
      formatUtcDateTime("2026-11-28T00:00:00.000Z"),
    ).toBe("Nov 28, 2026 · 00:00:00 UTC");
    expect(formatUtcDateTime("not-a-date")).toBe("—");
    expect(formatUtcDateTime(null)).toBe("—");
  });

  it("formats signed cents and quantities", () => {
    expect(formatSignedCents(30000, "USD")).toBe("+$300.00");
    expect(formatSignedCents(-500, "USD")).toBe("-$5.00");
    expect(formatSignedCents(0, "USD")).toBe("$0.00");
    expect(formatSignedCents(null)).toBe("—");

    expect(formatSignedQuantityMilli(1000)).toBe("+1");
    expect(formatSignedQuantityMilli(-1500)).toBe("-1.5");
    expect(formatSignedQuantityMilli(250)).toBe("+0.25");
    expect(formatSignedQuantityMilli(0)).toBe("0");
    expect(formatSignedQuantityMilli(null)).toBe("—");
  });

  it("formats percentages, scores, and booleans", () => {
    expect(formatPercent(0.05)).toBe("5.0%");
    expect(formatPercent(1)).toBe("100.0%");
    expect(formatPercent(null)).toBe("—");
    expect(formatScore(0.966)).toBe("0.966");
    expect(formatScore(null)).toBe("—");
    expect(formatYesNo(true)).toBe("Yes");
    expect(formatYesNo(false)).toBe("No");
    expect(formatYesNo(null)).toBe("—");
  });

  it("humanizes codes and labels", () => {
    expect(humanizeCode("LINE_PRICE_VARIANCE")).toBe(
      "Line price variance",
    );
    expect(humanizeCode("PO_OVER_REMAINING")).toBe(
      "PO over remaining",
    );
    expect(humanizeCode("required_fields")).toBe("Required fields");
    expect(humanizeCode("invoiceNumber")).toBe("Invoice number");
    expect(humanizeCode("credit_note")).toBe("Credit note");
    expect(humanizeCode("")).toBe("");
  });
});

describe("report HTTP helpers", () => {
  it("validates canonical UUIDs", () => {
    expect(
      isRunId("11111111-1111-4111-8111-111111111111"),
    ).toBe(true);
    expect(isRunId("not-a-uuid")).toBe(false);
    expect(isRunId("")).toBe(false);
    expect(
      isRunId("{11111111-1111-4111-8111-111111111111}"),
    ).toBe(false);
    expect(shortRunId("11111111-1111-4111-8111-111111111111")).toBe(
      "11111111",
    );
  });

  it("sanitizes file names for headers", () => {
    expect(sanitizeFileName('bad"\r\nname.pdf')).toBe("badname.pdf");
    expect(sanitizeFileName("../../invoice.pdf")).toBe(
      "invoice.pdf",
    );
    expect(sanitizeFileName("")).toBe("invoice.pdf");
  });

  it("builds safe inline and attachment headers", () => {
    const inline = buildContentDisposition(
      "01-northwind-clean.pdf",
      "inline",
    );
    expect(inline).toBe(
      'inline; filename="01-northwind-clean.pdf"; filename*=UTF-8\'\'01-northwind-clean.pdf',
    );

    const attachment = buildContentDisposition(
      'bad"\r\nname.pdf',
      "attachment",
    );
    expect(attachment).toContain("attachment;");
    expect(attachment).toContain('filename="badname.pdf"');
    expect(attachment).not.toContain("\r");
    expect(attachment).not.toContain("\n");
    expect(attachment).not.toContain('bad"');
  });
});
