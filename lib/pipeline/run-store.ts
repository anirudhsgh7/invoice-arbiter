import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { runEvents, runs } from "@/lib/db/schema";
import type { JsonObject, JsonValue } from "@/lib/db/json";

import { PROMPT_VERSION } from "../ai/prompt";
import type { DecisionResult } from "../decision/types";
import type { MatchingResult } from "../matching/types";
import type { RuleSnapshot } from "../rules/types";
import type { ValidationResult } from "../validation/types";
import {
  PipelineError,
  databaseError,
  toFailureReason,
} from "./errors";
import {
  toRunEventRow,
  type RunEventEnvelope,
} from "./events";
import type {
  AttemptAudit,
  ExtractionFailure,
  ExtractionOutcome,
  IntakeResult,
  ProviderUsage,
  ReadResult,
} from "./types";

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

function baseFileFields(intake: IntakeResult) {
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

function selectedRead(input: {
  outcome: ExtractionOutcome | null;
  extractionFailure: ExtractionFailure | null;
}): ReadResult | null {
  return input.outcome?.read ?? input.extractionFailure?.read ?? null;
}

function extractionJson(input: {
  outcome: ExtractionOutcome | null;
  extractionFailure: ExtractionFailure | null;
}): JsonObject | null {
  if (input.outcome) {
    return successExtractionJson(input.outcome);
  }

  if (input.extractionFailure) {
    return failureExtractionJson(input.extractionFailure);
  }

  return null;
}

function modelId(input: {
  outcome: ExtractionOutcome | null;
  extractionFailure: ExtractionFailure | null;
}): string | null {
  return input.outcome?.model ?? input.extractionFailure?.model ?? null;
}

function promptVersion(input: {
  outcome: ExtractionOutcome | null;
  extractionFailure: ExtractionFailure | null;
}): string | null {
  if (input.outcome) {
    return input.outcome.promptVersion;
  }

  return input.extractionFailure &&
    input.extractionFailure.attempts.length > 0
    ? PROMPT_VERSION
    : null;
}

function elapsedMs(startedAt: number, completedAt: Date): number {
  return Math.max(0, completedAt.getTime() - startedAt);
}

export async function createRun(
  intake: IntakeResult,
  startedAt: number,
  rules: RuleSnapshot,
): Promise<string> {
  try {
    const [row] = await getDb()
      .insert(runs)
      .values({
        ...baseFileFields(intake),
        status: "processing",
        rulesVersion: rules.version,
        rulesJson: rules as unknown as JsonObject,
        createdAt: new Date(startedAt),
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

export type CompleteRunInput = {
  runId: string;
  decision: DecisionResult;
  outcome: ExtractionOutcome | null;
  extractionFailure: ExtractionFailure | null;
  validation: ValidationResult | null;
  matching: MatchingResult | null;
  failureReason: string | null;
  startedAt: number;
  completedAt: Date;
  events: RunEventEnvelope[];
};

export async function completeRun(input: CompleteRunInput): Promise<void> {
  const read = selectedRead(input);
  const normalized = input.validation?.normalized ?? null;
  const extraction = input.outcome?.extraction ?? null;

  try {
    await getDb().transaction(async (tx) => {
      const [row] = await tx
        .update(runs)
        .set({
          status: "completed",
          decision: input.decision.status,
          confidence: input.decision.confidence.toFixed(3),
          duplicateOfRunId: input.decision.duplicate.originalRunId,
          rawText: read?.method === "text" ? read.text : null,
          extractionMethod: read?.method ?? null,
          documentType:
            normalized?.documentType ?? extraction?.documentType ?? null,
          invoiceNumber: extraction?.invoiceNumber ?? null,
          normalizedInvoiceNumber:
            normalized?.normalizedInvoiceNumber ?? null,
          invoiceDate:
            normalized?.invoiceDate ?? extraction?.invoiceDate ?? null,
          dueDate: normalized?.dueDate ?? extraction?.dueDate ?? null,
          vendorId: input.matching?.vendor.vendorId ?? null,
          poId: input.matching?.purchaseOrder.poId ?? null,
          vendorNameRaw: extraction?.vendorName ?? null,
          poNumberRaw: extraction?.poNumber ?? null,
          currency: normalized?.currency ?? extraction?.currency ?? null,
          subtotalCents:
            normalized?.subtotalCents ?? extraction?.subtotalCents ?? null,
          taxCents: normalized?.taxCents ?? extraction?.taxCents ?? null,
          shippingCents:
            normalized?.shippingCents ?? extraction?.shippingCents ?? null,
          totalCents:
            normalized?.totalCents ?? extraction?.totalCents ?? null,
          extractionJson: extractionJson(input),
          validationJson: input.validation
            ? (input.validation as unknown as JsonObject)
            : null,
          matchJson: input.matching
            ? (input.matching as unknown as JsonObject)
            : null,
          reasonsJson: input.decision.reasons as unknown as JsonValue,
          nextAction: input.decision.nextAction,
          model: modelId(input),
          promptVersion: promptVersion(input),
          durationMs: elapsedMs(input.startedAt, input.completedAt),
          failureReason: input.failureReason,
          completedAt: input.completedAt,
        })
        .where(
          and(
            eq(runs.id, input.runId),
            eq(runs.status, "processing"),
          ),
        )
        .returning({ id: runs.id });

      if (!row) {
        throw new Error("Run finalization did not find a processing run.");
      }

      if (input.events.length > 0) {
        await tx
          .insert(runEvents)
          .values(input.events.map(toRunEventRow));
      }
    });
  } catch (error) {
    throw error instanceof PipelineError ? error : databaseError(error);
  }
}

export type FailRunInput = {
  runId: string;
  error: PipelineError;
  outcome: ExtractionOutcome | null;
  extractionFailure: ExtractionFailure | null;
  validation: ValidationResult | null;
  matching: MatchingResult | null;
  startedAt: number;
  completedAt: Date;
};

export async function failRun(input: FailRunInput): Promise<void> {
  const read = selectedRead(input);

  try {
    await getDb()
      .update(runs)
      .set({
        status: "failed",
        decision: null,
        confidence: null,
        duplicateOfRunId: null,
        rawText: read?.method === "text" ? read.text : null,
        extractionMethod: read?.method ?? null,
        extractionJson: extractionJson(input),
        validationJson: input.validation
          ? (input.validation as unknown as JsonObject)
          : null,
        matchJson: input.matching
          ? (input.matching as unknown as JsonObject)
          : null,
        reasonsJson: null,
        nextAction: null,
        model: modelId(input),
        promptVersion: promptVersion(input),
        durationMs: elapsedMs(input.startedAt, input.completedAt),
        failureReason: toFailureReason(input.error),
        completedAt: input.completedAt,
      })
      .where(
        and(
          eq(runs.id, input.runId),
          eq(runs.status, "processing"),
        ),
      );
  } catch (error) {
    throw error instanceof PipelineError ? error : databaseError(error);
  }
}
