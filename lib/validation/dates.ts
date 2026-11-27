import type {
  DateFormat,
  DateNormalization,
  ValidationOptions,
} from "./types";

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const MONTH_NAME =
  "january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec";

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const YEAR_SLASH_PATTERN = /^(\d{4})\/(\d{2})\/(\d{2})$/;
const US_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const MONTH_NAME_PATTERN = new RegExp(
  `^(${MONTH_NAME})\\s+(\\d{1,2}),?\\s+(\\d{4})$`,
  "i",
);
const DAY_MONTH_NAME_PATTERN = new RegExp(
  `^(\\d{1,2})\\s+(${MONTH_NAME})\\s+(\\d{4})$`,
  "i",
);

const MS_PER_DAY = 86_400_000;

export const DEFAULT_MAX_INVOICE_AGE_DAYS = 365;
export const DEFAULT_MAX_DUE_DATE_DAYS = 365;
export const DEFAULT_ALLOW_FUTURE_DAYS = 1;

function isRealDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCFullYear(year);

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toIso(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function result(
  raw: string | null,
  value: string | null,
  format: DateFormat | null,
  issue: string | null = null,
): DateNormalization {
  return { raw, value, format, issue };
}

export function normalizeDate(value: string | null): DateNormalization {
  if (value === null) {
    return result(null, null, null);
  }

  const raw = value.trim();

  if (raw.length === 0) {
    return result(null, null, null);
  }

  if (/[T:]/.test(raw)) {
    return result(
      raw,
      null,
      null,
      "Date-time values are not accepted; use a date-only value.",
    );
  }

  const iso = ISO_PATTERN.exec(raw);

  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);

    return isRealDate(year, month, day)
      ? result(raw, toIso(year, month, day), "iso")
      : result(raw, null, null, "The date is not a real calendar date.");
  }

  const yearSlash = YEAR_SLASH_PATTERN.exec(raw);

  if (yearSlash) {
    const year = Number(yearSlash[1]);
    const month = Number(yearSlash[2]);
    const day = Number(yearSlash[3]);

    return isRealDate(year, month, day)
      ? result(raw, toIso(year, month, day), "year-slash")
      : result(raw, null, null, "The date is not a real calendar date.");
  }

  const us = US_PATTERN.exec(raw);

  if (us) {
    const month = Number(us[1]);
    const day = Number(us[2]);
    const year = Number(us[3]);

    if (month > 12 || day > 31) {
      return result(raw, null, null, "The date is not a valid month/day/year.");
    }

    if (day <= 12) {
      return result(
        raw,
        null,
        null,
        "The date is ambiguous; provide YYYY-MM-DD.",
      );
    }

    return isRealDate(year, month, day)
      ? result(raw, toIso(year, month, day), "us")
      : result(raw, null, null, "The date is not a real calendar date.");
  }

  const monthName = MONTH_NAME_PATTERN.exec(raw);

  if (monthName) {
    const month = MONTHS[monthName[1]?.toLowerCase() ?? ""];
    const day = Number(monthName[2]);
    const year = Number(monthName[3]);

    if (month && isRealDate(year, month, day)) {
      return result(raw, toIso(year, month, day), "month-name");
    }

    return result(raw, null, null, "The date is not a real calendar date.");
  }

  const dayMonthName = DAY_MONTH_NAME_PATTERN.exec(raw);

  if (dayMonthName) {
    const day = Number(dayMonthName[1]);
    const month = MONTHS[dayMonthName[2]?.toLowerCase() ?? ""];
    const year = Number(dayMonthName[3]);

    if (month && isRealDate(year, month, day)) {
      return result(raw, toIso(year, month, day), "day-month-name");
    }

    return result(raw, null, null, "The date is not a real calendar date.");
  }

  return result(
    raw,
    null,
    null,
    "The date is not in a supported unambiguous format.",
  );
}

export function currentUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function dateToUtc(value: string): number {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function addDays(value: string, days: number): string {
  const date = new Date(dateToUtc(value) + days * MS_PER_DAY);
  return date.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round((dateToUtc(to) - dateToUtc(from)) / MS_PER_DAY);
}

export type DateSanity = {
  today: string;
  future: boolean;
  stale: boolean;
  dueBeforeInvoice: boolean;
  dueTooFar: boolean;
};

export function checkDateSanity(
  invoiceDate: string | null,
  dueDate: string | null,
  options: ValidationOptions = {},
): DateSanity {
  const today = options.today ?? currentUtcDate();
  const maxInvoiceAgeDays =
    options.maxInvoiceAgeDays ?? DEFAULT_MAX_INVOICE_AGE_DAYS;
  const maxDueDateDays =
    options.maxDueDateDays ?? DEFAULT_MAX_DUE_DATE_DAYS;
  const allowFutureDays =
    options.allowFutureDays ?? DEFAULT_ALLOW_FUTURE_DAYS;

  if (invoiceDate === null) {
    return {
      today,
      future: false,
      stale: false,
      dueBeforeInvoice: false,
      dueTooFar: false,
    };
  }

  const daysFromToday = daysBetween(today, invoiceDate);

  return {
    today,
    future: daysFromToday > allowFutureDays,
    stale: daysFromToday < -maxInvoiceAgeDays,
    dueBeforeInvoice: dueDate !== null && dueDate < invoiceDate,
    dueTooFar:
      dueDate !== null && dueDate > addDays(invoiceDate, maxDueDateDays),
  };
}
