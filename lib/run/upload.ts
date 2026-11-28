import { MAX_PDF_BYTES } from "../pipeline/limits";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/x-pdf",
  "application/octet-stream",
]);

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d];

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
  const hasAllowedMime =
    mimeType.length === 0 || ALLOWED_MIME_TYPES.has(mimeType);

  if (!hasAllowedMime) {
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

export async function validatePdfSignature(
  file: File,
): Promise<UploadValidation> {
  let bytes: Uint8Array;

  try {
    bytes = new Uint8Array(
      await file.slice(0, PDF_SIGNATURE.length).arrayBuffer(),
    );
  } catch {
    return {
      ok: false,
      message: "The file could not be read.",
    };
  }

  if (
    bytes.length !== PDF_SIGNATURE.length ||
    !PDF_SIGNATURE.every((byte, index) => bytes[index] === byte)
  ) {
    return {
      ok: false,
      message: "The file is not a valid PDF.",
    };
  }

  return { ok: true };
}
