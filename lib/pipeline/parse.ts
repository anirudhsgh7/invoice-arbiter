import type { InvoiceExtraction } from "../ai/schema";
import type {
  DocumentType,
  ExtractionResult,
  ParsedLineItem,
  TaxMode,
} from "./types";

const MONEY_PATTERN = /^(-?)(\d+)(?:\.(\d{1,2}))?$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;

function trimOrNull(value: string | null, maxLength = 500): string | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim().slice(0, maxLength);
  return trimmed.length > 0 ? trimmed : null;
}

function roundConfidence(value: number): number {
  return Math.round(Math.min(1, Math.max(0, value)) * 1000) / 1000;
}

export function parseMoneyToCents(value: string | null): number | null {
  const trimmed = trimOrNull(value);

  if (trimmed === null) {
    return null;
  }

  const cleaned = trimmed
    .replace(/₹/g, "")
    .replace(/\binr\b/gi, "")
    .replace(/\brs\.?/gi, "")
    .replace(/,/g, "")
    .replace(/\s+/g, "");

  const match = MONEY_PATTERN.exec(cleaned);

  if (!match) {
    return null;
  }

  const sign = match[1];
  const whole = match[2];
  const fraction = match[3] ?? "";

  if (sign === "-") {
    return null;
  }

  const wholeCents = Number(whole) * 100;
  const fractionCents = Number(fraction.padEnd(2, "0"));
  const cents = wholeCents + fractionCents;

  if (!Number.isSafeInteger(cents) || cents < 0) {
    return null;
  }

  return cents;
}

export function parseIsoDate(value: string | null): string | null {
  const trimmed = trimOrNull(value);

  if (trimmed === null) {
    return null;
  }

  const match = ISO_DATE_PATTERN.exec(trimmed);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function normalizeCurrency(value: string | null): string | null {
  const trimmed = trimOrNull(value);

  if (trimmed === null) {
    return null;
  }

  const upper = trimmed.toUpperCase();
  return CURRENCY_PATTERN.test(upper) ? upper : null;
}

function parseMoneyField(
  label: string,
  value: string | null,
  warnings: string[],
): number | null {
  const parsed = parseMoneyToCents(value);

  if (value !== null && trimOrNull(value) !== null && parsed === null) {
    warnings.push(`${label} could not be parsed as a non-negative amount.`);
  }

  return parsed;
}

function parseDateField(
  label: string,
  value: string | null,
  warnings: string[],
): string | null {
  const parsed = parseIsoDate(value);

  if (value !== null && trimOrNull(value) !== null && parsed === null) {
    warnings.push(`${label} is not in YYYY-MM-DD format.`);
  }

  return parsed;
}

function parseCurrencyField(
  value: string | null,
  warnings: string[],
): string | null {
  const parsed = normalizeCurrency(value);

  if (value !== null && trimOrNull(value) !== null && parsed === null) {
    warnings.push("Currency is not a three-letter ISO code.");
  }

  return parsed;
}

function inferCurrencyFromRupeeEvidence(
  extraction: InvoiceExtraction,
  parsedCurrency: string | null,
  warnings: string[],
): string | null {
  if (parsedCurrency !== null) {
    return parsedCurrency;
  }

  const evidence = [
    extraction.subtotal.value ?? "",
    extraction.subtotal.evidence,
    extraction.tax.value ?? "",
    extraction.tax.evidence,
    extraction.shipping.value ?? "",
    extraction.shipping.evidence,
    extraction.total.value ?? "",
    extraction.total.evidence,
    ...extraction.lineItems.flatMap((line) => [
      line.unitPrice ?? "",
      line.amount ?? "",
      line.evidence,
    ]),
  ].join(" ");

  if (/(?:₹|rs\.?|inr)\s*\d/i.test(evidence)) {
    warnings.push(
      "Currency code was not printed; inferred INR from rupee amounts.",
    );
    return "INR";
  }

  return null;
}

function parseLineItems(
  extraction: InvoiceExtraction,
  warnings: string[],
): ParsedLineItem[] {
  if (extraction.lineItems.length > 50) {
    warnings.push("Line items were truncated to 50 entries.");
  }

  return extraction.lineItems.slice(0, 50).map((line, index) => {
    const label = `Line ${index + 1}`;

    return {
      description: line.description.trim().slice(0, 300),
      quantity: trimOrNull(line.quantity, 100),
      unitPriceCents: parseMoneyField(
        `${label} unit price`,
        line.unitPrice,
        warnings,
      ),
      amountCents: parseMoneyField(`${label} amount`, line.amount, warnings),
      confidence: roundConfidence(line.confidence),
      evidence: line.evidence.trim().slice(0, 500),
    };
  });
}

function checkCriticalEvidence(
  extraction: InvoiceExtraction,
  warnings: string[],
): void {
  const criticalFields: Array<[string, InvoiceExtraction["vendorName"]]> = [
    ["Vendor name", extraction.vendorName],
    ["Invoice number", extraction.invoiceNumber],
    ["Invoice date", extraction.invoiceDate],
    ["Total", extraction.total],
  ];

  for (const [label, field] of criticalFields) {
    if (
      field.value !== null &&
      field.value.trim().length > 0 &&
      field.evidence.trim().length === 0
    ) {
      warnings.push(`${label} has no supporting evidence.`);
    }
  }
}

export function parseExtraction(
  extraction: InvoiceExtraction,
): ExtractionResult {
  const warnings: string[] = [];

  const documentType: DocumentType =
    extraction.documentType.value ?? "other";
  const taxMode: TaxMode = extraction.taxMode.value ?? "unknown";
  const parsedCurrency = parseCurrencyField(extraction.currency.value, warnings);
  const currency = inferCurrencyFromRupeeEvidence(
    extraction,
    parsedCurrency,
    warnings,
  );

  const shippingRaw = trimOrNull(extraction.shipping.value, 50);
  const taxRaw = trimOrNull(extraction.tax.value, 50);
  const shippingCents =
    shippingRaw === null
      ? 0
      : parseMoneyField("Shipping", extraction.shipping.value, warnings);
  const taxCents =
    taxRaw === null && (taxMode === "included" || taxMode === "exempt")
      ? 0
      : parseMoneyField("Tax", extraction.tax.value, warnings);

  const result: ExtractionResult = {
    documentType,
    vendorName: trimOrNull(extraction.vendorName.value, 300),
    invoiceNumber: trimOrNull(extraction.invoiceNumber.value, 100),
    invoiceDate: parseDateField(
      "Invoice date",
      extraction.invoiceDate.value,
      warnings,
    ),
    dueDate: parseDateField("Due date", extraction.dueDate.value, warnings),
    poNumber: trimOrNull(extraction.poNumber.value, 100),
    currency,
    taxMode,
    lineItems: parseLineItems(extraction, warnings),
    subtotalCents: parseMoneyField(
      "Subtotal",
      extraction.subtotal.value,
      warnings,
    ),
    taxCents,
    shippingCents,
    totalCents: parseMoneyField("Total", extraction.total.value, warnings),
    confidence: roundConfidence(extraction.overallConfidence),
    warnings,
  };

  checkCriticalEvidence(extraction, warnings);

  return result;
}
