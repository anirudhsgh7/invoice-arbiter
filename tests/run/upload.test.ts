import { describe, expect, it } from "vitest";

import {
  formatCents,
  formatConfidence,
  formatDuration,
  formatEventTime,
  formatFileSize,
  formatInboxTime,
  shortHash,
} from "../../lib/run/format";
import { validatePdfFile } from "../../lib/run/upload";
import { MAX_PDF_BYTES } from "../../lib/pipeline/limits";

function pdfFile(
  bytes = new Uint8Array([1, 2, 3]),
  name = "invoice.pdf",
  type = "application/pdf",
): File {
  return new File([bytes], name, { type });
}

describe("PDF upload validation", () => {
  it("accepts a PDF", () => {
    expect(validatePdfFile(pdfFile())).toEqual({ ok: true });
  });

  it("accepts a .pdf with an empty MIME type", () => {
    expect(
      validatePdfFile(pdfFile(undefined, "invoice.pdf", "")),
    ).toEqual({ ok: true });
  });

  it("rejects an empty file", () => {
    expect(
      validatePdfFile(pdfFile(new Uint8Array(0))),
    ).toEqual({
      ok: false,
      message: "The PDF is empty.",
    });
  });

  it("rejects an oversized file", () => {
    expect(
      validatePdfFile(
        pdfFile(new Uint8Array(MAX_PDF_BYTES + 1)),
      ),
    ).toEqual({
      ok: false,
      message: "PDF must be 4 MB or smaller.",
    });
  });

  it("rejects a non-PDF file", () => {
    expect(
      validatePdfFile(
        pdfFile(new Uint8Array([1]), "notes.txt", "text/plain"),
      ),
    ).toEqual({
      ok: false,
      message: "Choose a PDF file.",
    });
  });

  it("allows a PDF MIME type with a non-pdf name for server validation", () => {
    expect(
      validatePdfFile(
        pdfFile(new Uint8Array([1]), "invoice.bin", "application/pdf"),
      ),
    ).toEqual({ ok: true });
  });
});

describe("run formatting", () => {
  it("formats cents and confidence", () => {
    expect(formatCents(486000, "USD")).toBe("$4,860.00");
    expect(formatCents(null)).toBe("—");
    expect(formatConfidence(1)).toEqual({
      percent: "100.0%",
      exact: "1.000",
    });
    expect(formatConfidence(0.958)).toEqual({
      percent: "95.8%",
      exact: "0.958",
    });
  });

  it("formats durations", () => {
    expect(formatDuration(842)).toBe("842 ms");
    expect(formatDuration(3200)).toBe("3.2 s");
    expect(formatDuration(null)).toBe("—");
  });

  it("formats UTC timestamps and inbox metadata", () => {
    expect(formatEventTime("2026-11-18T09:14:02.120Z")).toBe(
      "09:14:02.120",
    );
    expect(formatInboxTime("2026-11-18T09:14:00.000Z")).toBe(
      "Nov 18 · 09:14 UTC",
    );
    expect(formatInboxTime("not-a-date")).toBe("—");
  });

  it("formats file sizes and short hashes", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2455)).toBe("2.4 KB");
    expect(formatFileSize(4_194_304)).toBe("4.0 MB");
    expect(shortHash("a".repeat(64))).toBe("aaaaaaaaaa…");
  });
});
