import {
  createGoogle,
  type GoogleLanguageModelOptions,
} from "@ai-sdk/google";
import {
  APICallError,
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  Output,
  generateText,
  type LanguageModelUsage,
  type ModelMessage,
} from "ai";

import {
  EXTRACTION_INSTRUCTIONS,
  buildTextPrompt,
  buildVisionPrompt,
} from "./prompt";
import { resolveRetryDelayMs } from "./retry";
import { invoiceExtractionSchema, type InvoiceExtraction } from "./schema";
import { PipelineError, type PipelineErrorCode } from "../pipeline/errors";
import {
  emptyUsage,
  sumUsage,
  type AttemptAudit,
  type ExtractionConfig,
  type ProviderUsage,
  type ReadResult,
} from "../pipeline/types";

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";

export const MAX_EXTRACTION_ATTEMPTS = 2;
export const TEXT_EXTRACTION_TIMEOUT_MS = 30_000;
export const VISION_EXTRACTION_TIMEOUT_MS = 45_000;
const MAX_OUTPUT_TOKENS = 8192;

export type ExtractionAttemptStart = {
  attempt: number;
  method: "text" | "vision";
  model: string;
  timeoutMs: number;
  structuredOutputs: boolean;
};

export type ExtractionAttemptEnd = {
  attempt: number;
  durationMs: number;
  outcome: "success" | "error";
  errorCode?: PipelineErrorCode;
  retryable?: boolean;
  retryDelayMs?: number;
  structuredOutputs: boolean;
  usage?: ProviderUsage;
};

export type ExtractionObserver = {
  onAttemptStart?: (
    info: ExtractionAttemptStart,
  ) => void | Promise<void>;
  onAttemptEnd?: (
    info: ExtractionAttemptEnd,
  ) => void | Promise<void>;
};

type GeminiSuccess = {
  ok: true;
  extraction: InvoiceExtraction;
  model: string;
  usage: ProviderUsage;
  attempts: AttemptAudit[];
  config: ExtractionConfig;
  durationMs: number;
};

type GeminiFailure = {
  ok: false;
  error: PipelineError;
  attempts: AttemptAudit[];
  usage: ProviderUsage;
  model: string;
  durationMs: number;
};

export type GeminiResult = GeminiSuccess | GeminiFailure;

let cachedProvider: ReturnType<typeof createGoogle> | null = null;
let cachedKey: string | null = null;

function getApiKey(): string {
  const key = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();

  if (!key) {
    throw new PipelineError(
      "MISSING_API_KEY",
      503,
      false,
      "Gemini is not configured. Add GOOGLE_GENERATIVE_AI_API_KEY to .env.local.",
    );
  }

  return key;
}

export function assertApiKeyConfigured(): void {
  getApiKey();
}

export function getModelId(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_MODEL;
}

function getGoogleProvider(): ReturnType<typeof createGoogle> {
  const apiKey = getApiKey();

  if (cachedProvider === null || cachedKey !== apiKey) {
    cachedProvider = createGoogle({ apiKey });
    cachedKey = apiKey;
  }

  return cachedProvider;
}

function normalizeUsage(
  usage: LanguageModelUsage | undefined,
): ProviderUsage {
  if (!usage) {
    return emptyUsage();
  }

  return {
    inputTokens: usage.inputTokens ?? null,
    outputTokens: usage.outputTokens ?? null,
    totalTokens: usage.totalTokens ?? null,
  };
}

function isTimeoutError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const name = "name" in error ? String(error.name) : "";
  return name === "TimeoutError" || name === "AbortError";
}

export function classifyProviderError(error: unknown): PipelineError {
  if (error instanceof PipelineError) {
    return error;
  }

  if (isTimeoutError(error)) {
    return new PipelineError(
      "EXTRACTION_TIMEOUT",
      504,
      true,
      "The extraction provider did not respond in time.",
      { cause: error },
    );
  }

  if (NoObjectGeneratedError.isInstance(error)) {
    return new PipelineError(
      "EXTRACTION_SCHEMA_ERROR",
      422,
      true,
      "The model response did not match the invoice schema.",
      { cause: error },
    );
  }

  if (NoOutputGeneratedError.isInstance(error)) {
    return new PipelineError(
      "EXTRACTION_EMPTY",
      422,
      false,
      "The model returned no invoice extraction.",
      { cause: error },
    );
  }

  if (APICallError.isInstance(error)) {
    if (error.statusCode === 429) {
      return new PipelineError(
        "EXTRACTION_RATE_LIMITED",
        429,
        true,
        "The extraction provider is rate limited. Try again shortly.",
        { cause: error },
      );
    }

    if (error.statusCode === 401 || error.statusCode === 403) {
      return new PipelineError(
        "EXTRACTION_AUTH_ERROR",
        502,
        false,
        "The extraction provider rejected the configured credential.",
        { cause: error },
      );
    }

    if (error.statusCode !== undefined && error.statusCode >= 500) {
      return new PipelineError(
        "EXTRACTION_PROVIDER_ERROR",
        502,
        true,
        "The extraction provider is temporarily unavailable.",
        { cause: error },
      );
    }

    if (error.statusCode === 400) {
      const detail = `${error.message} ${error.responseBody ?? ""}`.toLowerCase();

      if (
        detail.includes("api key") ||
        detail.includes("credential") ||
        detail.includes("permission denied")
      ) {
        return new PipelineError(
          "EXTRACTION_AUTH_ERROR",
          502,
          false,
          "The extraction provider rejected the configured credential.",
          { cause: error },
        );
      }

      return new PipelineError(
        "EXTRACTION_PROVIDER_ERROR",
        502,
        false,
        "The extraction provider rejected the request.",
        { cause: error },
      );
    }

    return new PipelineError(
      "EXTRACTION_PROVIDER_ERROR",
      502,
      error.isRetryable,
      "The extraction provider request failed.",
      { cause: error },
    );
  }

  return new PipelineError(
    "EXTRACTION_PROVIDER_ERROR",
    502,
    true,
    "The extraction request failed.",
    { cause: error },
  );
}

function getErrorUsage(error: unknown): ProviderUsage {
  if (NoObjectGeneratedError.isInstance(error)) {
    return normalizeUsage(error.usage);
  }

  return emptyUsage();
}

function shouldFallbackStructuredOutputs(error: unknown): boolean {
  if (!APICallError.isInstance(error) || error.statusCode !== 400) {
    return false;
  }

  const message = `${error.message} ${error.responseBody ?? ""}`.toLowerCase();
  return (
    message.includes("schema") ||
    message.includes("invalid argument") ||
    message.includes("response schema")
  );
}

function getRetryAfterHeader(error: unknown): string | null {
  if (!APICallError.isInstance(error)) {
    return null;
  }

  return (
    error.responseHeaders?.["retry-after"] ??
    error.responseHeaders?.["Retry-After"] ??
    null
  );
}

function getRetryDelayMs(error: unknown, attempt: number): number {
  return resolveRetryDelayMs(getRetryAfterHeader(error), attempt);
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function buildVisionMessages(bytes: Uint8Array): ModelMessage[] {
  return [
    {
      role: "user",
      content: [
        { type: "text", text: buildVisionPrompt() },
        {
          type: "file",
          data: bytes,
          mediaType: "application/pdf",
        },
      ],
    },
  ];
}

type ModelCallResult = {
  extraction: InvoiceExtraction;
  usage: LanguageModelUsage;
  model: string;
  finishReason: string;
};

async function callModel(input: {
  bytes: Uint8Array;
  read: ReadResult;
  modelId: string;
  structuredOutputs: boolean;
}): Promise<ModelCallResult> {
  const provider = getGoogleProvider();
  const isVision = input.read.method === "vision";
  const thinkingLevel = isVision ? "medium" : "low";
  const timeoutMs = isVision
    ? VISION_EXTRACTION_TIMEOUT_MS
    : TEXT_EXTRACTION_TIMEOUT_MS;

  const baseOptions = {
    model: provider(input.modelId),
    instructions: EXTRACTION_INSTRUCTIONS,
    output: Output.object({
      schema: invoiceExtractionSchema,
      name: "invoice_extraction",
      description:
        "A schema-constrained extraction of one accounts-payable invoice.",
    }),
    temperature: 0,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(timeoutMs),
    providerOptions: {
      google: {
        thinkingConfig: { thinkingLevel },
        structuredOutputs: input.structuredOutputs,
      } satisfies GoogleLanguageModelOptions,
    },
  };

  const result =
    input.read.method === "text"
      ? await generateText({
          ...baseOptions,
          prompt: buildTextPrompt(input.read.text),
        })
      : await generateText({
          ...baseOptions,
          messages: buildVisionMessages(input.bytes),
        });

  if (result.finishReason === "content-filter") {
    throw new PipelineError(
      "EXTRACTION_CONTENT_FILTERED",
      422,
      false,
      "The extraction provider filtered the document content.",
    );
  }

  return {
    extraction: result.output,
    usage: result.usage,
    model: result.response.modelId || input.modelId,
    finishReason: result.finishReason,
  };
}

export async function extractWithGemini(input: {
  bytes: Uint8Array;
  read: ReadResult;
  observer?: ExtractionObserver;
}): Promise<GeminiResult> {
  const startedAt = Date.now();
  const modelId = getModelId();
  const attempts: AttemptAudit[] = [];
  const timeoutMs =
    input.read.method === "vision"
      ? VISION_EXTRACTION_TIMEOUT_MS
      : TEXT_EXTRACTION_TIMEOUT_MS;
  let structuredOutputs = true;
  let lastError: PipelineError | null = null;

  for (
    let attempt = 1;
    attempt <= MAX_EXTRACTION_ATTEMPTS;
    attempt += 1
  ) {
    const attemptStartedAt = Date.now();

    await input.observer?.onAttemptStart?.({
      attempt,
      method: input.read.method,
      model: modelId,
      timeoutMs,
      structuredOutputs,
    });

    let result: ModelCallResult;

    try {
      result = await callModel({
        bytes: input.bytes,
        read: input.read,
        modelId,
        structuredOutputs,
      });
    } catch (error) {
      const pipelineError = classifyProviderError(error);
      const usage = getErrorUsage(error);
      const fallback = shouldFallbackStructuredOutputs(error);
      const canRetry =
        attempt < MAX_EXTRACTION_ATTEMPTS &&
        (pipelineError.retryable || fallback);
      const retryDelayMs = canRetry
        ? getRetryDelayMs(error, attempt)
        : undefined;

      attempts.push({
        attempt,
        durationMs: Date.now() - attemptStartedAt,
        outcome: "error",
        errorCode: pipelineError.code,
        retryable: pipelineError.retryable,
        structuredOutputs,
        usage,
      });

      lastError = pipelineError;

      await input.observer?.onAttemptEnd?.({
        attempt,
        durationMs: Date.now() - attemptStartedAt,
        outcome: "error",
        errorCode: pipelineError.code,
        retryable: pipelineError.retryable,
        ...(retryDelayMs !== undefined ? { retryDelayMs } : {}),
        structuredOutputs,
        usage,
      });

      if (!canRetry) {
        break;
      }

      if (fallback) {
        structuredOutputs = false;
      }

      await sleep(retryDelayMs ?? getRetryDelayMs(error, attempt));
      continue;
    }

    const usage = normalizeUsage(result.usage);

    attempts.push({
      attempt,
      durationMs: Date.now() - attemptStartedAt,
      outcome: "success",
      structuredOutputs,
      usage,
    });

    await input.observer?.onAttemptEnd?.({
      attempt,
      durationMs: Date.now() - attemptStartedAt,
      outcome: "success",
      structuredOutputs,
      usage,
    });

    return {
      ok: true,
      extraction: result.extraction,
      model: result.model,
      usage: sumUsage(attempts.map((item) => item.usage)),
      attempts,
      config: {
        temperature: 0,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        thinkingLevel: input.read.method === "vision" ? "medium" : "low",
        structuredOutputs,
      },
      durationMs: Date.now() - startedAt,
    };
  }

  return {
    ok: false,
    error:
      lastError ??
      new PipelineError(
        "EXTRACTION_PROVIDER_ERROR",
        502,
        false,
        "The extraction request failed.",
      ),
    attempts,
    usage: sumUsage(attempts.map((item) => item.usage)),
    model: modelId,
    durationMs: Date.now() - startedAt,
  };
}
