import { z } from "zod";

// Keep this schema deliberately simple. Gemini rejects provider schemas with
// many bounds, long descriptions, or large array limits as "too many states".
// Strict limits and clamping live in lib/pipeline/parse.ts instead.
const confidenceSchema = z.number();
const evidenceSchema = z.string();

const documentTypeSchema = z.enum([
  "invoice",
  "credit_note",
  "statement",
  "other",
]);

const taxModeSchema = z.enum([
  "separated",
  "included",
  "exempt",
  "unknown",
]);

function fieldSchema<T extends z.ZodType>(value: T) {
  return z.object({
    value: value.nullable(),
    confidence: confidenceSchema,
    evidence: evidenceSchema,
  });
}

const lineItemSchema = z.object({
  description: z.string(),
  quantity: z.string().nullable(),
  unitPrice: z.string().nullable(),
  amount: z.string().nullable(),
  confidence: confidenceSchema,
  evidence: evidenceSchema,
});

export const invoiceExtractionSchema = z.object({
  documentType: fieldSchema(documentTypeSchema),
  vendorName: fieldSchema(z.string()),
  invoiceNumber: fieldSchema(z.string()),
  invoiceDate: fieldSchema(z.string()),
  dueDate: fieldSchema(z.string()),
  poNumber: fieldSchema(z.string()),
  currency: fieldSchema(z.string()),
  taxMode: fieldSchema(taxModeSchema),
  lineItems: z.array(lineItemSchema),
  subtotal: fieldSchema(z.string()),
  tax: fieldSchema(z.string()),
  shipping: fieldSchema(z.string()),
  total: fieldSchema(z.string()),
  overallConfidence: confidenceSchema,
  notes: z.array(z.string()),
});

export type InvoiceExtraction = z.infer<typeof invoiceExtractionSchema>;
