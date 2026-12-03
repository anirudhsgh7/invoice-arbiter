const LEGAL_SUFFIXES = new Set([
  "co",
  "company",
  "corp",
  "corporation",
  "inc",
  "incorporated",
  "llc",
  "llp",
  "ltd",
  "limited",
  "plc",
  "private",
  "pvt",
  "gmbh",
  "pty",
  "srl",
]);

const QUANTITY_PATTERN = /^(\d+)(?:\.(\d{1,3}))?$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;

export function trimOrNull(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeVendorName(value: string | null): string | null {
  const trimmed = trimOrNull(value);

  if (trimmed === null) {
    return null;
  }

  const cleaned = trimmed
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the\s+/, "");

  if (cleaned.length === 0) {
    return null;
  }

  const tokens = cleaned.split(" ");
  let removed = 0;

  while (
    tokens.length > 1 &&
    removed < 2 &&
    LEGAL_SUFFIXES.has(tokens[tokens.length - 1])
  ) {
    tokens.pop();
    removed += 1;
  }

  const normalized = tokens.join(" ").trim();
  return normalized.length > 0 ? normalized : null;
}

export function normalizeReference(value: string | null): string | null {
  const trimmed = trimOrNull(value);

  if (trimmed === null) {
    return null;
  }

  const normalized = trimmed
    .toLowerCase()
    .replace(/[#\/\\_.\s]+/g, "-")
    .replace(/[^a-z0-9-]+/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized.length > 0 ? normalized : null;
}

export function compactReference(value: string | null): string | null {
  const normalized = normalizeReference(value);
  return normalized === null ? null : normalized.replace(/-/g, "");
}

export function normalizeInvoiceNumber(value: string | null): string | null {
  return normalizeReference(value);
}

export function normalizePoNumber(value: string | null): string | null {
  return normalizeReference(value);
}

export function normalizeCurrencyCode(value: string | null): string | null {
  const trimmed = trimOrNull(value);

  if (trimmed === null) {
    return null;
  }

  const upper = trimmed.toUpperCase();
  return CURRENCY_PATTERN.test(upper) ? upper : null;
}

export function parseQuantityToMilli(value: string | null): number | null {
  const trimmed = trimOrNull(value);

  if (trimmed === null) {
    return null;
  }

  const match = QUANTITY_PATTERN.exec(trimmed.replace(/,/g, ""));

  if (!match) {
    return null;
  }

  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(3, "0"));
  const milli = whole * 1000 + fraction;

  if (!Number.isSafeInteger(milli)) {
    return null;
  }

  return milli;
}

export function formatQuantityMilli(milli: number | null): string | null {
  if (milli === null) {
    return null;
  }

  const whole = Math.floor(milli / 1000);
  const fraction = milli % 1000;

  if (fraction === 0) {
    return String(whole);
  }

  return `${whole}.${String(fraction).padStart(3, "0").replace(/0+$/, "")}`;
}
