import {
  extractWithGemini,
  type ExtractionObserver,
  type GeminiResult,
} from "../ai/gemini";
import { PROMPT_VERSION } from "../ai/prompt";
import { PipelineError } from "./errors";
import { EventPersistenceError } from "./events";
import { parseExtraction } from "./parse";
import { readPdf } from "./read";
import {
  emptyUsage,
  type ExtractionFailure,
  type ExtractionOutcome,
  type ExtractionResult,
  type ExtractionRunResult,
  type IntakeResult,
  type ReadResult,
} from "./types";

function failure(input: {
  intake: IntakeResult;
  read: ReadResult | null;
  error: PipelineError;
  attempts: ExtractionFailure["attempts"];
  usage: ExtractionFailure["usage"];
  model: string | null;
  startedAt: number;
}): ExtractionRunResult {
  return {
    ok: false,
    failure: {
      intake: input.intake,
      read: input.read,
      error: input.error,
      attempts: input.attempts,
      usage: input.usage,
      model: input.model,
      durationMs: Date.now() - input.startedAt,
      startedAt: input.startedAt,
    },
  };
}

export async function extractFromRead(input: {
  intake: IntakeResult;
  read: ReadResult;
  startedAt?: number;
  observer?: ExtractionObserver;
}): Promise<ExtractionRunResult> {
  const startedAt = input.startedAt ?? Date.now();
  let gemini: GeminiResult;

  try {
    gemini = await extractWithGemini({
      bytes: input.intake.bytes,
      read: input.read,
      observer: input.observer,
    });
  } catch (error) {
    if (error instanceof EventPersistenceError) {
      throw error;
    }

    return failure({
      intake: input.intake,
      read: input.read,
      error: PipelineError.from(error),
      attempts: [],
      usage: emptyUsage(),
      model: null,
      startedAt,
    });
  }

  if (!gemini.ok) {
    return failure({
      intake: input.intake,
      read: input.read,
      error: gemini.error,
      attempts: gemini.attempts,
      usage: gemini.usage,
      model: gemini.model,
      startedAt,
    });
  }

  let extraction: ExtractionResult;

  try {
    extraction = parseExtraction(gemini.extraction);
  } catch (error) {
    return failure({
      intake: input.intake,
      read: input.read,
      error: PipelineError.from(error),
      attempts: gemini.attempts,
      usage: gemini.usage,
      model: gemini.model,
      startedAt,
    });
  }

  const outcome: ExtractionOutcome = {
    intake: input.intake,
    read: input.read,
    extraction,
    raw: gemini.extraction,
    model: gemini.model,
    promptVersion: PROMPT_VERSION,
    usage: gemini.usage,
    attempts: gemini.attempts,
    config: gemini.config,
    durationMs: Date.now() - startedAt,
    startedAt,
  };

  return {
    ok: true,
    outcome,
  };
}

export async function extractInvoice(
  intake: IntakeResult,
  startedAt: number = Date.now(),
): Promise<ExtractionRunResult> {
  let read: ReadResult;

  try {
    read = await readPdf(intake.bytes);
  } catch (error) {
    return failure({
      intake,
      read: null,
      error: PipelineError.from(error),
      attempts: [],
      usage: emptyUsage(),
      model: null,
      startedAt,
    });
  }

  return extractFromRead({
    intake,
    read,
    startedAt,
  });
}
