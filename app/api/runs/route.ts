import {
  assertApiKeyConfigured,
} from "@/lib/ai/gemini";
import { getDb } from "@/lib/db";
import { decideInvoice } from "@/lib/decision/decision";
import { findDuplicate } from "@/lib/decision/duplicate";
import { loadPreviousRuns } from "@/lib/decision/repository";
import type { DecisionResult } from "@/lib/decision/types";
import { loadMatchingDataset } from "@/lib/matching/repository";
import { matchInvoice } from "@/lib/matching/match";
import type { MatchingResult } from "@/lib/matching/types";
import { extractInvoice } from "@/lib/pipeline/extract";
import {
  PipelineError,
  databaseError,
  errorResponse,
} from "@/lib/pipeline/errors";
import { intakeFromFormData } from "@/lib/pipeline/intake";
import {
  persistFailedRun,
  persistSuccessfulRun,
} from "@/lib/pipeline/run-store";
import {
  emptyUsage,
  type ExtractionOutcome,
  type IntakeResult,
} from "@/lib/pipeline/types";
import { currentUtcDate } from "@/lib/validation/dates";
import { validateExtraction } from "@/lib/validation/validate";
import type { ValidationResult } from "@/lib/validation/types";

export const maxDuration = 120;

const MAX_MULTIPART_BYTES = 4_500_000;

function successResponse(
  runId: string,
  outcome: ExtractionOutcome,
  validation: ValidationResult,
  matching: MatchingResult,
  decision: DecisionResult,
): Response {
  return Response.json(
    {
      runId,
      status: "completed",
      intake: {
        source: outcome.intake.source,
        fileName: outcome.intake.fileName,
        mimeType: outcome.intake.mimeType,
        sizeBytes: outcome.intake.sizeBytes,
        sha256: outcome.intake.sha256,
        pageCount: outcome.read.pageCount,
      },
      read: {
        method: outcome.read.method,
        visibleTextLength: outcome.read.visibleTextLength,
        imageCoverage: outcome.read.imageCoverage,
      },
      extraction: {
        documentType: outcome.extraction.documentType,
        vendorName: outcome.extraction.vendorName,
        invoiceNumber: outcome.extraction.invoiceNumber,
        invoiceDate: outcome.extraction.invoiceDate,
        dueDate: outcome.extraction.dueDate,
        poNumber: outcome.extraction.poNumber,
        currency: outcome.extraction.currency,
        taxMode: outcome.extraction.taxMode,
        lineItems: outcome.extraction.lineItems.map((line) => ({
          description: line.description,
          quantity: line.quantity,
          unitPriceCents: line.unitPriceCents,
          amountCents: line.amountCents,
        })),
        subtotalCents: outcome.extraction.subtotalCents,
        taxCents: outcome.extraction.taxCents,
        shippingCents: outcome.extraction.shippingCents,
        totalCents: outcome.extraction.totalCents,
        confidence: outcome.extraction.confidence,
      },
      validation,
      matching,
      decision,
      provider: {
        model: outcome.model,
        promptVersion: outcome.promptVersion,
        usage: outcome.usage,
        durationMs: outcome.durationMs,
        attempts: outcome.attempts.length,
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();
  let intake: IntakeResult | null = null;

  try {
    assertApiKeyConfigured();

    const contentLength = request.headers.get("content-length");

    if (contentLength !== null && Number(contentLength) > MAX_MULTIPART_BYTES) {
      throw new PipelineError(
        "FILE_TOO_LARGE",
        413,
        false,
        "PDF must be 4 MB or smaller.",
      );
    }

    let formData: FormData;

    try {
      formData = await request.formData();
    } catch (error) {
      throw new PipelineError(
        "INVALID_REQUEST",
        400,
        false,
        "The request could not be read as multipart form data.",
        { cause: error },
      );
    }

    intake = await intakeFromFormData(formData);

    const result = await extractInvoice(intake, startedAt);

    if (!result.ok) {
      let runId: string | null = null;

      try {
        runId = await persistFailedRun(result.failure);
      } catch (error) {
        return errorResponse(PipelineError.from(error), null);
      }

      return errorResponse(result.failure.error, runId);
    }

    const validation = validateExtraction({
      raw: result.outcome.raw,
      extraction: result.outcome.extraction,
    });

    let dataset: Awaited<ReturnType<typeof loadMatchingDataset>>;

    try {
      dataset = await loadMatchingDataset(getDb());
    } catch (error) {
      throw databaseError(error);
    }

    const matching = matchInvoice({ validation, dataset });

    let previousRuns: Awaited<ReturnType<typeof loadPreviousRuns>>;

    try {
      previousRuns = await loadPreviousRuns(getDb());
    } catch (error) {
      throw databaseError(error);
    }

    const duplicate = findDuplicate(
      {
        fileHash: intake.sha256,
        vendorId: matching.vendor.vendorId,
        normalizedInvoiceNumber:
          validation.normalized.normalizedInvoiceNumber,
        today: currentUtcDate(),
      },
      previousRuns,
    );
    const decision = decideInvoice({
      validation,
      matching,
      duplicate,
    });
    const runId = await persistSuccessfulRun(
      result.outcome,
      validation,
      matching,
      decision,
    );

    return successResponse(
      runId,
      result.outcome,
      validation,
      matching,
      decision,
    );
  } catch (error) {
    const pipelineError = PipelineError.from(error);

    if (intake !== null && pipelineError.code !== "DATABASE_ERROR") {
      try {
        const runId = await persistFailedRun({
          intake,
          read: null,
          error: pipelineError,
          attempts: [],
          usage: emptyUsage(),
          model: null,
          durationMs: Date.now() - startedAt,
          startedAt,
        });

        return errorResponse(pipelineError, runId);
      } catch {
        // Preserve the original failure; do not expose persistence details.
      }
    }

    return errorResponse(pipelineError, null);
  }
}
