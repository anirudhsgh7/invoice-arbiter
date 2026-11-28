import "./load-env";

import { formatCents } from "../lib/run/format";
import { assertApiKeyConfigured } from "../lib/ai/gemini";
import type { InvoiceFixture } from "../lib/samples";
import { sampleCatalog } from "../lib/samples";
import {
  normalizeInvoiceNumber,
  normalizePoNumber,
  normalizeVendorName,
} from "../lib/validation/normalize";
import { extractInvoice } from "../lib/pipeline/extract";
import {
  intakeFromSample,
} from "../lib/pipeline/intake";
import type { IntakeResult, ExtractionOutcome } from "../lib/pipeline/types";
import {
  generateSamplePdf,
  sha256,
} from "./lib/sample-pdf";
import {
  evalProbes,
  type EvalProbe,
} from "./lib/eval-probes";

type ExpectedExtraction = {
  vendorName: string | null;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  poNumber: string | null;
  currency: string;
  subtotalCents: number;
  taxCents: number;
  shippingCents: number;
  totalCents: number;
  lineAmountsCents: number[];
  method: "text" | "vision";
};

type EvalCase = {
  id: string;
  label: string;
  intake: IntakeResult;
  expected: ExpectedExtraction;
};

type CaseResult = {
  id: string;
  label: string;
  ok: boolean;
  method: string;
  model: string;
  totalTokens: number | null;
  totalCents: number | null;
  checks: Record<string, boolean>;
  failures: string[];
};

type MetricKey =
  | "documentType"
  | "vendorName"
  | "invoiceNumber"
  | "invoiceDate"
  | "dueDate"
  | "poNumber"
  | "currency"
  | "subtotal"
  | "tax"
  | "shipping"
  | "total"
  | "lineCount"
  | "lineAmounts";

const METRIC_LABELS: Record<MetricKey, string> = {
  documentType: "document type",
  vendorName: "vendor",
  invoiceNumber: "invoice number",
  invoiceDate: "invoice date",
  dueDate: "due date",
  poNumber: "PO reference",
  currency: "currency",
  subtotal: "subtotal",
  tax: "tax",
  shipping: "shipping",
  total: "total",
  lineCount: "line count",
  lineAmounts: "line amounts",
};

function expectedFromSample(
  sample: (typeof sampleCatalog)[number],
): ExpectedExtraction {
  const invoice: InvoiceFixture = sample.invoice;

  return {
    vendorName: invoice.vendorName,
    invoiceNumber: invoice.invoiceNumber,
    invoiceDate: invoice.invoiceDate,
    dueDate: invoice.dueDate,
    poNumber: invoice.poNumber,
    currency: invoice.currency,
    subtotalCents: invoice.subtotalCents,
    taxCents: invoice.taxCents,
    shippingCents: invoice.shippingCents,
    totalCents: invoice.totalCents,
    lineAmountsCents: invoice.lineItems.map(
      (line) => line.amountCents,
    ),
    method: sample.renderMode === "scan" ? "vision" : "text",
  };
}

function expectedFromProbe(probe: EvalProbe): ExpectedExtraction {
  return {
    vendorName: probe.expected.vendorName,
    invoiceNumber: probe.expected.invoiceNumber,
    invoiceDate: probe.expected.invoiceDate,
    dueDate: probe.expected.dueDate,
    poNumber: probe.expected.poNumber,
    currency: "USD",
    subtotalCents: probe.expected.subtotalCents,
    taxCents: probe.expected.taxCents,
    shippingCents: probe.expected.shippingCents,
    totalCents: probe.expected.totalCents,
    lineAmountsCents: probe.expected.lineAmountsCents,
    method: probe.renderMode === "scan" ? "vision" : "text",
  };
}

async function probeIntake(
  probe: EvalProbe,
): Promise<IntakeResult> {
  const bytes = await generateSamplePdf(probe);

  return {
    source: "upload",
    fileName: `eval-${probe.id}.pdf`,
    mimeType: "application/pdf",
    bytes,
    sizeBytes: bytes.byteLength,
    sha256: sha256(bytes),
    sampleId: null,
  };
}

function amountsEqual(
  actual: number[],
  expected: number[],
): boolean {
  return (
    actual.length === expected.length &&
    actual.every((value, index) => value === expected[index])
  );
}

function evaluate(
  expected: ExpectedExtraction,
  outcome: ExtractionOutcome,
): { checks: Record<string, boolean>; failures: string[] } {
  const extraction = outcome.extraction;
  const checks: Record<MetricKey, boolean> = {
    documentType: extraction.documentType === "invoice",
    vendorName:
      normalizeVendorName(extraction.vendorName) ===
      normalizeVendorName(expected.vendorName),
    invoiceNumber:
      normalizeInvoiceNumber(extraction.invoiceNumber) ===
      normalizeInvoiceNumber(expected.invoiceNumber),
    invoiceDate: extraction.invoiceDate === expected.invoiceDate,
    dueDate: extraction.dueDate === expected.dueDate,
    poNumber:
      normalizePoNumber(extraction.poNumber) ===
      normalizePoNumber(expected.poNumber),
    currency: extraction.currency === expected.currency,
    subtotal: extraction.subtotalCents === expected.subtotalCents,
    tax: extraction.taxCents === expected.taxCents,
    shipping: extraction.shippingCents === expected.shippingCents,
    total: extraction.totalCents === expected.totalCents,
    lineCount:
      extraction.lineItems.length === expected.lineAmountsCents.length,
    lineAmounts: amountsEqual(
      extraction.lineItems.map(
        (line) => line.amountCents ?? -1,
      ),
      expected.lineAmountsCents,
    ),
  };
  const failures = Object.entries(checks)
    .filter(([, passed]) => !passed)
    .map(([key]) => METRIC_LABELS[key as MetricKey]);

  return { checks, failures };
}

async function runCase(
  testCase: EvalCase,
): Promise<CaseResult> {
  const startedAt = Date.now();

  try {
    const result = await extractInvoice(
      testCase.intake,
      startedAt,
    );

    if (!result.ok) {
      return {
        id: testCase.id,
        label: testCase.label,
        ok: false,
        method: result.failure.read?.method ?? "—",
        model: result.failure.model ?? "—",
        totalTokens: result.failure.usage.totalTokens,
        totalCents: null,
        checks: {},
        failures: [
          `${result.failure.error.code}: ${result.failure.error.message}`,
        ],
      };
    }

    const outcome = result.outcome;
    const { checks, failures } = evaluate(
      testCase.expected,
      outcome,
    );
    const methodOk = outcome.read.method === testCase.expected.method;

    return {
      id: testCase.id,
      label: testCase.label,
      ok: failures.length === 0 && methodOk,
      method: outcome.read.method,
      model: outcome.model,
      totalTokens: outcome.usage.totalTokens,
      totalCents: outcome.extraction.totalCents,
      checks: {
        ...checks,
        method: methodOk,
      },
      failures: methodOk
        ? failures
        : [...failures, "extraction method"],
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : String(error);

    return {
      id: testCase.id,
      label: testCase.label,
      ok: false,
      method: "—",
      model: "—",
      totalTokens: null,
      totalCents: null,
      checks: {},
      failures: [message],
    };
  }
}

function percentage(passed: number, total: number): string {
  return `${passed}/${total}`;
}

function printSummary(results: CaseResult[]): number {
  const total = results.length;
  const succeeded = results.filter((result) => result.ok).length;
  const metricKeys: MetricKey[] = [
    "documentType",
    "vendorName",
    "invoiceNumber",
    "invoiceDate",
    "dueDate",
    "poNumber",
    "currency",
    "subtotal",
    "tax",
    "shipping",
    "total",
    "lineCount",
    "lineAmounts",
  ];

  console.log("");
  console.log(
    `${total} invoices · ${succeeded}/${total} extraction cases passed`,
  );

  for (const key of metricKeys) {
    const passed = results.filter(
      (result) => result.checks[key] === true,
    ).length;

    console.log(
      `${METRIC_LABELS[key].padEnd(14)} ${percentage(passed, total)}`,
    );
  }

  const methodPassed = results.filter(
    (result) => result.checks.method === true,
  ).length;
  console.log(`method         ${percentage(methodPassed, total)}`);

  const mandatory = [
    results.every((result) => result.checks.documentType === true),
    results.every((result) => result.checks.currency === true),
    results.every((result) => result.checks.total === true),
    results.every((result) => result.ok),
  ];
  const thresholds: Array<[MetricKey, number]> = [
    ["vendorName", 9],
    ["invoiceNumber", 9],
    ["invoiceDate", 9],
    ["dueDate", 9],
    ["poNumber", 9],
    ["subtotal", 9],
    ["tax", 9],
    ["shipping", 9],
    ["lineCount", 9],
    ["lineAmounts", 9],
  ];

  let failed = !mandatory.every(Boolean);

  for (const [key, minimum] of thresholds) {
    const passed = results.filter(
      (result) => result.checks[key] === true,
    ).length;

    if (passed < minimum) {
      console.error(
        `FAIL ${METRIC_LABELS[key]}: ${passed}/${total}, expected at least ${minimum}.`,
      );
      failed = true;
    }
  }

  if (failed) {
    console.error("Extraction eval failed.");
    return 1;
  }

  console.log("Extraction eval passed.");
  return 0;
}

async function main(): Promise<void> {
  assertApiKeyConfigured();

  const cases: EvalCase[] = [];

  for (const sample of sampleCatalog) {
    cases.push({
      id: sample.id,
      label: sample.title,
      intake: await intakeFromSample(sample.id),
      expected: expectedFromSample(sample),
    });
  }

  for (const probe of evalProbes) {
    cases.push({
      id: probe.id,
      label: probe.title,
      intake: await probeIntake(probe),
      expected: expectedFromProbe(probe),
    });
  }

  console.log(
    `Running ${cases.length} real Gemini extraction cases. This is not part of npm test.`,
  );

  const results: CaseResult[] = [];

  for (const testCase of cases) {
    const result = await runCase(testCase);
    results.push(result);

    console.log(
      [
        testCase.id.padEnd(24),
        result.method.padEnd(6),
        (result.model ?? "—").padEnd(22),
        result.totalTokens === null
          ? "—"
          : `${result.totalTokens} tok`,
        result.totalCents === null
          ? "—"
          : formatCents(result.totalCents, "USD"),
        result.ok ? "PASS" : "FAIL",
        result.failures.length > 0
          ? result.failures.join(", ")
          : "",
      ].join("  "),
    );
  }

  process.exitCode = printSummary(results);
}

main().catch((error) => {
  const message =
    error instanceof Error ? error.message : String(error);

  console.error(`Extraction eval failed: ${message}`);
  process.exitCode = 1;
});
