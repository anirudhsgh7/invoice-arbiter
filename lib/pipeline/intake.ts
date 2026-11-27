import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { sampleCatalog, type SampleId } from "../samples";
import { MAX_PDF_BYTES } from "./limits";
import { PipelineError } from "./errors";
import type { IntakeResult } from "./types";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/x-pdf",
  "application/octet-stream",
]);

function isFile(value: FormDataEntryValue): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    "arrayBuffer" in value &&
    "size" in value
  );
}

function sanitizeFileName(value: string): string {
  const baseName = value.split(/[\\/]/).pop() ?? "invoice.pdf";
  const cleaned = baseName
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return (cleaned || "invoice.pdf").slice(0, 255);
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function assertPdfBytes(bytes: Uint8Array): void {
  if (bytes.byteLength === 0) {
    throw new PipelineError(
      "FILE_EMPTY",
      400,
      false,
      "The uploaded file is empty.",
    );
  }

  if (bytes.byteLength > MAX_PDF_BYTES) {
    throw new PipelineError(
      "FILE_TOO_LARGE",
      413,
      false,
      "PDF must be 4 MB or smaller.",
    );
  }

  const signature = Buffer.from(bytes.subarray(0, 5)).toString("utf8");

  if (signature !== "%PDF-") {
    throw new PipelineError(
      "INVALID_FILE_TYPE",
      415,
      false,
      "The uploaded file is not a PDF.",
    );
  }
}

function assertMimeType(mimeType: string): void {
  const normalized = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";

  if (normalized.length === 0) {
    return;
  }

  if (!ALLOWED_MIME_TYPES.has(normalized)) {
    throw new PipelineError(
      "INVALID_FILE_TYPE",
      415,
      false,
      "The uploaded file must be a PDF.",
    );
  }
}

function buildIntake(input: {
  source: IntakeResult["source"];
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  sampleId: SampleId | null;
}): IntakeResult {
  assertPdfBytes(input.bytes);
  assertMimeType(input.mimeType);

  return {
    source: input.source,
    fileName: sanitizeFileName(input.fileName),
    mimeType: "application/pdf",
    bytes: input.bytes,
    sizeBytes: input.bytes.byteLength,
    sha256: sha256(input.bytes),
    sampleId: input.sampleId,
  };
}

async function intakeFromFile(file: File): Promise<IntakeResult> {
  if (file.size > MAX_PDF_BYTES) {
    throw new PipelineError(
      "FILE_TOO_LARGE",
      413,
      false,
      "PDF must be 4 MB or smaller.",
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  return buildIntake({
    source: "upload",
    fileName: file.name,
    mimeType: file.type,
    bytes,
    sampleId: null,
  });
}

export async function intakeFromSample(
  sampleId: string,
): Promise<IntakeResult> {
  const sample = sampleCatalog.find((item) => item.id === sampleId);

  if (!sample) {
    throw new PipelineError(
      "SAMPLE_NOT_FOUND",
      400,
      false,
      "The requested sample does not exist.",
    );
  }

  const filePath = join(
    process.cwd(),
    "public",
    "samples",
    sample.fileName,
  );

  let bytes: Uint8Array;

  try {
    const buffer = await readFile(filePath);
    bytes = new Uint8Array(buffer);
  } catch (error) {
    throw new PipelineError(
      "SAMPLE_FILE_MISSING",
      500,
      false,
      "A sample invoice file is missing from the repository.",
      { cause: error },
    );
  }

  return buildIntake({
    source: "sample",
    fileName: sample.fileName,
    mimeType: "application/pdf",
    bytes,
    sampleId: sample.id,
  });
}

export async function intakeFromFormData(
  formData: FormData,
): Promise<IntakeResult> {
  const files = formData.getAll("file");
  const sampleIds = formData.getAll("sampleId");

  if (files.length > 1 || sampleIds.length > 1) {
    throw new PipelineError(
      "INVALID_REQUEST",
      400,
      false,
      "Send exactly one PDF file or one sample ID.",
    );
  }

  const hasFile = files.length === 1;
  const hasSample = sampleIds.length === 1;

  if (hasFile === hasSample) {
    throw new PipelineError(
      "INVALID_REQUEST",
      400,
      false,
      "Send exactly one PDF file or one sample ID.",
    );
  }

  if (hasFile) {
    const file = files[0];

    if (!isFile(file)) {
      throw new PipelineError(
        "INVALID_REQUEST",
        400,
        false,
        "The file field must contain a PDF file.",
      );
    }

    return intakeFromFile(file);
  }

  const sampleId = sampleIds[0];

  if (typeof sampleId !== "string" || sampleId.length === 0) {
    throw new PipelineError(
      "INVALID_REQUEST",
      400,
      false,
      "The sampleId field must be a non-empty string.",
    );
  }

  return intakeFromSample(sampleId);
}
