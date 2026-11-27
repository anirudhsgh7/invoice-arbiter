import { MAX_PDF_BYTES } from "../pipeline/limits";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/x-pdf",
  "application/octet-stream",
]);

export type UploadValidation =
  | { ok: true }
  | { ok: false; message: string };

export function validatePdfFile(file: File): UploadValidation {
  if (file.size === 0) {
    return {
      ok: false,
      message: "The PDF is empty.",
    };
  }

  if (file.size > MAX_PDF_BYTES) {
    return {
      ok: false,
      message: "PDF must be 4 MB or smaller.",
    };
  }

  const mimeType = file.type.trim().toLowerCase();
  const hasPdfExtension = file.name.toLowerCase().endsWith(".pdf");

  if (
    mimeType.length > 0 &&
    !ALLOWED_MIME_TYPES.has(mimeType) &&
    !hasPdfExtension
  ) {
    return {
      ok: false,
      message: "Choose a PDF file.",
    };
  }

  if (mimeType.length === 0 && !hasPdfExtension) {
    return {
      ok: false,
      message: "Choose a PDF file.",
    };
  }

  return { ok: true };
}
