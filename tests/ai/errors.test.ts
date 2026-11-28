import { APICallError, NoOutputGeneratedError } from "ai";
import { describe, expect, it } from "vitest";

import { classifyProviderError } from "../../lib/ai/gemini";
import { PipelineError } from "../../lib/pipeline/errors";

function apiError(
  statusCode: number,
  responseBody?: string,
  isRetryable = false,
): APICallError {
  return new APICallError({
    message: "provider request failed",
    url: "https://generativelanguage.googleapis.com/v1/test",
    requestBodyValues: {},
    statusCode,
    responseHeaders: {},
    responseBody,
    isRetryable,
  });
}

function expectCode(error: unknown, code: string): void {
  expect(error).toBeInstanceOf(PipelineError);
  expect((error as PipelineError).code).toBe(code);
}

describe("Gemini failure classification", () => {
  it("classifies timeouts and aborts", () => {
    expectCode(
      classifyProviderError(
        new DOMException("aborted", "AbortError"),
      ),
      "EXTRACTION_TIMEOUT",
    );
    expectCode(
      classifyProviderError(
        Object.assign(new Error("timed out"), {
          name: "TimeoutError",
        }),
      ),
      "EXTRACTION_TIMEOUT",
    );
  });

  it("classifies rate limits", () => {
    const error = classifyProviderError(apiError(429));

    expectCode(error, "EXTRACTION_RATE_LIMITED");
    expect((error as PipelineError).retryable).toBe(true);
  });

  it("classifies authentication failures", () => {
    expectCode(
      classifyProviderError(apiError(401)),
      "EXTRACTION_AUTH_ERROR",
    );
    expectCode(
      classifyProviderError(
        apiError(400, "API key not valid"),
      ),
      "EXTRACTION_AUTH_ERROR",
    );
  });

  it("classifies provider 5xx failures", () => {
    const error = classifyProviderError(apiError(503));

    expectCode(error, "EXTRACTION_PROVIDER_ERROR");
    expect((error as PipelineError).retryable).toBe(true);
  });

  it("classifies empty model output", () => {
    expectCode(
      classifyProviderError(
        new NoOutputGeneratedError({ message: "no output" }),
      ),
      "EXTRACTION_EMPTY",
    );
  });

  it("falls back to a safe provider error", () => {
    const error = classifyProviderError(new Error("unknown"));

    expectCode(error, "EXTRACTION_PROVIDER_ERROR");
    expect((error as PipelineError).message).not.toContain("unknown");
  });
});
