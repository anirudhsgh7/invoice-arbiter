import "./load-env";

import type { SampleDefinition, SampleId } from "../lib/samples";
import { sampleCatalog } from "../lib/samples";
import { assertApiKeyConfigured } from "../lib/ai/gemini";
import { extractInvoice } from "../lib/pipeline/extract";
import { intakeFromSample } from "../lib/pipeline/intake";
import type {
  ExtractionOutcome,
  TaxMode,
} from "../lib/pipeline/types";

type CliOptions = {
  sampleId: SampleId | null;
  json: boolean;
};

function parseArgs(): CliOptions {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const sampleIndex = args.indexOf("--sample");
  let sampleId: SampleId | null = null;

  if (sampleIndex >= 0) {
    const value = args[sampleIndex + 1];

    if (!value || value.startsWith("--")) {
      throw new Error("--sample requires a sample ID.");
    }

    sampleId = value as SampleId;
  }

  return { sampleId, json };
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual(
  actual: unknown,
  expected: unknown,
  label: string,
): void {
  assert(
    Object.is(actual, expected),
    `${label}: expected ${String(expected)}, got ${String(actual)}`,
  );
}

function normalizeName(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeInvoiceNumber(value: string | null): string | null {
  return value === null ? null : value.toUpperCase().replace(/\s+/g, "");
}

function normalizePoNumber(value: string | null): string | null {
  return value === null ? null : value.toUpperCase().replace(/[\s-]+/g, "");
}

function quantityNumber(value: string | null): number | null {
  if (value === null) {
    return null;
  }

  const parsed = Number(value.replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : null;
}

function expectedTaxMode(sample: SampleDefinition): TaxMode {
  const label = sample.invoice.taxLabel.toLowerCase();

  if (label.includes("exempt")) {
    return "exempt";
  }

  if (label.includes("included")) {
    return "included";
  }

  if (label.includes("tax")) {
    return "separated";
  }

  return "unknown";
}

function assertConfidence(value: number, label: string): void {
  assert(
    Number.isFinite(value) && value >= 0 && value <= 1,
    `${label}: confidence must be between 0 and 1, got ${value}`,
  );
}

function validateOutcome(
  sample: SampleDefinition,
  outcome: ExtractionOutcome,
): void {
  const extraction = outcome.extraction;

  assertEqual(outcome.read.method, sample.expected.extractionMethod, "method");
  assertEqual(extraction.documentType, "invoice", "document type");
  assertEqual(
    normalizeName(extraction.vendorName),
    normalizeName(sample.expected.vendorName),
    "vendor",
  );
  assertEqual(
    normalizeInvoiceNumber(extraction.invoiceNumber),
    normalizeInvoiceNumber(sample.expected.invoiceNumber),
    "invoice number",
  );
  assertEqual(
    normalizePoNumber(extraction.poNumber),
    normalizePoNumber(sample.expected.poNumber),
    "PO number",
  );
  assertEqual(
    extraction.invoiceDate,
    sample.invoice.invoiceDate,
    "invoice date",
  );
  assertEqual(extraction.dueDate, sample.invoice.dueDate, "due date");
  assertEqual(extraction.currency, sample.invoice.currency, "currency");
  assertEqual(
    extraction.taxMode,
    expectedTaxMode(sample),
    "tax mode",
  );
  assertEqual(
    extraction.subtotalCents,
    sample.invoice.subtotalCents,
    "subtotal",
  );
  assertEqual(extraction.taxCents, sample.invoice.taxCents, "tax");
  assertEqual(
    extraction.shippingCents,
    sample.invoice.shippingCents,
    "shipping",
  );
  assertEqual(extraction.totalCents, sample.invoice.totalCents, "total");
  assertEqual(
    extraction.lineItems.length,
    sample.invoice.lineItems.length,
    "line item count",
  );

  for (const [index, expectedLine] of sample.invoice.lineItems.entries()) {
    const actualLine = extraction.lineItems[index];

    assert(actualLine, `line ${index + 1}: missing line item`);
    assertEqual(
      normalizeName(actualLine.description),
      normalizeName(expectedLine.description),
      `line ${index + 1} description`,
    );
    assertEqual(
      quantityNumber(actualLine.quantity),
      quantityNumber(expectedLine.quantity),
      `line ${index + 1} quantity`,
    );
    assertEqual(
      actualLine.unitPriceCents,
      expectedLine.unitPriceCents,
      `line ${index + 1} unit price`,
    );
    assertEqual(
      actualLine.amountCents,
      expectedLine.amountCents,
      `line ${index + 1} amount`,
    );
  }

  assertConfidence(extraction.confidence, "overall confidence");

  for (const [index, line] of extraction.lineItems.entries()) {
    assertConfidence(line.confidence, `line ${index + 1} confidence`);
  }

  const evidenceFields: Array<[string, { value: unknown; evidence: string }]> =
    [
      ["vendorName", outcome.raw.vendorName],
      ["invoiceNumber", outcome.raw.invoiceNumber],
      ["invoiceDate", outcome.raw.invoiceDate],
      ["total", outcome.raw.total],
    ];

  for (const [label, field] of evidenceFields) {
    if (field.value !== null && String(field.value).trim().length > 0) {
      assert(
        field.evidence.trim().length > 0,
        `${label}: non-null value is missing evidence`,
      );
    }
  }

  for (const forbidden of [
    "decision",
    "approved",
    "rejected",
    "needs_review",
    "nextAction",
    "pay",
  ]) {
    assert(
      !(forbidden in extraction),
      `extraction must not contain a ${forbidden} field`,
    );
  }
}

function formatMoney(cents: number | null): string {
  if (cents === null) {
    return "n/a";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

function formatTokens(tokens: number | null): string {
  return tokens === null ? "n/a" : tokens.toLocaleString("en-US");
}

function sanitizedOutcome(outcome: ExtractionOutcome) {
  return {
    read: {
      method: outcome.read.method,
      pageCount: outcome.read.pageCount,
      visibleTextLength: outcome.read.visibleTextLength,
      imageCoverage: outcome.read.imageCoverage,
    },
    extraction: outcome.extraction,
    provider: {
      model: outcome.model,
      promptVersion: outcome.promptVersion,
      usage: outcome.usage,
      durationMs: outcome.durationMs,
      attempts: outcome.attempts,
    },
  };
}

async function main(): Promise<void> {
  const options = parseArgs();
  assertApiKeyConfigured();

  const samples = options.sampleId
    ? sampleCatalog.filter((sample) => sample.id === options.sampleId)
    : sampleCatalog;

  assert(
    samples.length > 0,
    `Unknown sample: ${options.sampleId}. Valid IDs: ${sampleCatalog
      .map((sample) => sample.id)
      .join(", ")}`,
  );

  let passed = 0;
  const results: unknown[] = [];

  for (const sample of samples) {
    const startedAt = Date.now();

    try {
      const intake = await intakeFromSample(sample.id);
      const result = await extractInvoice(intake, startedAt);

      if (!result.ok) {
        const failure = {
          sampleId: sample.id,
          ok: false,
          error: {
            code: result.failure.error.code,
            message: result.failure.error.message,
            retryable: result.failure.error.retryable,
          },
        };

        results.push(failure);

        if (options.json) {
          continue;
        }

        console.error(
          `${sample.id.padEnd(22)} FAIL  ${failure.error.code}: ${failure.error.message}`,
        );
        continue;
      }

      validateOutcome(sample, result.outcome);

      results.push({
        sampleId: sample.id,
        ok: true,
        ...sanitizedOutcome(result.outcome),
      });

      passed += 1;

      if (!options.json) {
        const outcome = result.outcome;
        console.log(
          [
            sample.id.padEnd(22),
            outcome.read.method.padEnd(6),
            outcome.model.padEnd(20),
            `${(outcome.durationMs / 1000).toFixed(1)}s`,
            `${formatTokens(outcome.usage.totalTokens)} tok`,
            formatMoney(outcome.extraction.totalCents),
            "PASS",
          ].join("  "),
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      results.push({
        sampleId: sample.id,
        ok: false,
        error: {
          code: "ASSERTION_ERROR",
          message,
          retryable: false,
        },
      });

      if (!options.json) {
        console.error(`${sample.id.padEnd(22)} FAIL  ${message}`);
      }
    }
  }

  if (options.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log("");
    console.log(`${passed}/${samples.length} samples passed.`);
  }

  if (passed !== samples.length) {
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Extraction verification failed: ${message}`);
  process.exitCode = 1;
});
