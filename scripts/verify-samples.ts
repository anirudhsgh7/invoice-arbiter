import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { PDFDocument } from "pdf-lib";
import { extractImages, extractText } from "unpdf";

import { sampleCatalog } from "../lib/samples";

const MAX_SIZE = 4_194_304;

const expectedTokens: Record<string, string[]> = {
  happy: ["SIS-2026-0417", "PO-1042", "INR 4,72,000.00", "29AAACS1234A1Z5"],
  duplicate: ["BL-8841", "PO-4108", "INR 1,24,000.00"],
  "split-overrun": ["CF-2274", "PO-3011", "INR 6,30,000.00"],
  "ambiguous-po": ["MI-9912", "INR 8,41,000.00"],
  "price-variance": ["CF-2281", "PO-3011", "INR 5,50,000.00"],
  "quantity-mismatch": [
    "MPM-2026-0518",
    "PO-2087",
    "INR 3,20,000.00",
  ],
  "gst-mismatch": [
    "MPM-2026-0602",
    "PO-2087",
    "INR 2,40,000.00",
  ],
  "missing-po": ["SIS-2026-0603", "PO-9999", "INR 1,18,000.00"],
  "closed-po": ["SC-7716", "PO-6004", "INR 1,48,000.00"],
};

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function normalizeText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function sha256(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

async function main() {
  assert(sampleCatalog.length === 10, "Expected exactly ten samples.");
  assert(
    new Set(sampleCatalog.map((sample) => sample.id)).size === 10,
    "Sample IDs must be unique.",
  );
  assert(
    new Set(sampleCatalog.map((sample) => sample.fileName)).size === 10,
    "Sample file names must be unique.",
  );
  assert(
    sampleCatalog.every((sample) => sample.demoOrder > 0),
    "Every sample needs a positive demo order.",
  );
  assert(
    new Set(sampleCatalog.map((sample) => sample.demoOrder)).size === 10,
    "Sample demo order values must be unique.",
  );

  const hashes = new Set<string>();

  for (const sample of sampleCatalog) {
    assert(
      sample.expected.vendorName === sample.invoice.vendorName,
      `${sample.id}: expected vendor does not match invoice fixture.`,
    );
    assert(
      sample.expected.poNumber === sample.invoice.poNumber,
      `${sample.id}: expected PO does not match invoice fixture.`,
    );
    assert(
      sample.expected.invoiceNumber === sample.invoice.invoiceNumber,
      `${sample.id}: expected invoice number does not match fixture.`,
    );
    assert(
      sample.expected.totalCents === sample.invoice.totalCents,
      `${sample.id}: expected total does not match fixture.`,
    );
    assert(
      sample.expected.extractionMethod ===
        (sample.renderMode === "scan" ? "vision" : "text"),
      `${sample.id}: extraction method does not match render mode.`,
    );
    assert(
      sample.expected.reasonCodes.length > 0,
      `${sample.id}: at least one expected reason code is required.`,
    );

    if (sample.id === "duplicate") {
      assert(
        sample.expected.duplicateOfInvoiceNumber ===
          sample.invoice.invoiceNumber,
        "Duplicate sample must reference its own invoice number.",
      );
    }

    if (sample.id === "split-overrun") {
      const split = sample.expected.split;
      assert(split, "Split scenario must include cumulative expectations.");
      assert(
        split.overageCents ===
          sample.invoice.totalCents - split.remainingBeforeCents,
        "Split overage must equal invoice total minus remaining balance.",
      );
      assert(
        sample.invoice.totalCents >
          split.remainingBeforeCents + split.toleranceCents,
        "Split invoice must exceed remaining balance plus tolerance.",
      );
    }

    if (sample.id === "ambiguous-po") {
      assert(
        sample.expected.candidatePoNumbers?.length === 2,
        "Ambiguous PO scenario must list two candidate POs.",
      );
    }

    const filePath = join(process.cwd(), "public", "samples", sample.fileName);
    const bytes = new Uint8Array(await readFile(filePath));
    const fileSize = bytes.byteLength;

    assert(
      Buffer.from(bytes.subarray(0, 5)).toString("utf8") === "%PDF-",
      `${sample.fileName}: missing PDF signature.`,
    );
    assert(
      fileSize <= MAX_SIZE,
      `${sample.fileName}: ${fileSize} bytes exceeds 4 MB.`,
    );

    const document = await PDFDocument.load(bytes.slice());
    assert(
      document.getPageCount() === 1,
      `${sample.fileName}: expected exactly one page.`,
    );

    const hash = sha256(bytes);
    assert(!hashes.has(hash), `${sample.fileName}: duplicate SHA-256 hash.`);
    hashes.add(hash);

    const extracted = await extractText(bytes.slice(), { mergePages: true });
    const text = normalizeText(extracted.text);

    if (sample.renderMode === "scan") {
      assert(
        text.replace(/\s/g, "").length < 20,
        `${sample.fileName}: scanned PDF contains a text layer.`,
      );
      const images = await extractImages(bytes.slice(), 1);
      assert(
        images.length > 0,
        `${sample.fileName}: scanned PDF does not contain an image.`,
      );
    } else {
      assert(
        text.length > 50,
        `${sample.fileName}: digital PDF has no usable text layer.`,
      );

      for (const token of expectedTokens[sample.id] ?? []) {
        assert(
          text.includes(token),
          `${sample.fileName}: expected text "${token}" not found.`,
        );
      }
    }

    if (sample.id === "ambiguous-po") {
      assert(
        !text.includes("PO-"),
        `${sample.fileName}: ambiguous sample must not contain a PO reference.`,
      );
    }

    console.log(
      `${sample.fileName}  ${(fileSize / 1024).toFixed(1)} KB  ${sample.renderMode}  ${hash.slice(0, 12)}`,
    );
  }

  console.log(
    `Sample verification passed: ${sampleCatalog.length} files, unique hashes, valid text/image layers.`,
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Sample verification failed: ${message}`);
  process.exitCode = 1;
});
