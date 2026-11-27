import type { InvoiceExtraction } from "../ai/schema";
import type { PipelineError, PipelineErrorCode } from "./errors";
import type { SampleId } from "../samples";

export type IntakeSource = "upload" | "sample";

export type IntakeResult = {
  source: IntakeSource;
  fileName: string;
  mimeType: "application/pdf";
  bytes: Uint8Array;
  sizeBytes: number;
  sha256: string;
  sampleId: SampleId | null;
};

export type ReadResult = {
  pageCount: number;
  visibleTextLength: number;
  imageCoverage: number;
  text: string;
  method: "text" | "vision";
  warnings: string[];
};

export type ParsedLineItem = {
  description: string;
  quantity: string | null;
  unitPriceCents: number | null;
  amountCents: number | null;
  confidence: number;
  evidence: string;
};

export type DocumentType =
  | "invoice"
  | "credit_note"
  | "statement"
  | "other";

export type TaxMode = "separated" | "included" | "exempt" | "unknown";

export type ExtractionResult = {
  documentType: DocumentType;
  vendorName: string | null;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  poNumber: string | null;
  currency: string | null;
  taxMode: TaxMode;
  lineItems: ParsedLineItem[];
  subtotalCents: number | null;
  taxCents: number | null;
  shippingCents: number | null;
  totalCents: number | null;
  confidence: number;
  warnings: string[];
};

export type ProviderUsage = {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
};

export type AttemptAudit = {
  attempt: number;
  durationMs: number;
  outcome: "success" | "error";
  errorCode?: PipelineErrorCode;
  retryable?: boolean;
  structuredOutputs?: boolean;
  usage?: ProviderUsage;
};

export type ExtractionConfig = {
  temperature: number;
  maxOutputTokens: number;
  thinkingLevel: "low" | "medium";
  structuredOutputs: boolean;
};

export type ExtractionOutcome = {
  intake: IntakeResult;
  read: ReadResult;
  extraction: ExtractionResult;
  raw: InvoiceExtraction;
  model: string;
  promptVersion: string;
  usage: ProviderUsage;
  attempts: AttemptAudit[];
  config: ExtractionConfig;
  durationMs: number;
  startedAt: number;
};

export type ExtractionFailure = {
  intake: IntakeResult;
  read: ReadResult | null;
  error: PipelineError;
  attempts: AttemptAudit[];
  usage: ProviderUsage;
  model: string | null;
  durationMs: number;
  startedAt: number;
};

export type ExtractionRunResult =
  | { ok: true; outcome: ExtractionOutcome }
  | { ok: false; failure: ExtractionFailure };

export function emptyUsage(): ProviderUsage {
  return {
    inputTokens: null,
    outputTokens: null,
    totalTokens: null,
  };
}

export function sumUsage(
  usages: Array<ProviderUsage | undefined>,
): ProviderUsage {
  let inputTokens = 0;
  let outputTokens = 0;
  let totalTokens = 0;
  let hasInput = false;
  let hasOutput = false;
  let hasTotal = false;

  for (const usage of usages) {
    if (!usage) {
      continue;
    }

    if (usage.inputTokens !== null) {
      inputTokens += usage.inputTokens;
      hasInput = true;
    }

    if (usage.outputTokens !== null) {
      outputTokens += usage.outputTokens;
      hasOutput = true;
    }

    if (usage.totalTokens !== null) {
      totalTokens += usage.totalTokens;
      hasTotal = true;
    }
  }

  return {
    inputTokens: hasInput ? inputTokens : null,
    outputTokens: hasOutput ? outputTokens : null,
    totalTokens: hasTotal
      ? totalTokens
      : hasInput || hasOutput
        ? inputTokens + outputTokens
        : null,
  };
}
