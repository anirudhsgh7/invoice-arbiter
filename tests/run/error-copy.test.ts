import { describe, expect, it } from "vitest";

import { describeRunError } from "../../lib/run/error-copy";

const FALLBACK = {
  message: "The request failed.",
  retryable: true,
};

describe("run error copy", () => {
  it("gives rate limits a specific title and retry", () => {
    const copy = describeRunError(
      "EXTRACTION_RATE_LIMITED",
      FALLBACK,
    );

    expect(copy.title).toBe(
      "Extraction is temporarily rate limited",
    );
    expect(copy.retryable).toBe(true);
    expect(copy.nextAction).toContain("Wait");
    expect(copy.guidance).toContain("No payment action");
  });

  it("gives timeouts a specific title and retry", () => {
    const copy = describeRunError("EXTRACTION_TIMEOUT", FALLBACK);

    expect(copy.title).toBe("Extraction timed out");
    expect(copy.retryable).toBe(true);
  });

  it("does not offer retry for auth, empty output, or invalid PDFs", () => {
    for (const code of [
      "EXTRACTION_AUTH_ERROR",
      "MISSING_API_KEY",
      "EXTRACTION_EMPTY",
      "PDF_PARSE_ERROR",
      "FILE_TOO_LARGE",
      "RULES_UNAVAILABLE",
    ]) {
      const copy = describeRunError(code, FALLBACK);

      expect(copy.retryable).toBe(false);
      expect(copy.title.length).toBeGreaterThan(0);
      expect(copy.guidance.length).toBeGreaterThan(0);
      expect(copy.nextAction.length).toBeGreaterThan(0);
    }
  });

  it("keeps provider errors conditional on the server retry flag", () => {
    expect(
      describeRunError("EXTRACTION_PROVIDER_ERROR", {
        ...FALLBACK,
        retryable: false,
      }).retryable,
    ).toBe(false);
    expect(
      describeRunError("EXTRACTION_PROVIDER_ERROR", FALLBACK)
        .retryable,
    ).toBe(true);
  });

  it("falls back safely for unknown codes", () => {
    const copy = describeRunError("SOMETHING_NEW", FALLBACK);

    expect(copy.title).toBe("Run interrupted");
    expect(copy.retryable).toBe(true);
    expect(copy.guidance).not.toContain("SOMETHING_NEW");
  });

  it("does not expose request details or stack traces", () => {
    const copy = describeRunError(
      "EXTRACTION_RATE_LIMITED",
      FALLBACK,
    );
    const text = JSON.stringify(copy);

    expect(text).not.toContain("responseBody");
    expect(text).not.toContain("apiKey");
    expect(text).not.toContain("stack");
  });
});
