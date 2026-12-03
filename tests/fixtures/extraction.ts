import type { InvoiceExtraction } from "../../lib/ai/schema";
import { parseExtraction } from "../../lib/pipeline/parse";
import { getSampleById, type SampleId } from "../../lib/samples";
import type { ValidationInput } from "../../lib/validation/types";

const CONFIDENCE = 0.98;

function field<T>(
  value: T | null,
  evidence: string,
): { value: T | null; confidence: number; evidence: string } {
  return { value, confidence: CONFIDENCE, evidence };
}

function money(cents: number): string {
  return (cents / 100).toFixed(2);
}

function taxModeFromLabel(
  label: string,
): "separated" | "included" | "exempt" | "unknown" {
  const normalized = label.toLowerCase();

  if (normalized.includes("exempt")) {
    return "exempt";
  }

  if (normalized.includes("included")) {
    return "included";
  }

  if (
    normalized.includes("tax") ||
    normalized.includes("gst") ||
    normalized.includes("cgst") ||
    normalized.includes("sgst") ||
    normalized.includes("igst")
  ) {
    return "separated";
  }

  return "unknown";
}

export function rawFromSample(id: SampleId): InvoiceExtraction {
  const sample = getSampleById(id);
  const invoice = sample.invoice;

  return {
    documentType: field("invoice", "Document title"),
    vendorName: field(invoice.vendorName, `Vendor: ${invoice.vendorName}`),
    invoiceNumber: field(
      invoice.invoiceNumber,
      invoice.invoiceNumber ?? "No invoice number",
    ),
    invoiceDate: field(invoice.invoiceDate, `Date: ${invoice.invoiceDate}`),
    dueDate: field(invoice.dueDate, `Due: ${invoice.dueDate}`),
    poNumber: field(invoice.poNumber, invoice.poNumber ?? "No PO reference"),
    currency: field(invoice.currency, invoice.currency),
    taxMode: field(
      taxModeFromLabel(invoice.taxLabel),
      invoice.taxLabel,
    ),
    lineItems: invoice.lineItems.map((line) => ({
      description: line.description,
      quantity: line.quantity,
      unitPrice: money(line.unitPriceCents),
      amount: money(line.amountCents),
      confidence: CONFIDENCE,
      evidence: `${line.quantity} ${line.description}`,
    })),
    subtotal: field(money(invoice.subtotalCents), "Subtotal"),
    tax: field(money(invoice.taxCents), invoice.taxLabel),
    shipping: field(money(invoice.shippingCents), "Shipping"),
    total: field(money(invoice.totalCents), "Total"),
    overallConfidence: 0.95,
    notes: [],
  };
}

export function inputFromRaw(raw: InvoiceExtraction): ValidationInput {
  return {
    raw,
    extraction: parseExtraction(raw),
  };
}

export function buildValidationInput(id: SampleId): ValidationInput {
  return inputFromRaw(rawFromSample(id));
}
