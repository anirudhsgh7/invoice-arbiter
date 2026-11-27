import { extractText, getDocumentProxy, inspectPages } from "unpdf";

import { PipelineError } from "./errors";
import type { ReadResult } from "./types";

const MAX_PAGES = 10;
const MAX_IMAGE_SIZE = 16_777_216;
const MAX_TEXT_LENGTH = 100_000;
const VISION_TEXT_THRESHOLD = 80;

function countNonWhitespace(text: string): number {
  return text.replace(/\s/g, "").length;
}

function normalizeText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function readPdf(bytes: Uint8Array): Promise<ReadResult> {
  let pdf;

  try {
    // PDF.js takes ownership of the binary data. Keep the original for
    // base64 persistence and the vision path.
    pdf = await getDocumentProxy(bytes.slice(), {
      maxImageSize: MAX_IMAGE_SIZE,
    });
  } catch (error) {
    throw new PipelineError(
      "PDF_PARSE_ERROR",
      422,
      false,
      "The PDF could not be read. It may be corrupt or password-protected.",
      { cause: error },
    );
  }

  if (pdf.numPages < 1) {
    throw new PipelineError(
      "PDF_PARSE_ERROR",
      422,
      false,
      "The PDF does not contain any pages.",
    );
  }

  if (pdf.numPages > MAX_PAGES) {
    throw new PipelineError(
      "PDF_TOO_MANY_PAGES",
      422,
      false,
      `The PDF has ${pdf.numPages} pages. The limit is ${MAX_PAGES}.`,
    );
  }

  let extractedText: string;

  try {
    const extracted = await extractText(pdf, { mergePages: true });
    extractedText = extracted.text;
  } catch (error) {
    throw new PipelineError(
      "PDF_PARSE_ERROR",
      422,
      false,
      "The PDF text layer could not be read.",
      { cause: error },
    );
  }

  const normalizedText = normalizeText(extractedText);
  const warnings: string[] = [];
  let visibleTextLength = countNonWhitespace(normalizedText);
  let imageCoverage = 0;
  let inspectionSucceeded = false;

  try {
    const inspection = await inspectPages(pdf);
    visibleTextLength = inspection.pages.reduce(
      (total, page) =>
        total + Math.max(0, page.textLength - page.invisibleTextLength),
      0,
    );
    imageCoverage = inspection.pages.reduce(
      (maximum, page) => Math.max(maximum, page.imageCoverage),
      0,
    );
    inspectionSucceeded = true;
  } catch {
    warnings.push(
      "Page inspection failed; classification used the text layer only.",
    );
  }

  if (inspectionSucceeded && visibleTextLength === 0 && imageCoverage === 0) {
    throw new PipelineError(
      "PDF_NO_CONTENT",
      422,
      false,
      "The PDF contains no visible text or image content.",
    );
  }

  if (normalizedText.length > MAX_TEXT_LENGTH) {
    warnings.push(
      `Text layer was truncated to ${MAX_TEXT_LENGTH.toLocaleString()} characters.`,
    );
  }

  const text = normalizedText.slice(0, MAX_TEXT_LENGTH);
  const method = visibleTextLength >= VISION_TEXT_THRESHOLD ? "text" : "vision";

  return {
    pageCount: pdf.numPages,
    visibleTextLength,
    imageCoverage,
    text,
    method,
    warnings,
  };
}
