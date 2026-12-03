import "./load-env";

import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import type { SampleDefinition, SampleId } from "../lib/samples";
import { sampleCatalog } from "../lib/samples";
import { assertApiKeyConfigured } from "../lib/ai/gemini";
import * as schema from "../lib/db/schema";
import { decideInvoice } from "../lib/decision/decision";
import { findDuplicate } from "../lib/decision/duplicate";
import { loadPreviousRuns } from "../lib/decision/repository";
import type {
  DecisionResult,
  PreviousRun,
} from "../lib/decision/types";
import { matchInvoice } from "../lib/matching/match";
import { loadMatchingDataset } from "../lib/matching/repository";
import type {
  MatchingDataset,
  MatchingResult,
} from "../lib/matching/types";
import { extractInvoice } from "../lib/pipeline/extract";
import { intakeFromSample } from "../lib/pipeline/intake";
import type {
  ExtractionOutcome,
  TaxMode,
} from "../lib/pipeline/types";
import {
  normalizeInvoiceNumber,
  normalizePoNumber,
  normalizeVendorName,
} from "../lib/validation/normalize";
import { currentUtcDate } from "../lib/validation/dates";
import type { ValidationResult } from "../lib/validation/types";
import { validateExtraction } from "../lib/validation/validate";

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

  if (
    label.includes("tax") ||
    label.includes("gst") ||
    label.includes("cgst") ||
    label.includes("sgst") ||
    label.includes("igst")
  ) {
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

function assertExtractionOutcome(
  sample: SampleDefinition,
  outcome: ExtractionOutcome,
): void {
  const extraction = outcome.extraction;

  assertEqual(outcome.read.method, sample.expected.extractionMethod, "method");
  assertEqual(extraction.documentType, "invoice", "document type");
  assertEqual(
    normalizeVendorName(extraction.vendorName),
    normalizeVendorName(sample.expected.vendorName),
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

function assertValidation(
  sample: SampleDefinition,
  validation: ValidationResult,
): void {
  assertEqual(
    validation.normalized.normalizedInvoiceNumber,
    normalizeInvoiceNumber(sample.expected.invoiceNumber),
    "normalized invoice number",
  );
  assertEqual(
    validation.normalized.normalizedPoNumber,
    normalizePoNumber(sample.expected.poNumber),
    "normalized PO number",
  );
  assertEqual(
    normalizeVendorName(validation.normalized.vendorName),
    normalizeVendorName(sample.expected.vendorName),
    "normalized vendor",
  );
  assertEqual(
    validation.normalized.currency,
    sample.invoice.currency,
    "normalized currency",
  );
  assertEqual(
    validation.normalized.taxMode,
    expectedTaxMode(sample),
    "normalized tax mode",
  );
  assertEqual(
    validation.normalized.invoiceDate,
    sample.invoice.invoiceDate,
    "normalized invoice date",
  );
  assertEqual(
    validation.normalized.dueDate,
    sample.invoice.dueDate,
    "normalized due date",
  );
  assertEqual(
    validation.normalized.subtotalCents,
    sample.invoice.subtotalCents,
    "normalized subtotal",
  );
  assertEqual(
    validation.normalized.taxCents,
    sample.invoice.taxCents,
    "normalized tax",
  );
  assertEqual(
    validation.normalized.shippingCents,
    sample.invoice.shippingCents,
    "normalized shipping",
  );
  assertEqual(
    validation.normalized.totalCents,
    sample.expected.totalCents,
    "normalized total",
  );
  assertEqual(
    validation.normalized.lineItems.length,
    sample.invoice.lineItems.length,
    "normalized line item count",
  );

  assert(
    validation.extractionQuality >= 0.8,
    `validation quality: expected at least 0.8, got ${validation.extractionQuality}`,
  );
  assertEqual(
    validation.rejectRecommended,
    false,
    "reject recommended",
  );

  if (sample.id === "missing-number-scan") {
    assertEqual(validation.reviewRequired, true, "review required");
    assertEqual(validation.issues.length, 1, "validation issue count");
    assertEqual(
      validation.issues[0]?.code,
      "MISSING_INVOICE_NUMBER",
      "validation issue",
    );
    assertEqual(validation.coverage, 0.857, "coverage");
  } else if (sample.id === "gst-mismatch") {
    assertEqual(validation.reviewRequired, true, "review required");
    assertEqual(validation.issues.length, 1, "validation issue count");
    assertEqual(
      validation.issues[0]?.code,
      "ARITHMETIC_MISMATCH",
      "validation issue",
    );
    assertEqual(validation.coverage, 1, "coverage");
  } else {
    assertEqual(validation.reviewRequired, false, "review required");
    assertEqual(validation.issues.length, 0, "validation issue count");
    assertEqual(validation.coverage, 1, "coverage");
  }
}

function assertMatching(
  sample: SampleDefinition,
  matching: MatchingResult,
): void {
  const issueCodes = matching.issues.map((issue) => issue.code);

  assertEqual(
    matching.rejectRecommended,
    sample.id === "closed-po",
    "matching reject recommended",
  );

  if (sample.id === "happy") {
    assertEqual(
      matching.vendor.name,
      "Sundara Industrial Supplies Pvt. Ltd.",
      "vendor",
    );
    assertEqual(matching.vendor.status, "approved", "vendor status");
    assert(matching.vendor.vendorId !== null, "vendor id");
    assertEqual(matching.purchaseOrder.poNumber, "PO-1042", "PO number");
    assertEqual(matching.purchaseOrder.method, "explicit", "PO method");
    assertEqual(
      matching.purchaseOrder.remainingCents,
      50_000_000,
      "remaining balance",
    );
    assertEqual(matching.issues.length, 0, "matching issues");
    assertEqual(matching.reviewRequired, false, "matching review");
    return;
  }

  if (sample.id === "missing-number-scan") {
    assertEqual(
      matching.vendor.name,
      "Meghdoot Print & Mail Pvt. Ltd.",
      "vendor",
    );
    assert(matching.vendor.vendorId !== null, "vendor id");
    assertEqual(matching.purchaseOrder.poNumber, "PO-2087", "PO number");
    assertEqual(
      matching.purchaseOrder.remainingCents,
      36_000_000,
      "remaining balance",
    );
    assertEqual(matching.issues.length, 0, "matching issues");
    assertEqual(matching.reviewRequired, false, "matching review");
    return;
  }

  if (sample.id === "duplicate") {
    assertEqual(
      matching.vendor.name,
      "Brightline Office Solutions Pvt. Ltd.",
      "vendor",
    );
    assert(matching.vendor.vendorId !== null, "vendor id");
    assertEqual(matching.purchaseOrder.poNumber, "PO-4108", "PO number");
    assertEqual(matching.purchaseOrder.billedCents, 12_400_000, "billed");
    assertEqual(
      matching.purchaseOrder.remainingCents,
      12_600_000,
      "remaining balance",
    );
    assertEqual(matching.issues.length, 0, "matching issues");
    assertEqual(matching.reviewRequired, false, "matching review");
    return;
  }

  if (sample.id === "split-overrun") {
    assertEqual(
      matching.vendor.name,
      "Cascade Facility Services Pvt. Ltd.",
      "vendor",
    );
    assert(matching.vendor.vendorId !== null, "vendor id");
    assertEqual(matching.purchaseOrder.poNumber, "PO-3011", "PO number");
    assertEqual(matching.purchaseOrder.billedCents, 60_000_000, "billed");
    assertEqual(
      matching.purchaseOrder.remainingCents,
      60_000_000,
      "remaining balance",
    );
    assertEqual(
      matching.purchaseOrder.toleranceCents,
      2_400_000,
      "tolerance",
    );
    assertEqual(
      matching.purchaseOrder.overRemainingCents,
      3_000_000,
      "over remaining",
    );
    assertEqual(
      matching.purchaseOrder.overToleranceCents,
      600_000,
      "over tolerance",
    );
    assert(issueCodes.includes("PO_OVER_REMAINING"), "PO over remaining");
    assert(
      !issueCodes.includes("LINE_PRICE_VARIANCE"),
      "E3 must not flag line price variance",
    );
    assertEqual(matching.reviewRequired, true, "matching review");
    return;
  }

  if (sample.id === "price-variance") {
    assertEqual(
      matching.vendor.name,
      "Cascade Facility Services Pvt. Ltd.",
      "vendor",
    );
    assertEqual(matching.purchaseOrder.poNumber, "PO-3011", "PO number");
    assert(issueCodes.includes("LINE_PRICE_VARIANCE"), "line price variance");
    assert(
      !issueCodes.includes("PO_OVER_REMAINING"),
      "price variance invoice is within the remaining balance",
    );
    assertEqual(matching.reviewRequired, true, "matching review");
    return;
  }

  if (sample.id === "quantity-mismatch") {
    assertEqual(
      matching.vendor.name,
      "Meghdoot Print & Mail Pvt. Ltd.",
      "vendor",
    );
    assertEqual(matching.purchaseOrder.poNumber, "PO-2087", "PO number");
    assert(issueCodes.includes("LINE_QTY_EXCEEDED"), "line quantity");
    assert(
      !issueCodes.includes("LINE_PRICE_VARIANCE"),
      "quantity mismatch keeps the unit price exact",
    );
    assertEqual(matching.reviewRequired, true, "matching review");
    return;
  }

  if (sample.id === "gst-mismatch") {
    assertEqual(
      matching.vendor.name,
      "Meghdoot Print & Mail Pvt. Ltd.",
      "vendor",
    );
    assertEqual(matching.purchaseOrder.poNumber, "PO-2087", "PO number");
    assertEqual(matching.issues.length, 0, "matching issues");
    assertEqual(matching.reviewRequired, false, "matching review");
    return;
  }

  if (sample.id === "missing-po") {
    assertEqual(
      matching.vendor.name,
      "Sundara Industrial Supplies Pvt. Ltd.",
      "vendor",
    );
    assertEqual(matching.purchaseOrder.poId, null, "PO");
    assert(issueCodes.includes("PO_NOT_FOUND"), "PO not found");
    assertEqual(matching.reviewRequired, true, "matching review");
    return;
  }

  if (sample.id === "closed-po") {
    assertEqual(
      matching.vendor.name,
      "Sahyadri Components Pvt. Ltd.",
      "vendor",
    );
    assertEqual(matching.purchaseOrder.poNumber, "PO-6004", "PO number");
    assert(issueCodes.includes("PO_CANCELED"), "PO canceled");
    assertEqual(matching.rejectRecommended, true, "matching reject");
    return;
  }

  assertEqual(sample.id, "ambiguous-po", "sample id");
  assertEqual(
    matching.vendor.name,
    "Meridian Industrial Supply Pvt. Ltd.",
    "vendor",
  );
  assert(matching.vendor.vendorId !== null, "vendor id");
  assertEqual(matching.purchaseOrder.poId, null, "PO");
  assertEqual(matching.purchaseOrder.method, "implied", "PO method");
  assertEqual(matching.purchaseOrder.ambiguous, true, "PO ambiguity");
  assertEqual(
    matching.purchaseOrder.candidates.length >= 2,
    true,
    "candidate count",
  );
  assertEqual(
    matching.purchaseOrder.candidates[0]?.poNumber,
    "PO-5018",
    "first candidate",
  );
  assertEqual(
    matching.purchaseOrder.candidates[1]?.poNumber,
    "PO-5021",
    "second candidate",
  );
  assert(
    matching.purchaseOrder.candidates.every(
      (candidate) => candidate.score >= 0.88,
    ),
    "every E4 candidate must be above the inference threshold",
  );
  assert(
    (matching.purchaseOrder.candidates[0]?.score ?? 0) -
      (matching.purchaseOrder.candidates[1]?.score ?? 0) <
      0.08,
    "E4 candidate margin must be below 0.08",
  );
  assert(issueCodes.includes("PO_AMBIGUOUS"), "PO ambiguity issue");
  assertEqual(matching.reviewRequired, true, "matching review");
}

function assertDecision(
  sample: SampleDefinition,
  decision: DecisionResult,
  previousRuns: PreviousRun[],
): void {
  const reasonCodes = decision.reasons.map((reason) => reason.code);

  assert(
    decision.confidence >= 0 && decision.confidence <= 1,
    `decision confidence out of range: ${decision.confidence}`,
  );
  assert(decision.reasons.length > 0, "decision must have at least one reason");
  assert(decision.nextAction.length > 0, "decision next action is empty");
  assert(decision.rationale.length > 0, "decision rationale is empty");

  if (sample.id === "happy") {
    assertEqual(decision.status, "auto_approved", "decision status");
    assertEqual(reasonCodes[0], "ALL_CHECKS_PASSED", "decision reason");
    assertEqual(decision.nextAction, "Queued for payment.", "next action");
    assertEqual(decision.duplicate.found, false, "duplicate");
    assert(
      decision.confidence >= 0.85,
      `happy confidence below threshold: ${decision.confidence}`,
    );
    return;
  }

  if (sample.id === "missing-number-scan") {
    assertEqual(decision.status, "needs_review", "decision status");
    assert(reasonCodes.includes("MISSING_INVOICE_NUMBER"), "missing number");
    assert(
      !reasonCodes.some((code) =>
        [
          "DOCUMENT_NOT_INVOICE",
          "DUPLICATE_FILE",
          "DUPLICATE_INVOICE_NUMBER",
          "VENDOR_BLOCKED",
          "PO_CANCELED",
        ].includes(code),
      ),
      "E1 must not contain a reject reason",
    );
    assertEqual(
      decision.nextAction,
      "Request the missing invoice information from the vendor.",
      "next action",
    );
    return;
  }

  if (sample.id === "duplicate") {
    const original = previousRuns.find(
      (run) =>
        run.invoiceNumber === "BL-8841" &&
        run.decision === "auto_approved",
    );

    assert(original, "seeded BL-8841 original is missing");
    assertEqual(decision.status, "rejected", "decision status");
    assert(
      reasonCodes.includes("DUPLICATE_INVOICE_NUMBER"),
      "duplicate invoice reason",
    );
    assertEqual(decision.duplicate.found, true, "duplicate found");
    assertEqual(
      decision.duplicate.type,
      "invoice_number",
      "duplicate type",
    );
    assertEqual(
      decision.duplicate.originalRunId,
      original.id,
      "duplicate original",
    );
    assertEqual(
      decision.nextAction,
      "Do not pay. This is a duplicate submission.",
      "next action",
    );
    return;
  }

  if (sample.id === "split-overrun") {
    assertEqual(decision.status, "needs_review", "decision status");
    assert(
      reasonCodes.includes("PO_OVER_REMAINING"),
      "PO over remaining reason",
    );
    assertEqual(
      decision.nextAction,
      "Review the PO remaining balance or split the invoice.",
      "next action",
    );
    return;
  }

  if (sample.id === "price-variance") {
    assertEqual(decision.status, "needs_review", "decision status");
    assert(
      reasonCodes.includes("LINE_PRICE_VARIANCE"),
      "line price variance reason",
    );
    assertEqual(
      decision.nextAction,
      "Review the line items against the purchase order.",
      "next action",
    );
    return;
  }

  if (sample.id === "quantity-mismatch") {
    assertEqual(decision.status, "needs_review", "decision status");
    assert(
      reasonCodes.includes("LINE_QTY_EXCEEDED"),
      "line quantity reason",
    );
    assertEqual(
      decision.nextAction,
      "Review the line items against the purchase order.",
      "next action",
    );
    return;
  }

  if (sample.id === "gst-mismatch") {
    assertEqual(decision.status, "needs_review", "decision status");
    assert(
      reasonCodes.includes("ARITHMETIC_MISMATCH"),
      "arithmetic mismatch reason",
    );
    assertEqual(
      decision.nextAction,
      "Confirm the invoice arithmetic with the vendor.",
      "next action",
    );
    return;
  }

  if (sample.id === "missing-po") {
    assertEqual(decision.status, "needs_review", "decision status");
    assert(reasonCodes.includes("PO_NOT_FOUND"), "PO not found reason");
    assertEqual(
      decision.nextAction,
      "Confirm the purchase order and its remaining balance.",
      "next action",
    );
    return;
  }

  if (sample.id === "closed-po") {
    assertEqual(decision.status, "rejected", "decision status");
    assert(reasonCodes.includes("PO_CANCELED"), "PO canceled reason");
    assertEqual(
      decision.nextAction,
      "Do not pay. The purchase order is closed or canceled.",
      "next action",
    );
    return;
  }

  assertEqual(sample.id, "ambiguous-po", "sample id");
  assertEqual(decision.status, "needs_review", "decision status");
  assert(reasonCodes.includes("PO_AMBIGUOUS"), "PO ambiguity reason");
  assertEqual(
    decision.nextAction,
    "Confirm the purchase order reference or resolve the candidate ambiguity.",
    "next action",
  );
}

function formatMoney(cents: number | null): string {
  if (cents === null) {
    return "n/a";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(cents / 100);
}

function formatTokens(tokens: number | null): string {
  return tokens === null ? "n/a" : tokens.toLocaleString("en-IN");
}

function sanitizedOutcome(
  outcome: ExtractionOutcome,
  validation: ValidationResult,
  matching: MatchingResult,
  decision: DecisionResult,
) {
  return {
    read: {
      method: outcome.read.method,
      pageCount: outcome.read.pageCount,
      visibleTextLength: outcome.read.visibleTextLength,
      imageCoverage: outcome.read.imageCoverage,
    },
    extraction: outcome.extraction,
    validation,
    matching,
    decision,
    provider: {
      model: outcome.model,
      promptVersion: outcome.promptVersion,
      usage: outcome.usage,
      durationMs: outcome.durationMs,
      attempts: outcome.attempts,
    },
  };
}

async function runSamples(
  options: CliOptions,
  dataset: MatchingDataset,
  previousRuns: PreviousRun[],
): Promise<void> {
  const evaluatedOn = currentUtcDate();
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

      assertExtractionOutcome(sample, result.outcome);

      const validation = validateExtraction({
        raw: result.outcome.raw,
        extraction: result.outcome.extraction,
      });

      assertValidation(sample, validation);

      const matching = matchInvoice({ validation, dataset });
      assertMatching(sample, matching);

      const duplicate = findDuplicate(
        {
          fileHash: intake.sha256,
          vendorId: matching.vendor.vendorId,
          normalizedInvoiceNumber:
            validation.normalized.normalizedInvoiceNumber,
          today: evaluatedOn,
        },
        previousRuns,
      );
      const decision = decideInvoice({
        validation,
        matching,
        duplicate,
      });
      assertDecision(sample, decision, previousRuns);

      results.push({
        sampleId: sample.id,
        ok: true,
        ...sanitizedOutcome(
          result.outcome,
          validation,
          matching,
          decision,
        ),
      });

      passed += 1;

      if (!options.json) {
        const outcome = result.outcome;
        const poLabel =
          matching.purchaseOrder.poNumber ??
          (matching.purchaseOrder.ambiguous ? "AMBIG" : "none");
        console.log(
          [
            sample.id.padEnd(22),
            outcome.read.method.padEnd(6),
            outcome.model.padEnd(20),
            `${(outcome.durationMs / 1000).toFixed(1)}s`,
            `${formatTokens(outcome.usage.totalTokens)} tok`,
            formatMoney(outcome.extraction.totalCents),
            `q=${validation.extractionQuality.toFixed(3)}`,
            validation.reviewRequired ? "REVIEW" : "OK",
            `po=${poLabel}`,
            matching.reviewRequired ? "M-REVIEW" : "M-OK",
            `d=${decision.status}`,
            `c=${decision.confidence.toFixed(3)}`,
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

async function main(): Promise<void> {
  const options = parseArgs();
  assertApiKeyConfigured();

  const connectionString = process.env.DATABASE_URL_UNPOOLED;

  assert(
    connectionString,
    "Database is not configured. Add DATABASE_URL_UNPOOLED to .env.local.",
  );

  const client = new Client({ connectionString });
  await client.connect();

  try {
    const db = drizzle(client, { schema });
    const dataset = await loadMatchingDataset(db);
    const previousRuns = await loadPreviousRuns(db);
    await runSamples(options, dataset, previousRuns);
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Extraction verification failed: ${message}`);
  process.exitCode = 1;
});
