import { describe, expect, it } from "vitest";

import {
  parseRetryAfterMs,
  resolveRetryDelayMs,
  retryFallbackDelayMs,
} from "../../lib/ai/retry";

const NOW = Date.parse("2026-11-27T12:00:00.000Z");

describe("Retry-After parsing", () => {
  it("parses delta-seconds", () => {
    expect(parseRetryAfterMs("2", NOW)).toBe(2000);
    expect(parseRetryAfterMs("0", NOW)).toBe(0);
  });

  it("parses an HTTP-date", () => {
    expect(
      parseRetryAfterMs(
        new Date(NOW + 3000).toUTCString(),
        NOW,
      ),
    ).toBe(3000);
  });

  it("clamps past dates to zero", () => {
    expect(
      parseRetryAfterMs(
        new Date(NOW - 30_000).toUTCString(),
        NOW,
      ),
    ).toBe(0);
  });

  it("caps the delay at five seconds", () => {
    expect(parseRetryAfterMs("120", NOW)).toBe(5000);
  });

  it("returns null for missing or invalid values", () => {
    expect(parseRetryAfterMs(null, NOW)).toBeNull();
    expect(parseRetryAfterMs("", NOW)).toBeNull();
    expect(parseRetryAfterMs("not-a-date", NOW)).toBeNull();
  });

  it("falls back to jittered backoff", () => {
    expect(retryFallbackDelayMs(1, () => 0)).toBe(1000);
    expect(retryFallbackDelayMs(1, () => 0.999)).toBe(1249);
    expect(retryFallbackDelayMs(10, () => 0)).toBe(5000);
    expect(resolveRetryDelayMs(null, 1, NOW, () => 0)).toBe(1000);
    expect(resolveRetryDelayMs("2", 1, NOW, () => 0)).toBe(2000);
  });
});
