const MAX_RETRY_DELAY_MS = 5_000;
const BASE_RETRY_DELAY_MS = 1_000;
const RETRY_JITTER_MS = 250;

export function parseRetryAfterMs(
  value: string | null,
  now: number = Date.now(),
): number | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return null;
  }

  if (/^\d+$/.test(trimmed)) {
    const milliseconds = Number(trimmed) * 1000;

    return Number.isFinite(milliseconds)
      ? Math.min(milliseconds, MAX_RETRY_DELAY_MS)
      : null;
  }

  const parsed = Date.parse(trimmed);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  return Math.min(Math.max(parsed - now, 0), MAX_RETRY_DELAY_MS);
}

export function retryFallbackDelayMs(
  attempt: number,
  random: () => number = Math.random,
): number {
  const jitter = Math.floor(Math.max(0, Math.min(1, random())) * RETRY_JITTER_MS);

  return Math.min(
    BASE_RETRY_DELAY_MS * Math.max(1, attempt) + jitter,
    MAX_RETRY_DELAY_MS,
  );
}

export function resolveRetryDelayMs(
  retryAfter: string | null,
  attempt: number,
  now: number = Date.now(),
  random: () => number = Math.random,
): number {
  return (
    parseRetryAfterMs(retryAfter, now) ??
    retryFallbackDelayMs(attempt, random)
  );
}
