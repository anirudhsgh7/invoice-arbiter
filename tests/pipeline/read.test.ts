import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { PipelineError } from "../../lib/pipeline/errors";
import { readPdf } from "../../lib/pipeline/read";

async function sampleBytes(fileName: string): Promise<Uint8Array> {
  const buffer = await readFile(
    join(process.cwd(), "public", "samples", fileName),
  );

  return new Uint8Array(buffer);
}

async function blankPdf(pageCount = 1): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);

  for (let index = 0; index < pageCount; index += 1) {
    const page = document.addPage();
    page.drawText(" ", { x: 24, y: 24, font, size: 8 });
  }

  return document.save();
}

async function expectReadError(
  bytes: Uint8Array,
  code: string,
): Promise<void> {
  try {
    await readPdf(bytes);
    throw new Error(`Expected ${code}, but the PDF was read.`);
  } catch (error) {
    expect(error).toBeInstanceOf(PipelineError);
    expect((error as PipelineError).code).toBe(code);
  }
}

describe("PDF reading", () => {
  it("reads a digital sample with the text method", async () => {
    const result = await readPdf(
      await sampleBytes("01-sundara-clean.pdf"),
    );

    expect(result.method).toBe("text");
    expect(result.pageCount).toBe(1);
    expect(result.visibleTextLength).toBeGreaterThan(80);
    expect(result.text).toContain("Sundara Industrial Supplies Pvt. Ltd.");
  });

  it("routes an image-only scan to vision", async () => {
    const result = await readPdf(
      await sampleBytes("02-meghdoot-scan-missing-number.pdf"),
    );

    expect(result.method).toBe("vision");
    expect(result.pageCount).toBe(1);
    expect(result.imageCoverage).toBeGreaterThan(0);
  });

  it("rejects corrupt PDF bytes", async () => {
    await expectReadError(
      new TextEncoder().encode("this is not a PDF"),
      "PDF_PARSE_ERROR",
    );
  });

  it("rejects a PDF with no visible content", async () => {
    await expectReadError(
      await blankPdf(1),
      "PDF_NO_CONTENT",
    );
  });

  it("rejects more than ten pages", async () => {
    await expectReadError(
      await blankPdf(11),
      "PDF_TOO_MANY_PAGES",
    );
  });
});
