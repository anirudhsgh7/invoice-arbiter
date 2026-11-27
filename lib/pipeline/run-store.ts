import "server-only";

import { getDb } from "@/lib/db";
import { runs } from "@/lib/db/schema";
import type { JsonObject, JsonValue } from "@/lib/db/json";

import { PROMPT_VERSION } from "../ai/prompt";
import type { DecisionResult } from "../decision/types";
import {
  PipelineError,
  databaseError,
  toFailureReason,
} from "./errors";
import type {
  AttemptAudit,
  ExtractionFailure,
  ExtractionOutcome,
  ProviderUsage,
} from "./types";
import type { ValidationResult } from "../validation/types";
import type { MatchingResult } from "../matching/types";

function jsonUsage(usage: ProviderUsage): JsonObject {
  return {
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    totalTokens: usage.totalTokens,
  };
}

function jsonAttempts(attempts: AttemptAudit[]): JsonObject[] {
  return attempts.map((attempt) => ({
    attempt: attempt.attempt,
    durationMs: attempt.durationMs,
    outcome: attempt.outcome,
    ...(attempt.errorCode ? { errorCode: attempt.errorCode } : {}),
    ...(attempt.retryable !== undefined
      ? { retryable: attempt.retryable }
      : {}),
    ...(attempt.structuredOutputs !== undefined
      ? { structuredOutputs: attempt.structuredOutputs }
      : {}),
    ...(attempt.usage ? { usage: jsonUsage(attempt.usage) } : {}),
  }));
}

function baseFileFields(
  intake: ExtractionOutcome["intake"] | ExtractionFailure["intake"],
) {
  return {
    source: intake.source,
    fileName: intake.fileName,
    fileMimeType: intake.mimeType,
    fileSizeBytes: intake.sizeBytes,
    fileHash: intake.sha256,
    fileData: Buffer.from(intake.bytes).toString("base64"),
  };
}

function jsonField(field: {
  value: string | null;
  confidence: number;
  evidence: string;
}): JsonObject {
  return {
    value: field.value === null ? null : field.value.slice(0, 300),
    confidence:
      Math.round(Math.min(1, Math.max(0, field.confidence)) * 1000) / 1000,
    evidence: field.evidence.slice(0, 500),
  };
}

function jsonLineItem(
  line: ExtractionOutcome["raw"]["lineItems"][number],
): JsonObject {
  return {
    description: line.description.slice(0, 300),
    quantity: line.quantity === null ? null : line.quantity.slice(0, 100),
    unitPrice: line.unitPrice === null ? null : line.unitPrice.slice(0, 100),
    amount: line.amount === null ? null : line.amount.slice(0, 100),
    confidence:
      Math.round(Math.min(1, Math.max(0, line.confidence)) * 1000) / 1000,
    evidence: line.evidence.slice(0, 500),
  };
}

function successExtractionJson(outcome: ExtractionOutcome): JsonObject {
  return {
    version: 1,
    promptVersion: outcome.promptVersion,
    model: outcome.model,
    inputMode: outcome.read.method,
    classification: {
      pageCount: outcome.read.pageCount,
      visibleTextLength: outcome.read.visibleTextLength,
      imageCoverage: outcome.read.imageCoverage,
      method: outcome.read.method,
    },
    config: {
      temperature: outcome.config.temperature,
      maxOutputTokens: outcome.config.maxOutputTokens,
      thinkingLevel: outcome.config.thinkingLevel,
      structuredOutputs: outcome.config.structuredOutputs,
    },
    fields: {
      documentType: jsonField(outcome.raw.documentType),
      vendorName: jsonField(outcome.raw.vendorName),
      invoiceNumber: jsonField(outcome.raw.invoiceNumber),
      invoiceDate: jsonField(outcome.raw.invoiceDate),
      dueDate: jsonField(outcome.raw.dueDate),
      poNumber: jsonField(outcome.raw.poNumber),
      currency: jsonField(outcome.raw.currency),
      taxMode: jsonField(outcome.raw.taxMode),
      subtotal: jsonField(outcome.raw.subtotal),
      tax: jsonField(outcome.raw.tax),
      shipping: jsonField(outcome.raw.shipping),
      total: jsonField(outcome.raw.total),
    },
    lineItems: outcome.raw.lineItems.slice(0, 50).map(jsonLineItem),
    totals: {
      subtotalCents: outcome.extraction.subtotalCents,
      taxCents: outcome.extraction.taxCents,
      shippingCents: outcome.extraction.shippingCents,
      totalCents: outcome.extraction.totalCents,
    },
    overallConfidence: outcome.extraction.confidence,
    notes: outcome.raw.notes.slice(0, 20).map((note) => note.slice(0, 300)),
    usage: jsonUsage(outcome.usage),
    attempts: jsonAttempts(outcome.attempts),
    warnings: [...outcome.read.warnings, ...outcome.extraction.warnings],
  };
}

function failureExtractionJson(failure: ExtractionFailure): JsonObject {
  return {
    version: 1,
    promptVersion:
      failure.attempts.length > 0 ? PROMPT_VERSION : null,
    model: failure.model,
    inputMode: failure.read?.method ?? null,
    failure: {
      code: failure.error.code,
      message: failure.error.message,
      retryable: failure.error.retryable,
    },
    attempts: jsonAttempts(failure.attempts),
    usage: jsonUsage(failure.usage),
    warnings: failure.read?.warnings ?? [],
  };
}

export async function persistSuccessfulRun(
  outcome: ExtractionOutcome,
  validation: ValidationResult,
  matching: MatchingResult,
  decision: DecisionResult,
): Promise<string> {
  try {
    const db = getDb();
    const [row] = await db
      .insert(runs)
      .values({
        ...baseFileFields(outcome.intake),
        status: "completed",
        decision: decision.status,
        confidence: decision.confidence.toFixed(3),
        duplicateOfRunId: decision.duplicate.originalRunId,
        source: outcome.intake.source,
        rawText: outcome.read.method === "text" ? outcome.read.text : null,
        extractionMethod: outcome.read.method,
        documentType: validation.normalized.documentType,
        invoiceNumber: outcome.extraction.invoiceNumber,
        normalizedInvoiceNumber:
          validation.normalized.normalizedInvoiceNumber,
        invoiceDate: validation.normalized.invoiceDate,
        dueDate: validation.normalized.dueDate,
        vendorId: matching.vendor.vendorId,
        poId: matching.purchaseOrder.poId,
        vendorNameRaw: outcome.extraction.vendorName,
        poNumberRaw: outcome.extraction.poNumber,
        currency: validation.normalized.currency,
        subtotalCents: validation.normalized.subtotalCents,
        taxCents: validation.normalized.taxCents,
        shippingCents: validation.normalized.shippingCents,
        totalCents: validation.normalized.totalCents,
        extractionJson: successExtractionJson(outcome),
        validationJson: validation as unknown as JsonObject,
        matchJson: matching as unknown as JsonObject,
        reasonsJson: decision.reasons as unknown as JsonValue,
        nextAction: decision.nextAction,
        model: outcome.model,
        promptVersion: outcome.promptVersion,
        rulesVersion: null,
        durationMs: outcome.durationMs,
        failureReason: null,
        createdAt: new Date(outcome.startedAt),
        completedAt: new Date(),
      })
      .returning({ id: runs.id });

    if (!row) {
      throw new Error("Run insert returned no row.");
    }

    return row.id;
  } catch (error) {
    throw error instanceof PipelineError ? error : databaseError(error);
  }
}

export async function persistFailedRun(
  failure: ExtractionFailure,
): Promise<string> {
  try {
    const db = getDb();
    const [row] = await db
      .insert(runs)
      .values({
        ...baseFileFields(failure.intake),
        status: "failed",
        decision: null,
        confidence: null,
        source: failure.intake.source,
        rawText:
          failure.read?.method === "text" ? failure.read.text : null,
        extractionMethod: failure.read?.method ?? null,
        documentType: null,
        invoiceNumber: null,
        normalizedInvoiceNumber: null,
        invoiceDate: null,
        dueDate: null,
        vendorNameRaw: null,
        poNumberRaw: null,
        currency: null,
        subtotalCents: null,
        taxCents: null,
        shippingCents: null,
        totalCents: null,
        extractionJson: failureExtractionJson(failure),
        validationJson: null,
        matchJson: null,
        reasonsJson: null,
        nextAction: null,
        model: failure.model,
        promptVersion:
          failure.attempts.length > 0 ? PROMPT_VERSION : null,
        rulesVersion: null,
        durationMs: failure.durationMs,
        failureReason: toFailureReason(failure.error),
        createdAt: new Date(failure.startedAt),
        completedAt: new Date(),
      })
      .returning({ id: runs.id });

    if (!row) {
      throw new Error("Run insert returned no row.");
    }

    return row.id;
  } catch (error) {
    throw error instanceof PipelineError ? error : databaseError(error);
  }
}
