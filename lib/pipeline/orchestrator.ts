import "server-only";

import { performance } from "node:perf_hooks";

import { getDb } from "@/lib/db";
import {
  MAX_EXTRACTION_ATTEMPTS,
  TEXT_EXTRACTION_TIMEOUT_MS,
  VISION_EXTRACTION_TIMEOUT_MS,
  getModelId,
} from "../ai/gemini";
import { PROMPT_VERSION } from "../ai/prompt";
import { decideInvoice } from "../decision/decision";
import { findDuplicate } from "../decision/duplicate";
import {
  buildProcessingErrorDecision,
  emptyDuplicateCheck,
} from "../decision/failure";
import { loadPreviousRuns } from "../decision/repository";
import type {
  DecisionResult,
  DuplicateCheck,
} from "../decision/types";
import { matchInvoice } from "../matching/match";
import { loadMatchingDataset } from "../matching/repository";
import type { MatchingResult } from "../matching/types";
import {
  toDecisionOptions,
  toMatchingOptions,
  toValidationOptions,
} from "../rules/options";
import type { RuleSnapshot } from "../rules/types";
import { currentUtcDate } from "../validation/dates";
import type { ValidationResult } from "../validation/types";
import { validateExtraction } from "../validation/validate";
import {
  PipelineError,
  databaseError,
  toFailureReason,
} from "./errors";
import {
  EventPersistenceError,
  errorDraft,
  logDraft,
  resultDraft,
  runCreatedDraft,
  stageCompletedDraft,
  stageFailedDraft,
  stageStartedDraft,
  type PipelineStage,
  type RunEventLevel,
} from "./events";
import { RunEventWriter } from "./event-store";
import { extractFromRead } from "./extract";
import { readPdf } from "./read";
import { completeRun, failRun } from "./run-store";
import {
  emptyUsage,
  type ExtractionFailure,
  type ExtractionOutcome,
  type IntakeResult,
  type ReadResult,
} from "./types";

type PipelineContext = {
  controller: ReadableStreamDefaultController<Uint8Array>;
  runId: string;
  intake: IntakeResult;
  rules: RuleSnapshot;
  startedAt: number;
};

type PipelineState = {
  outcome: ExtractionOutcome | null;
  extractionFailure: ExtractionFailure | null;
  validation: ValidationResult | null;
  matching: MatchingResult | null;
};

function elapsed(startedAt: number): number {
  return Math.max(0, Math.round(performance.now() - startedAt));
}

function stageLabel(stage: PipelineStage | null): string {
  switch (stage) {
    case "intake":
      return "intake";
    case "read":
      return "reading";
    case "extract":
      return "extraction";
    case "validate":
      return "validation";
    case "match":
      return "matching";
    case "decide":
      return "decision";
    case "record":
      return "recording";
    default:
      return "processing";
  }
}

function resultLevel(decision: DecisionResult): RunEventLevel {
  switch (decision.status) {
    case "auto_approved":
      return "success";
    case "needs_review":
      return "warning";
    case "rejected":
      return "error";
  }
}

function intakeData(intake: IntakeResult): Record<string, unknown> {
  return {
    source: intake.source,
    fileName: intake.fileName,
    sizeBytes: intake.sizeBytes,
    sha256: intake.sha256,
  };
}

function runCreatedData(
  intake: IntakeResult,
  rules: RuleSnapshot,
): Record<string, unknown> {
  return {
    ...intakeData(intake),
    mimeType: intake.mimeType,
    sampleId: intake.sampleId,
    runStatus: "processing",
    rulesVersion: rules.version,
    rulesSource: rules.source,
  };
}

function readData(read: ReadResult): Record<string, unknown> {
  return {
    method: read.method,
    pageCount: read.pageCount,
    visibleTextLength: read.visibleTextLength,
    imageCoverage: read.imageCoverage,
    warnings: read.warnings.slice(0, 20),
  };
}

function extractData(
  outcome: ExtractionOutcome,
): Record<string, unknown> {
  return {
    model: outcome.model,
    documentType: outcome.extraction.documentType,
    invoiceNumber: outcome.extraction.invoiceNumber,
    totalCents: outcome.extraction.totalCents,
    confidence: outcome.extraction.confidence,
    attempts: outcome.attempts.length,
    usage: {
      inputTokens: outcome.usage.inputTokens,
      outputTokens: outcome.usage.outputTokens,
      totalTokens: outcome.usage.totalTokens,
    },
  };
}

function validationData(
  validation: ValidationResult,
): Record<string, unknown> {
  return {
    extractionQuality: validation.extractionQuality,
    coverage: validation.coverage,
    issues: validation.issues.map((issue) => issue.code),
    reviewRequired: validation.reviewRequired,
    rejectRecommended: validation.rejectRecommended,
  };
}

function duplicateLogData(
  duplicate: DuplicateCheck,
): Record<string, unknown> {
  return {
    found: duplicate.found,
    type: duplicate.type,
    originalRunId: duplicate.originalRunId,
  };
}

function matchData(
  matching: MatchingResult,
  duplicate: DuplicateCheck,
): Record<string, unknown> {
  return {
    vendor: matching.vendor.matched
      ? {
          id: matching.vendor.vendorId,
          name: matching.vendor.name,
          status: matching.vendor.status,
          score: matching.vendor.score,
          method: matching.vendor.method,
        }
      : null,
    purchaseOrder: matching.purchaseOrder.matched
      ? {
          id: matching.purchaseOrder.poId,
          poNumber: matching.purchaseOrder.poNumber,
          method: matching.purchaseOrder.method,
          score: matching.purchaseOrder.score,
          remainingCents: matching.purchaseOrder.remainingCents,
          overRemainingCents: matching.purchaseOrder.overRemainingCents,
        }
      : null,
    duplicate: duplicateLogData(duplicate),
    issues: matching.issues.map((issue) => issue.code),
  };
}

function decisionData(
  decision: DecisionResult,
): Record<string, unknown> {
  return {
    decision: decision.status,
    confidence: decision.confidence,
    reasonCodes: decision.reasons.map((reason) => reason.code),
    nextAction: decision.nextAction,
  };
}

function resultData(input: {
  decision: DecisionResult;
  validation: ValidationResult | null;
  matching: MatchingResult | null;
  outcome: ExtractionOutcome | null;
  extractionFailure: ExtractionFailure | null;
  rulesVersion: number;
  startedAt: number;
  completedAt: Date;
}): Record<string, unknown> {
  const normalized = input.validation?.normalized ?? null;
  const extraction = input.outcome?.extraction ?? null;
  const invoiceNumber =
    normalized?.invoiceNumber ?? extraction?.invoiceNumber ?? null;
  const totalCents =
    normalized?.totalCents ?? extraction?.totalCents ?? null;
  const currency =
    normalized?.currency ?? extraction?.currency ?? null;
  const invoice =
    invoiceNumber === null && totalCents === null && currency === null
      ? null
      : {
          number: invoiceNumber,
          totalCents,
          currency,
        };
  const vendor =
    input.matching?.vendor.matched &&
    input.matching.vendor.vendorId !== null
      ? {
          id: input.matching.vendor.vendorId,
          name: input.matching.vendor.name,
          status: input.matching.vendor.status,
        }
      : null;
  const purchaseOrder =
    input.matching?.purchaseOrder.matched &&
    input.matching.purchaseOrder.poId !== null
      ? {
          id: input.matching.purchaseOrder.poId,
          poNumber: input.matching.purchaseOrder.poNumber,
          remainingCents:
            input.matching.purchaseOrder.remainingCents,
          overRemainingCents:
            input.matching.purchaseOrder.overRemainingCents,
        }
      : null;
  const duplicate = input.decision.duplicate.found
    ? {
        found: true,
        type: input.decision.duplicate.type,
        originalRunId: input.decision.duplicate.originalRunId,
        originalInvoiceNumber:
          input.decision.duplicate.originalInvoiceNumber,
        originalFileName: input.decision.duplicate.originalFileName,
      }
    : null;
  const promptVersion = input.outcome
    ? input.outcome.promptVersion
    : input.extractionFailure &&
        input.extractionFailure.attempts.length > 0
      ? PROMPT_VERSION
      : null;

  return {
    runStatus: "completed",
    decision: input.decision.status,
    confidence: input.decision.confidence,
    reasons: input.decision.reasons.map((reason) => ({
      code: reason.code,
      severity: reason.severity,
      impact: reason.impact,
      message: reason.message,
      ...(reason.evidence
        ? { evidence: reason.evidence.slice(0, 200) }
        : {}),
    })),
    nextAction: input.decision.nextAction,
    rationale: input.decision.rationale,
    duplicate,
    invoice,
    vendor,
    purchaseOrder,
    model: input.outcome?.model ?? input.extractionFailure?.model ?? null,
    promptVersion,
    rulesVersion: input.rulesVersion,
    durationMs: Math.max(
      0,
      input.completedAt.getTime() - input.startedAt,
    ),
  };
}

function recordDraft(
  decision: DecisionResult,
  completedAt: Date,
  durationMs: number,
) {
  return stageCompletedDraft("record", "Run recorded", durationMs, {
    decision: decision.status,
    completedAt: completedAt.toISOString(),
  });
}

function terminalResultDraft(input: {
  decision: DecisionResult;
  validation: ValidationResult | null;
  matching: MatchingResult | null;
  outcome: ExtractionOutcome | null;
  extractionFailure: ExtractionFailure | null;
  rulesVersion: number;
  startedAt: number;
  completedAt: Date;
}) {
  return resultDraft(
    resultLevel(input.decision),
    `Decision: ${input.decision.status.replaceAll("_", " ")}`,
    resultData(input),
  );
}

async function failPipeline(input: {
  writer: RunEventWriter;
  runId: string;
  error: unknown;
  stage: PipelineStage | null;
  startedAt: number;
  state: PipelineState;
}): Promise<void> {
  const pipelineError =
    input.error instanceof EventPersistenceError
      ? new PipelineError(
          "DATABASE_ERROR",
          500,
          false,
          "The run audit could not be saved.",
          { cause: input.error },
        )
      : PipelineError.from(input.error);
  const completedAt = new Date();

  try {
    await failRun({
      runId: input.runId,
      error: pipelineError,
      outcome: input.state.outcome,
      extractionFailure: input.state.extractionFailure,
      validation: input.state.validation,
      matching: input.state.matching,
      startedAt: input.startedAt,
      completedAt,
    });
  } catch {
    // Preserve the original failure. The terminal error event still closes
    // the stream when possible.
  }

  await input.writer.emitTerminalError(
    errorDraft(`Run failed: ${pipelineError.message}`, {
      code: pipelineError.code,
      message: pipelineError.message.slice(0, 500),
      retryable: pipelineError.retryable,
      stage: input.stage,
    }),
  );
}

export async function runPipeline(
  context: PipelineContext,
): Promise<void> {
  const writer = new RunEventWriter(context.runId, context.controller);
  const state: PipelineState = {
    outcome: null,
    extractionFailure: null,
    validation: null,
    matching: null,
  };
  let currentStage: PipelineStage | null = null;
  let read: ReadResult | null = null;
  let duplicate: DuplicateCheck = emptyDuplicateCheck();
  let decision: DecisionResult | null = null;
  let decideStarted = false;
  let decideCompleted = false;
  let recordStarted = false;

  try {
    await writer.emit(
      runCreatedDraft(
        runCreatedData(context.intake, context.rules),
      ),
    );

    await writer.emit(stageStartedDraft("intake", "Started intake"));
    await writer.emit(
      stageCompletedDraft(
        "intake",
        "Intake complete",
        Math.max(0, Date.now() - context.startedAt),
        intakeData(context.intake),
      ),
    );

    currentStage = "read";
    const readStarted = performance.now();
    await writer.emit(stageStartedDraft("read", "Started reading"));

    try {
      read = await readPdf(context.intake.bytes);
    } catch (error) {
      const pipelineError = PipelineError.from(error);

      await writer.emit(
        stageFailedDraft(
          "read",
          `Reading failed: ${pipelineError.message}`,
          elapsed(readStarted),
          {
            code: pipelineError.code,
            retryable: pipelineError.retryable,
          },
        ),
      );
      throw pipelineError;
    }

    await writer.emit(
      stageCompletedDraft(
        "read",
        "Read complete",
        elapsed(readStarted),
        readData(read),
      ),
    );

    currentStage = "extract";
    const extractStarted = performance.now();
    const model = getModelId();
    const timeoutMs =
      read.method === "vision"
        ? VISION_EXTRACTION_TIMEOUT_MS
        : TEXT_EXTRACTION_TIMEOUT_MS;

    await writer.emit(
      stageStartedDraft("extract", "Started extraction", {
        method: read.method,
        model,
        timeoutMs,
        maxAttempts: MAX_EXTRACTION_ATTEMPTS,
      }),
    );

    const extraction = await extractFromRead({
      intake: context.intake,
      read,
      startedAt: context.startedAt,
      observer: {
        onAttemptStart: async (info) => {
          await writer.emit(
            logDraft(
              "extract",
              `Extraction attempt ${info.attempt} started`,
              { ...info },
            ),
          );
        },
        onAttemptEnd: async (info) => {
          await writer.emit(
            logDraft(
              "extract",
              `Extraction attempt ${info.attempt} ${
                info.outcome === "success" ? "succeeded" : "failed"
              }`,
              { ...info },
              info.outcome === "success" ? "success" : "warning",
            ),
          );
        },
      },
    });

    if (!extraction.ok) {
      state.extractionFailure = extraction.failure;

      await writer.emit(
        stageFailedDraft(
          "extract",
          `Extraction failed: ${extraction.failure.error.message}`,
          elapsed(extractStarted),
          {
            code: extraction.failure.error.code,
            retryable: extraction.failure.error.retryable,
          },
        ),
      );
      throw extraction.failure.error;
    }

    state.outcome = extraction.outcome;

    await writer.emit(
      stageCompletedDraft(
        "extract",
        "Extraction complete",
        elapsed(extractStarted),
        extractData(extraction.outcome),
      ),
    );

    currentStage = "validate";
    const validateStarted = performance.now();
    await writer.emit(
      stageStartedDraft("validate", "Started validation"),
    );

    let validated: ValidationResult;

    try {
      validated = validateExtraction(
        {
          raw: extraction.outcome.raw,
          extraction: extraction.outcome.extraction,
        },
        toValidationOptions(context.rules.settings),
      );
    } catch (error) {
      const pipelineError = PipelineError.from(error);

      await writer.emit(
        stageFailedDraft(
          "validate",
          `Validation failed: ${pipelineError.message}`,
          elapsed(validateStarted),
          {
            code: pipelineError.code,
            retryable: pipelineError.retryable,
          },
        ),
      );
      throw pipelineError;
    }

    state.validation = validated;

    await writer.emit(
      stageCompletedDraft(
        "validate",
        "Validation complete",
        elapsed(validateStarted),
        validationData(validated),
      ),
    );

    currentStage = "match";
    const matchStarted = performance.now();
    await writer.emit(
      stageStartedDraft("match", "Started matching"),
    );

    let matched: MatchingResult;

    try {
      let dataset;

      try {
        dataset = await loadMatchingDataset(getDb());
      } catch (error) {
        throw databaseError(error);
      }

      matched = matchInvoice(
        { validation: validated, dataset },
        toMatchingOptions(context.rules.settings),
      );
      state.matching = matched;

      let previousRuns;

      try {
        previousRuns = await loadPreviousRuns(getDb(), context.runId);
      } catch (error) {
        throw databaseError(error);
      }

      duplicate = findDuplicate(
        {
          fileHash: context.intake.sha256,
          vendorId: matched.vendor.vendorId,
          normalizedInvoiceNumber:
            validated.normalized.normalizedInvoiceNumber,
          today: currentUtcDate(),
          excludeRunId: context.runId,
        },
        previousRuns,
        context.rules.settings.duplicateWindowDays,
      );

      await writer.emit(
        logDraft(
          "match",
          duplicate.found
            ? `Duplicate check: ${duplicate.type === "file_hash" ? "file hash" : "invoice number"} match`
            : "Duplicate check: none",
          duplicateLogData(duplicate),
          duplicate.found ? "warning" : "info",
        ),
      );
    } catch (error) {
      if (error instanceof EventPersistenceError) {
        throw error;
      }

      const pipelineError = PipelineError.from(error);

      await writer.emit(
        stageFailedDraft(
          "match",
          `Matching failed: ${pipelineError.message}`,
          elapsed(matchStarted),
          {
            code: pipelineError.code,
            retryable: pipelineError.retryable,
          },
        ),
      );
      throw pipelineError;
    }

    await writer.emit(
      stageCompletedDraft(
        "match",
        "Matching complete",
        elapsed(matchStarted),
        matchData(matched, duplicate),
      ),
    );

    currentStage = "decide";
    const decideStartedAt = performance.now();
    await writer.emit(
      stageStartedDraft("decide", "Started decision"),
    );
    decideStarted = true;

    decision = decideInvoice(
      {
        validation: validated,
        matching: matched,
        duplicate,
      },
      toDecisionOptions(context.rules.settings),
    );

    await writer.emit(
      stageCompletedDraft(
        "decide",
        "Decision complete",
        elapsed(decideStartedAt),
        decisionData(decision),
      ),
    );
    decideCompleted = true;

    currentStage = "record";
    const recordStartedAt = performance.now();
    await writer.emit(
      stageStartedDraft("record", "Started recording"),
    );
    recordStarted = true;

    const completedAt = new Date();
    const terminalEvents = writer.reserve([
      recordDraft(
        decision,
        completedAt,
        elapsed(recordStartedAt),
      ),
      terminalResultDraft({
        decision,
        validation: validated,
        matching: matched,
        outcome: state.outcome,
        extractionFailure: state.extractionFailure,
        rulesVersion: context.rules.version,
        startedAt: context.startedAt,
        completedAt,
      }),
    ]);

    await completeRun({
      runId: context.runId,
      decision,
      outcome: state.outcome,
      extractionFailure: state.extractionFailure,
      validation: validated,
      matching: matched,
      failureReason: null,
      startedAt: context.startedAt,
      completedAt,
      events: terminalEvents,
    });

    writer.commit(terminalEvents, true);
  } catch (error) {
    if (error instanceof EventPersistenceError) {
      await failPipeline({
        writer,
        runId: context.runId,
        error,
        stage: currentStage,
        startedAt: context.startedAt,
        state,
      });
      return;
    }

    if (currentStage === "record") {
      await failPipeline({
        writer,
        runId: context.runId,
        error,
        stage: currentStage,
        startedAt: context.startedAt,
        state,
      });
      return;
    }

    const pipelineError = PipelineError.from(error);

    if (state.outcome === null && state.extractionFailure === null) {
      state.extractionFailure = {
        intake: context.intake,
        read,
        error: pipelineError,
        attempts: [],
        usage: emptyUsage(),
        model: null,
        durationMs: Math.max(0, Date.now() - context.startedAt),
        startedAt: context.startedAt,
      };
    }

    const failureDecision = buildProcessingErrorDecision({
      error: pipelineError,
      stageLabel: stageLabel(currentStage),
      duplicate,
      options: toDecisionOptions(context.rules.settings),
    });

    try {
      if (!decideStarted) {
        currentStage = "decide";
        await writer.emit(
          stageStartedDraft("decide", "Started decision"),
        );
        decideStarted = true;
      }

      if (!decideCompleted) {
        await writer.emit(
          stageCompletedDraft(
            "decide",
            "Decision complete",
            0,
            decisionData(failureDecision),
          ),
        );
        decideCompleted = true;
      }

      if (!recordStarted) {
        currentStage = "record";
        await writer.emit(
          stageStartedDraft("record", "Started recording"),
        );
        recordStarted = true;
      }

      const completedAt = new Date();
      const terminalEvents = writer.reserve([
        recordDraft(failureDecision, completedAt, 0),
        terminalResultDraft({
          decision: failureDecision,
          validation: state.validation,
          matching: state.matching,
          outcome: state.outcome,
          extractionFailure: state.extractionFailure,
          rulesVersion: context.rules.version,
          startedAt: context.startedAt,
          completedAt,
        }),
      ]);

      await completeRun({
        runId: context.runId,
        decision: failureDecision,
        outcome: state.outcome,
        extractionFailure: state.extractionFailure,
        validation: state.validation,
        matching: state.matching,
        failureReason: toFailureReason(pipelineError),
        startedAt: context.startedAt,
        completedAt,
        events: terminalEvents,
      });

      writer.commit(terminalEvents, true);
    } catch (finalizeError) {
      await failPipeline({
        writer,
        runId: context.runId,
        error:
          finalizeError instanceof EventPersistenceError
            ? finalizeError
            : PipelineError.from(finalizeError),
        stage: currentStage,
        startedAt: context.startedAt,
        state,
      });
    }
  } finally {
    writer.close();
  }
}
