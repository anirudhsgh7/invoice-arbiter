import { DEFAULT_CURRENCY, formatCents } from "../run/format";
import { formatQuantityMilli } from "../validation/normalize";

const UTC = "UTC";
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const ACRONYMS: Record<string, string> = {
  ap: "AP",
  ai: "AI",
  csv: "CSV",
  id: "ID",
  json: "JSON",
  pdf: "PDF",
  po: "PO",
};

export function humanizeCode(value: string): string {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return "";
  }

  const words = trimmed
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());

  const joined = words
    .map((word) => ACRONYMS[word] ?? word)
    .join(" ");

  if (joined.length === 0) {
    return "";
  }

  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)}`;
}

export function formatUtcDate(value: string | null): string {
  if (value === null) {
    return "—";
  }

  const datePart = DATE_ONLY.test(value) ? value : value.slice(0, 10);

  if (!DATE_ONLY.test(datePart)) {
    return "—";
  }

  const timestamp = Date.parse(`${datePart}T00:00:00.000Z`);

  if (!Number.isFinite(timestamp)) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: UTC,
  }).format(new Date(timestamp));
}

export function formatUtcDateTime(value: string | null): string {
  if (value === null) {
    return "—";
  }

  const timestamp = Date.parse(value);

  if (!Number.isFinite(timestamp)) {
    return "—";
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZone: UTC,
  }).formatToParts(new Date(timestamp));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";

  return `${part("month")} ${part("day")}, ${part("year")} · ${part("hour")}:${part("minute")}:${part("second")} UTC`;
}

export function formatSignedCents(
  cents: number | null,
  currency: string | null = DEFAULT_CURRENCY,
): string {
  if (cents === null || !Number.isFinite(cents)) {
    return "—";
  }

  const sign = cents > 0 ? "+" : cents < 0 ? "-" : "";

  return `${sign}${formatCents(Math.abs(cents), currency)}`;
}

export function formatSignedQuantityMilli(
  milli: number | null,
): string {
  if (milli === null || !Number.isFinite(milli)) {
    return "—";
  }

  const sign = milli > 0 ? "+" : milli < 0 ? "-" : "";
  const formatted = formatQuantityMilli(Math.abs(milli));

  return `${sign}${formatted ?? "—"}`;
}

export function formatPercent(
  value: number | null,
  digits = 1,
): string {
  if (value === null || !Number.isFinite(value)) {
    return "—";
  }

  return `${(value * 100).toFixed(digits)}%`;
}

export function formatScore(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "—";
  }

  return value.toFixed(3);
}

export function formatYesNo(value: boolean | null): string {
  if (value === null) {
    return "—";
  }

  return value ? "Yes" : "No";
}
