import type { PipelineStage } from "../pipeline/events";
import type { RunResultData } from "./types";

export const STAGE_LABELS: Record<PipelineStage, string> = {
  intake: "Intake",
  read: "Read",
  extract: "AI Extract",
  validate: "Validate",
  match: "Match",
  decide: "Decide",
  record: "Record",
};

export type DecisionTone = "approved" | "review" | "rejected";

export function stageLabel(stage: PipelineStage): string {
  return STAGE_LABELS[stage];
}

export function decisionLabel(
  decision: RunResultData["decision"],
): string {
  switch (decision) {
    case "auto_approved":
      return "Auto-approved";
    case "needs_review":
      return "Needs review";
    case "rejected":
      return "Rejected";
  }
}

export function decisionTone(
  decision: RunResultData["decision"],
): DecisionTone {
  switch (decision) {
    case "auto_approved":
      return "approved";
    case "needs_review":
      return "review";
    case "rejected":
      return "rejected";
  }
}

export const DEFAULT_CURRENCY = "INR" as const;

function currencyCode(currency: string | null): string {
  return currency !== null && /^[A-Z]{3}$/.test(currency)
    ? currency
    : DEFAULT_CURRENCY;
}

export function formatCents(
  cents: number | null,
  currency: string | null = DEFAULT_CURRENCY,
): string {
  if (cents === null || !Number.isFinite(cents)) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currencyCode(currency),
  }).format(cents / 100);
}

export function formatCompactCents(
  cents: number | null,
  currency: string | null = DEFAULT_CURRENCY,
): string {
  if (cents === null || !Number.isFinite(cents)) {
    return "—";
  }

  const hasCents = Math.abs(cents) % 100 !== 0;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currencyCode(currency),
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(cents / 100);
}

export function formatMetricCents(
  cents: number | null,
  currency: string | null = DEFAULT_CURRENCY,
): string {
  if (cents === null || !Number.isFinite(cents)) {
    return "—";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currencyCode(currency),
    notation: "compact",
    compactDisplay: "short",
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatConfidence(confidence: number): {
  percent: string;
  exact: string;
} {
  const safe = Number.isFinite(confidence)
    ? Math.min(1, Math.max(0, confidence))
    : 0;

  return {
    percent: `${(safe * 100).toFixed(1)}%`,
    exact: safe.toFixed(3),
  };
}

export function formatDuration(durationMs: number | null): string {
  if (durationMs === null || !Number.isFinite(durationMs)) {
    return "—";
  }

  const safe = Math.max(0, durationMs);

  return safe < 1000
    ? `${Math.round(safe)} ms`
    : `${(safe / 1000).toFixed(1)} s`;
}

export function formatEventTime(at: string): string {
  const date = new Date(at);

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  return date.toISOString().slice(11, 23);
}

export function formatInboxTime(at: string): string {
  const date = new Date(at);

  if (!Number.isFinite(date.getTime())) {
    return "—";
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  const hour = part("hour") === "24" ? "00" : part("hour");

  return `${part("month")} ${part("day")} · ${hour}:${part("minute")} UTC`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "—";
  }

  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function shortHash(value: string): string {
  return value.length <= 10 ? value : `${value.slice(0, 10)}…`;
}

export function formatInteger(value: number): string {
  return Number.isFinite(value)
    ? value.toLocaleString("en-IN")
    : "—";
}
