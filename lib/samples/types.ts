export type SampleId =
  | "happy"
  | "missing-number-scan"
  | "duplicate"
  | "split-overrun"
  | "ambiguous-po"
  | "price-variance"
  | "quantity-mismatch"
  | "gst-mismatch"
  | "missing-po"
  | "closed-po";

export type SampleDecision =
  | "auto_approved"
  | "needs_review"
  | "rejected";

export type SampleExtractionMethod = "text" | "vision";

export type SampleLayout = "classic" | "modern" | "compact";

export type InvoiceLineFixture = {
  description: string;
  quantity: string;
  unitPriceCents: number;
  amountCents: number;
};

export type InvoiceFixture = {
  vendorName: string;
  vendorAddress: string[];
  vendorEmail: string;
  invoiceNumber: string | null;
  invoiceDate: string;
  dueDate: string;
  poNumber: string | null;
  currency: "INR";
  billTo: string[];
  lineItems: InvoiceLineFixture[];
  subtotalCents: number;
  taxCents: number;
  taxLabel: string;
  shippingCents: number;
  totalCents: number;
  notes: string[];
};

export type SampleSourceEmail = {
  from: string;
  subject: string;
  receivedAt: string;
};

export type ExpectedSplitOutcome = {
  priorBilledCents: number;
  remainingBeforeCents: number;
  toleranceCents: number;
  overageCents: number;
};

export type ExpectedOutcome = {
  decision: SampleDecision;
  reasonCodes: string[];
  vendorName: string;
  poNumber: string | null;
  invoiceNumber: string | null;
  totalCents: number;
  extractionMethod: SampleExtractionMethod;
  duplicateOfInvoiceNumber?: string;
  split?: ExpectedSplitOutcome;
  candidatePoNumbers?: string[];
};

export type SampleDefinition = {
  id: SampleId;
  title: string;
  scenario: string;
  description: string;
  fileName: string;
  filePath: string;
  mimeType: "application/pdf";
  layout: SampleLayout;
  renderMode: "digital" | "scan";
  demoOrder: number;
  sourceEmail: SampleSourceEmail;
  invoice: InvoiceFixture;
  expected: ExpectedOutcome;
};
