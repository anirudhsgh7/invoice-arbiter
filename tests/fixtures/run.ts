import {
  createRunEvent,
  errorDraft,
  logDraft,
  resultDraft,
  runCreatedDraft,
  stageCompletedDraft,
  stageFailedDraft,
  stageStartedDraft,
  type PipelineStage,
  type RunEventEnvelope,
} from "../../lib/pipeline/events";
import type { RunResultData } from "../../lib/run/types";

export const RUN_ID = "run-test";

export function makeResultData(
  overrides: Partial<RunResultData> = {},
): RunResultData {
  return {
    runStatus: "completed",
    decision: "auto_approved",
    confidence: 1,
    reasons: [
      {
        code: "ALL_CHECKS_PASSED",
        severity: "info",
        impact: "none",
        message: "All checks passed.",
      },
    ],
    nextAction: "Queued for payment.",
    rationale: "All checks passed.",
    duplicate: null,
    invoice: {
      number: "SIS-2026-0417",
      totalCents: 47_200_000,
      currency: "INR",
    },
    vendor: {
      id: "vendor-sundara",
      name: "Sundara Industrial Supplies Pvt. Ltd.",
      status: "approved",
    },
    purchaseOrder: {
      id: "po-1042",
      poNumber: "PO-1042",
      remainingCents: 50_000_000,
      overRemainingCents: 0,
    },
    model: "gemini-3.5-flash-lite",
    promptVersion: "extract-v2",
    rulesVersion: 1,
    durationMs: 4200,
    ...overrides,
  };
}

export function runCreatedEvent(seq = 1): RunEventEnvelope {
  return createRunEvent(
    RUN_ID,
    seq,
    runCreatedDraft({
      source: "sample",
      fileName: "01-sundara-clean.pdf",
      mimeType: "application/pdf",
      sizeBytes: 2455,
      sha256: "a".repeat(64),
      sampleId: "happy",
      runStatus: "processing",
    }),
  );
}

export function stageStartedEvent(
  stage: PipelineStage,
  seq: number,
): RunEventEnvelope {
  return createRunEvent(
    RUN_ID,
    seq,
    stageStartedDraft(stage, `Started ${stage}`),
  );
}

export function stageCompletedEvent(
  stage: PipelineStage,
  seq: number,
  durationMs = 12,
  data: Record<string, unknown> = {},
): RunEventEnvelope {
  return createRunEvent(
    RUN_ID,
    seq,
    stageCompletedDraft(stage, `${stage} complete`, durationMs, data),
  );
}

export function stageFailedEvent(
  stage: PipelineStage,
  seq: number,
  durationMs = 30_000,
): RunEventEnvelope {
  return createRunEvent(
    RUN_ID,
    seq,
    stageFailedDraft(stage, `${stage} failed`, durationMs, {
      code: "EXTRACTION_TIMEOUT",
      retryable: true,
    }),
  );
}

export function logEvent(seq: number): RunEventEnvelope {
  return createRunEvent(
    RUN_ID,
    seq,
    logDraft("extract", "Extraction attempt 1 started", {
      attempt: 1,
    }),
  );
}

export function resultEvent(
  seq: number,
  data: RunResultData = makeResultData(),
): RunEventEnvelope {
  return createRunEvent(
    RUN_ID,
    seq,
    resultDraft(
      "success",
      "Decision: auto approved",
      data as unknown as Record<string, unknown>,
    ),
  );
}

export function errorEvent(seq: number): RunEventEnvelope {
  return createRunEvent(
    RUN_ID,
    seq,
    errorDraft("Run failed: DATABASE_ERROR", {
      code: "DATABASE_ERROR",
      message: "The run could not be saved.",
      retryable: false,
      stage: "record",
    }),
  );
}
