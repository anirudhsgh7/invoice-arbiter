import type {
  SampleDefinition,
  SampleId,
} from "./types";

const BILL_TO = [
  "Aperture Manufacturing",
  "500 Harbor Boulevard, Suite 900",
  "Seattle, WA 98104",
];

function defineSample(
  sample: Omit<SampleDefinition, "filePath" | "mimeType">,
): SampleDefinition {
  return {
    ...sample,
    filePath: `/samples/${sample.fileName}`,
    mimeType: "application/pdf",
  };
}

export const sampleCatalog: SampleDefinition[] = [
  defineSample({
    id: "happy",
    title: "Northwind clean invoice",
    scenario: "Happy path",
    description:
      "Clean digital invoice with an explicit PO and matching line items.",
    fileName: "01-northwind-clean.pdf",
    layout: "classic",
    renderMode: "digital",
    demoOrder: 1,
    sourceEmail: {
      from: "Northwind Supply Co. <billing@northwindsupply.example>",
      subject: "Invoice NW-2026-0417 — PO 1042",
      receivedAt: "2026-11-18T09:14:00.000Z",
    },
    invoice: {
      vendorName: "Northwind Supply Co.",
      vendorAddress: ["1420 Foundry Lane", "Columbus, OH 43215"],
      vendorEmail: "billing@northwindsupply.example",
      invoiceNumber: "NW-2026-0417",
      invoiceDate: "2026-11-18",
      dueDate: "2026-12-18",
      poNumber: "PO-1042",
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Industrial Shelving Unit",
          quantity: "40",
          unitPriceCents: 7500,
          amountCents: 300000,
        },
        {
          description: "Heavy-Duty Storage Bin",
          quantity: "20",
          unitPriceCents: 7500,
          amountCents: 150000,
        },
      ],
      subtotalCents: 450000,
      taxCents: 36000,
      taxLabel: "Sales tax (8%)",
      shippingCents: 0,
      totalCents: 486000,
      notes: [
        "Payment terms: Net 30.",
        "Please reference the invoice number on remittance.",
      ],
    },
    expected: {
      decision: "auto_approved",
      reasonCodes: ["ALL_CHECKS_PASSED"],
      vendorName: "Northwind Supply Co.",
      poNumber: "PO-1042",
      invoiceNumber: "NW-2026-0417",
      totalCents: 486000,
      extractionMethod: "text",
    },
  }),

  defineSample({
    id: "missing-number-scan",
    title: "Helios scanned invoice",
    scenario: "Scanned · missing number",
    description:
      "Image-only scan with no invoice number; vision extraction is required.",
    fileName: "02-helios-scan-missing-number.pdf",
    layout: "modern",
    renderMode: "scan",
    demoOrder: 2,
    sourceEmail: {
      from: "Helios Print & Mail <accounts@heliosprint.example>",
      subject: "Invoice attached",
      receivedAt: "2026-11-14T07:42:00.000Z",
    },
    invoice: {
      vendorName: "Helios Print & Mail",
      vendorAddress: ["88 Press Avenue", "Portland, OR 97209"],
      vendorEmail: "accounts@heliosprint.example",
      invoiceNumber: null,
      invoiceDate: "2026-11-14",
      dueDate: "2026-12-14",
      poNumber: "PO-2087",
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Letterhead Sheet",
          quantity: "10000",
          unitPriceCents: 18,
          amountCents: 180000,
        },
        {
          description: "Envelope #10",
          quantity: "5000",
          unitPriceCents: 23,
          amountCents: 115000,
        },
      ],
      subtotalCents: 295000,
      taxCents: 26550,
      taxLabel: "Sales tax (9%)",
      shippingCents: 0,
      totalCents: 321550,
      notes: [
        "Payment terms: Net 30.",
        "Scanned copy submitted by accounts payable.",
      ],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["MISSING_INVOICE_NUMBER"],
      vendorName: "Helios Print & Mail",
      poNumber: "PO-2087",
      invoiceNumber: null,
      totalCents: 321550,
      extractionMethod: "vision",
    },
  }),

  defineSample({
    id: "duplicate",
    title: "Brightline duplicate resubmission",
    scenario: "Duplicate resubmission",
    description:
      "The seeded BL-8841 invoice re-sent in a different layout and file.",
    fileName: "03-brightline-duplicate.pdf",
    layout: "compact",
    renderMode: "digital",
    demoOrder: 3,
    sourceEmail: {
      from: "Brightline Office Co. <ar@brightlineoffice.example>",
      subject: "Re: Invoice BL-8841",
      receivedAt: "2026-11-25T11:05:00.000Z",
    },
    invoice: {
      vendorName: "Brightline Office Co.",
      vendorAddress: ["600 Market Street", "Denver, CO 80202"],
      vendorEmail: "ar@brightlineoffice.example",
      invoiceNumber: "BL-8841",
      invoiceDate: "2026-11-10",
      dueDate: "2026-12-10",
      poNumber: "PO-4108",
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Ergonomic Task Chair",
          quantity: "20",
          unitPriceCents: 6200,
          amountCents: 124000,
        },
      ],
      subtotalCents: 124000,
      taxCents: 0,
      taxLabel: "Tax included",
      shippingCents: 0,
      totalCents: 124000,
      notes: ["Tax included.", "Payment terms: Net 30."],
    },
    expected: {
      decision: "rejected",
      reasonCodes: ["DUPLICATE_INVOICE_NUMBER"],
      vendorName: "Brightline Office Co.",
      poNumber: "PO-4108",
      invoiceNumber: "BL-8841",
      totalCents: 124000,
      extractionMethod: "text",
      duplicateOfInvoiceNumber: "BL-8841",
    },
  }),

  defineSample({
    id: "split-overrun",
    title: "Cascade split invoice",
    scenario: "Split invoice · PO overrun",
    description:
      "Second invoice against a partially billed PO, exceeding the remaining tolerance.",
    fileName: "04-cascade-split-overrun.pdf",
    layout: "modern",
    renderMode: "digital",
    demoOrder: 4,
    sourceEmail: {
      from: "Cascade Facility Services <billing@cascadefacilities.example>",
      subject: "Invoice CF-2274 — PO 3011",
      receivedAt: "2026-11-24T08:20:00.000Z",
    },
    invoice: {
      vendorName: "Cascade Facility Services",
      vendorAddress: ["27 Civic Plaza", "Austin, TX 78701"],
      vendorEmail: "billing@cascadefacilities.example",
      invoiceNumber: "CF-2274",
      invoiceDate: "2026-11-24",
      dueDate: "2026-12-24",
      poNumber: "PO-3011",
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Window cleaning — Q4 (high-access included)",
          quantity: "1",
          unitPriceCents: 630000,
          amountCents: 630000,
        },
      ],
      subtotalCents: 630000,
      taxCents: 0,
      taxLabel: "Tax exempt",
      shippingCents: 0,
      totalCents: 630000,
      notes: [
        "Tax exempt certificate on file.",
        "Payment terms: Net 30.",
      ],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["PO_OVER_REMAINING"],
      vendorName: "Cascade Facility Services",
      poNumber: "PO-3011",
      invoiceNumber: "CF-2274",
      totalCents: 630000,
      extractionMethod: "text",
      split: {
        priorBilledCents: 600000,
        remainingBeforeCents: 600000,
        toleranceCents: 24000,
        overageCents: 30000,
      },
    },
  }),

  defineSample({
    id: "ambiguous-po",
    title: "Meridian ambiguous PO invoice",
    scenario: "Implied PO · ambiguous",
    description:
      "No PO reference, with two near-identical open POs for the same vendor.",
    fileName: "05-meridian-ambiguous-po.pdf",
    layout: "compact",
    renderMode: "digital",
    demoOrder: 5,
    sourceEmail: {
      from: "Meridian Industrial Supply <finance@meridianindustrial.example>",
      subject: "Meridian invoice — November",
      receivedAt: "2026-11-21T13:37:00.000Z",
    },
    invoice: {
      vendorName: "Meridian Industrial Supply",
      vendorAddress: ["910 Industrial Way", "Cleveland, OH 44113"],
      vendorEmail: "finance@meridianindustrial.example",
      invoiceNumber: "MI-9912",
      invoiceDate: "2026-11-21",
      dueDate: "2026-12-21",
      poNumber: null,
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Precision Fitting",
          quantity: "500",
          unitPriceCents: 1682,
          amountCents: 841000,
        },
      ],
      subtotalCents: 841000,
      taxCents: 0,
      taxLabel: "Tax included",
      shippingCents: 0,
      totalCents: 841000,
      notes: ["Tax included.", "Payment terms: Net 30."],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["PO_AMBIGUOUS"],
      vendorName: "Meridian Industrial Supply",
      poNumber: null,
      invoiceNumber: "MI-9912",
      totalCents: 841000,
      extractionMethod: "text",
      candidatePoNumbers: ["PO-5018", "PO-5021"],
    },
  }),
];

export const sampleIds: SampleId[] = sampleCatalog.map(
  (sample) => sample.id,
);

export function getSampleById(id: SampleId): SampleDefinition {
  const sample = sampleCatalog.find((item) => item.id === id);

  if (!sample) {
    throw new Error(`Unknown sample: ${id}`);
  }

  return sample;
}

export function getSampleFileUrl(id: SampleId): string {
  return getSampleById(id).filePath;
}
