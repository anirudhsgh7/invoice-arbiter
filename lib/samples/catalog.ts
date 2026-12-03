import type {
  SampleDefinition,
  SampleId,
} from "./types";

const BILL_TO = [
  "Aperture Manufacturing India Pvt. Ltd.",
  "Level 4, Prestige Tech Park, Outer Ring Road",
  "Bengaluru, Karnataka 560103",
];

const BUYER_GSTIN = "Buyer GSTIN: 29AAACA1234B1Z7.";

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
    title: "Sundara clean invoice",
    scenario: "Happy path",
    description:
      "Clean digital invoice with an explicit PO and matching line items.",
    fileName: "01-sundara-clean.pdf",
    layout: "classic",
    renderMode: "digital",
    demoOrder: 1,
    sourceEmail: {
      from: "Sundara Industrial Supplies <billing@sundaraindustrial.example>",
      subject: "Invoice SIS-2026-0417 — PO-1042",
      receivedAt: "2026-11-18T09:14:00.000Z",
    },
    invoice: {
      vendorName: "Sundara Industrial Supplies Pvt. Ltd.",
      vendorAddress: [
        "Plot 14, Peenya Industrial Area, Phase II",
        "Bengaluru, Karnataka 560058",
      ],
      vendorEmail: "billing@sundaraindustrial.example",
      invoiceNumber: "SIS-2026-0417",
      invoiceDate: "2026-11-18",
      dueDate: "2026-12-18",
      poNumber: "PO-1042",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Industrial Shelving Unit",
          quantity: "40",
          unitPriceCents: 600_000,
          amountCents: 24_000_000,
        },
        {
          description: "Heavy-Duty Storage Bin",
          quantity: "20",
          unitPriceCents: 800_000,
          amountCents: 16_000_000,
        },
      ],
      subtotalCents: 40_000_000,
      taxCents: 7_200_000,
      taxLabel: "CGST 9% + SGST 9%",
      shippingCents: 0,
      totalCents: 47_200_000,
      notes: [
        "Vendor GSTIN: 29AAACS1234A1Z5.",
        BUYER_GSTIN,
        "Payment terms: Net 30.",
        "Please reference the invoice number on remittance.",
      ],
    },
    expected: {
      decision: "auto_approved",
      reasonCodes: ["ALL_CHECKS_PASSED"],
      vendorName: "Sundara Industrial Supplies Pvt. Ltd.",
      poNumber: "PO-1042",
      invoiceNumber: "SIS-2026-0417",
      totalCents: 47_200_000,
      extractionMethod: "text",
    },
  }),

  defineSample({
    id: "missing-number-scan",
    title: "Meghdoot scanned invoice",
    scenario: "Scanned · missing number",
    description:
      "Image-only scan with no invoice number; vision extraction is required.",
    fileName: "02-meghdoot-scan-missing-number.pdf",
    layout: "modern",
    renderMode: "scan",
    demoOrder: 2,
    sourceEmail: {
      from: "Meghdoot Print & Mail <accounts@meghdootprint.example>",
      subject: "Invoice attached",
      receivedAt: "2026-11-14T07:42:00.000Z",
    },
    invoice: {
      vendorName: "Meghdoot Print & Mail Pvt. Ltd.",
      vendorAddress: [
        "Survey 42, Hadapsar Industrial Estate",
        "Pune, Maharashtra 411013",
      ],
      vendorEmail: "accounts@meghdootprint.example",
      invoiceNumber: null,
      invoiceDate: "2026-11-14",
      dueDate: "2026-12-14",
      poNumber: "PO-2087",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Letterhead Sheet",
          quantity: "10000",
          unitPriceCents: 2_000,
          amountCents: 20_000_000,
        },
        {
          description: "Envelope #10",
          quantity: "5000",
          unitPriceCents: 2_000,
          amountCents: 10_000_000,
        },
      ],
      subtotalCents: 30_000_000,
      taxCents: 5_400_000,
      taxLabel: "IGST 18%",
      shippingCents: 0,
      totalCents: 35_400_000,
      notes: [
        "Vendor GSTIN: 27AAACM5678B1Z2.",
        BUYER_GSTIN,
        "Payment terms: Net 30.",
        "Scanned copy submitted by accounts payable.",
      ],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["MISSING_INVOICE_NUMBER"],
      vendorName: "Meghdoot Print & Mail Pvt. Ltd.",
      poNumber: "PO-2087",
      invoiceNumber: null,
      totalCents: 35_400_000,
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
      from: "Brightline Office Solutions <ar@brightlineoffice.example>",
      subject: "Re: Invoice BL-8841",
      receivedAt: "2026-11-25T11:05:00.000Z",
    },
    invoice: {
      vendorName: "Brightline Office Solutions Pvt. Ltd.",
      vendorAddress: [
        "Tower B, Cyber Hub, DLF Phase 2",
        "Gurugram, Haryana 122002",
      ],
      vendorEmail: "ar@brightlineoffice.example",
      invoiceNumber: "BL-8841",
      invoiceDate: "2026-11-10",
      dueDate: "2026-12-10",
      poNumber: "PO-4108",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Ergonomic Task Chair",
          quantity: "20",
          unitPriceCents: 620_000,
          amountCents: 12_400_000,
        },
      ],
      subtotalCents: 12_400_000,
      taxCents: 0,
      taxLabel: "GST 18% included",
      shippingCents: 0,
      totalCents: 12_400_000,
      notes: [
        "Vendor GSTIN: 06AAACB9012C1Z8.",
        BUYER_GSTIN,
        "GST 18% included.",
        "Payment terms: Net 30.",
      ],
    },
    expected: {
      decision: "rejected",
      reasonCodes: ["DUPLICATE_INVOICE_NUMBER"],
      vendorName: "Brightline Office Solutions Pvt. Ltd.",
      poNumber: "PO-4108",
      invoiceNumber: "BL-8841",
      totalCents: 12_400_000,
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
      subject: "Invoice CF-2274 — PO-3011",
      receivedAt: "2026-11-24T08:20:00.000Z",
    },
    invoice: {
      vendorName: "Cascade Facility Services Pvt. Ltd.",
      vendorAddress: ["Unit 7, Andheri East", "Mumbai, Maharashtra 400069"],
      vendorEmail: "billing@cascadefacilities.example",
      invoiceNumber: "CF-2274",
      invoiceDate: "2026-11-24",
      dueDate: "2026-12-24",
      poNumber: "PO-3011",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Window cleaning — Q4 (high-access included)",
          quantity: "1",
          unitPriceCents: 63_000_000,
          amountCents: 63_000_000,
        },
      ],
      subtotalCents: 63_000_000,
      taxCents: 0,
      taxLabel: "GST 18% included",
      shippingCents: 0,
      totalCents: 63_000_000,
      notes: [
        "Vendor GSTIN: 27AAACC3456D1Z4.",
        BUYER_GSTIN,
        "GST 18% included.",
        "Payment terms: Net 30.",
      ],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["PO_OVER_REMAINING"],
      vendorName: "Cascade Facility Services Pvt. Ltd.",
      poNumber: "PO-3011",
      invoiceNumber: "CF-2274",
      totalCents: 63_000_000,
      extractionMethod: "text",
      split: {
        priorBilledCents: 60_000_000,
        remainingBeforeCents: 60_000_000,
        toleranceCents: 2_400_000,
        overageCents: 3_000_000,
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
      vendorName: "Meridian Industrial Supply Pvt. Ltd.",
      vendorAddress: [
        "No. 18, Ambattur Industrial Estate",
        "Chennai, Tamil Nadu 600058",
      ],
      vendorEmail: "finance@meridianindustrial.example",
      invoiceNumber: "MI-9912",
      invoiceDate: "2026-11-21",
      dueDate: "2026-12-21",
      poNumber: null,
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Precision Fitting",
          quantity: "500",
          unitPriceCents: 168_200,
          amountCents: 84_100_000,
        },
      ],
      subtotalCents: 84_100_000,
      taxCents: 0,
      taxLabel: "GST 18% included",
      shippingCents: 0,
      totalCents: 84_100_000,
      notes: [
        "Vendor GSTIN: 33AAACM7890E1Z1.",
        BUYER_GSTIN,
        "GST 18% included.",
        "Payment terms: Net 30.",
      ],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["PO_AMBIGUOUS"],
      vendorName: "Meridian Industrial Supply Pvt. Ltd.",
      poNumber: null,
      invoiceNumber: "MI-9912",
      totalCents: 84_100_000,
      extractionMethod: "text",
      candidatePoNumbers: ["PO-5018", "PO-5021"],
    },
  }),

  defineSample({
    id: "price-variance",
    title: "Cascade price variance",
    scenario: "Line price variance",
    description:
      "PO-matched line priced 8.3% below the PO line, beyond the 5% tolerance.",
    fileName: "06-cascade-price-variance.pdf",
    layout: "modern",
    renderMode: "digital",
    demoOrder: 6,
    sourceEmail: {
      from: "Cascade Facility Services <billing@cascadefacilities.example>",
      subject: "Invoice CF-2281 — PO-3011",
      receivedAt: "2026-11-26T09:10:00.000Z",
    },
    invoice: {
      vendorName: "Cascade Facility Services Pvt. Ltd.",
      vendorAddress: ["Unit 7, Andheri East", "Mumbai, Maharashtra 400069"],
      vendorEmail: "billing@cascadefacilities.example",
      invoiceNumber: "CF-2281",
      invoiceDate: "2026-11-26",
      dueDate: "2026-12-26",
      poNumber: "PO-3011",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Window cleaning — Q4 (high-access included)",
          quantity: "1",
          unitPriceCents: 55_000_000,
          amountCents: 55_000_000,
        },
      ],
      subtotalCents: 55_000_000,
      taxCents: 0,
      taxLabel: "GST 18% included",
      shippingCents: 0,
      totalCents: 55_000_000,
      notes: [
        "Vendor GSTIN: 27AAACC3456D1Z4.",
        BUYER_GSTIN,
        "GST 18% included.",
        "Payment terms: Net 30.",
      ],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["LINE_PRICE_VARIANCE"],
      vendorName: "Cascade Facility Services Pvt. Ltd.",
      poNumber: "PO-3011",
      invoiceNumber: "CF-2281",
      totalCents: 55_000_000,
      extractionMethod: "text",
    },
  }),

  defineSample({
    id: "quantity-mismatch",
    title: "Meghdoot quantity mismatch",
    scenario: "Quantity excess",
    description:
      "Matched PO line billed with 11,000 units against a 10,000-unit order.",
    fileName: "07-meghdoot-quantity-mismatch.pdf",
    layout: "classic",
    renderMode: "digital",
    demoOrder: 7,
    sourceEmail: {
      from: "Meghdoot Print & Mail <accounts@meghdootprint.example>",
      subject: "Invoice MPM-2026-0518 — PO-2087",
      receivedAt: "2026-11-27T10:00:00.000Z",
    },
    invoice: {
      vendorName: "Meghdoot Print & Mail Pvt. Ltd.",
      vendorAddress: [
        "Survey 42, Hadapsar Industrial Estate",
        "Pune, Maharashtra 411013",
      ],
      vendorEmail: "accounts@meghdootprint.example",
      invoiceNumber: "MPM-2026-0518",
      invoiceDate: "2026-11-27",
      dueDate: "2026-12-27",
      poNumber: "PO-2087",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Letterhead Sheet",
          quantity: "11000",
          unitPriceCents: 2_000,
          amountCents: 22_000_000,
        },
        {
          description: "Envelope #10",
          quantity: "5000",
          unitPriceCents: 2_000,
          amountCents: 10_000_000,
        },
      ],
      subtotalCents: 32_000_000,
      taxCents: 0,
      taxLabel: "GST 18% included",
      shippingCents: 0,
      totalCents: 32_000_000,
      notes: [
        "Vendor GSTIN: 27AAACM5678B1Z2.",
        BUYER_GSTIN,
        "GST 18% included.",
        "Payment terms: Net 30.",
      ],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["LINE_QTY_EXCEEDED"],
      vendorName: "Meghdoot Print & Mail Pvt. Ltd.",
      poNumber: "PO-2087",
      invoiceNumber: "MPM-2026-0518",
      totalCents: 32_000_000,
      extractionMethod: "text",
    },
  }),

  defineSample({
    id: "gst-mismatch",
    title: "Meghdoot GST mismatch",
    scenario: "GST arithmetic discrepancy",
    description:
      "GST is added correctly but the printed total does not reconcile.",
    fileName: "08-meghdoot-gst-mismatch.pdf",
    layout: "modern",
    renderMode: "digital",
    demoOrder: 8,
    sourceEmail: {
      from: "Meghdoot Print & Mail <accounts@meghdootprint.example>",
      subject: "Invoice MPM-2026-0602 — PO-2087",
      receivedAt: "2026-11-28T11:00:00.000Z",
    },
    invoice: {
      vendorName: "Meghdoot Print & Mail Pvt. Ltd.",
      vendorAddress: [
        "Survey 42, Hadapsar Industrial Estate",
        "Pune, Maharashtra 411013",
      ],
      vendorEmail: "accounts@meghdootprint.example",
      invoiceNumber: "MPM-2026-0602",
      invoiceDate: "2026-11-28",
      dueDate: "2026-12-28",
      poNumber: "PO-2087",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Letterhead Sheet",
          quantity: "10000",
          unitPriceCents: 2_000,
          amountCents: 20_000_000,
        },
      ],
      subtotalCents: 20_000_000,
      taxCents: 3_600_000,
      taxLabel: "IGST 18%",
      shippingCents: 0,
      totalCents: 24_000_000,
      notes: [
        "Vendor GSTIN: 27AAACM5678B1Z2.",
        BUYER_GSTIN,
        "Payment terms: Net 30.",
        "GST shown separately.",
      ],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["ARITHMETIC_MISMATCH"],
      vendorName: "Meghdoot Print & Mail Pvt. Ltd.",
      poNumber: "PO-2087",
      invoiceNumber: "MPM-2026-0602",
      totalCents: 24_000_000,
      extractionMethod: "text",
    },
  }),

  defineSample({
    id: "missing-po",
    title: "Sundara unknown PO invoice",
    scenario: "Missing PO",
    description:
      "Explicit PO reference that does not exist in the purchase-order ledger.",
    fileName: "09-sundara-missing-po.pdf",
    layout: "classic",
    renderMode: "digital",
    demoOrder: 9,
    sourceEmail: {
      from: "Sundara Industrial Supplies <billing@sundaraindustrial.example>",
      subject: "Invoice SIS-2026-0603 — PO-9999",
      receivedAt: "2026-11-29T12:00:00.000Z",
    },
    invoice: {
      vendorName: "Sundara Industrial Supplies Pvt. Ltd.",
      vendorAddress: [
        "Plot 14, Peenya Industrial Area, Phase II",
        "Bengaluru, Karnataka 560058",
      ],
      vendorEmail: "billing@sundaraindustrial.example",
      invoiceNumber: "SIS-2026-0603",
      invoiceDate: "2026-11-29",
      dueDate: "2026-12-29",
      poNumber: "PO-9999",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Industrial Storage Rack",
          quantity: "10",
          unitPriceCents: 1_000_000,
          amountCents: 10_000_000,
        },
      ],
      subtotalCents: 10_000_000,
      taxCents: 1_800_000,
      taxLabel: "CGST 9% + SGST 9%",
      shippingCents: 0,
      totalCents: 11_800_000,
      notes: [
        "Vendor GSTIN: 29AAACS1234A1Z5.",
        BUYER_GSTIN,
        "Payment terms: Net 30.",
        "PO reference supplied by the requester.",
      ],
    },
    expected: {
      decision: "needs_review",
      reasonCodes: ["PO_NOT_FOUND"],
      vendorName: "Sundara Industrial Supplies Pvt. Ltd.",
      poNumber: "PO-9999",
      invoiceNumber: "SIS-2026-0603",
      totalCents: 11_800_000,
      extractionMethod: "text",
    },
  }),

  defineSample({
    id: "closed-po",
    title: "Sahyadri closed PO invoice",
    scenario: "Closed PO rejection",
    description:
      "Invoice references a closed purchase order; the run is rejected.",
    fileName: "10-sahyadri-closed-po.pdf",
    layout: "compact",
    renderMode: "digital",
    demoOrder: 10,
    sourceEmail: {
      from: "Sahyadri Components <accounts@sahyadricomponents.example>",
      subject: "Invoice SC-7716 — PO-6004",
      receivedAt: "2026-11-30T13:00:00.000Z",
    },
    invoice: {
      vendorName: "Sahyadri Components Pvt. Ltd.",
      vendorAddress: ["Unit 5, Bhosari MIDC", "Pune, Maharashtra 411026"],
      vendorEmail: "accounts@sahyadricomponents.example",
      invoiceNumber: "SC-7716",
      invoiceDate: "2026-11-30",
      dueDate: "2026-12-30",
      poNumber: "PO-6004",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Sahyadri components — October",
          quantity: "1",
          unitPriceCents: 14_800_000,
          amountCents: 14_800_000,
        },
      ],
      subtotalCents: 14_800_000,
      taxCents: 0,
      taxLabel: "GST 18% included",
      shippingCents: 0,
      totalCents: 14_800_000,
      notes: [
        "Vendor GSTIN: 27AAACS2345F1Z7.",
        BUYER_GSTIN,
        "GST 18% included.",
        "Payment terms: Net 30.",
      ],
    },
    expected: {
      decision: "rejected",
      reasonCodes: ["PO_CANCELED"],
      vendorName: "Sahyadri Components Pvt. Ltd.",
      poNumber: "PO-6004",
      invoiceNumber: "SC-7716",
      totalCents: 14_800_000,
      extractionMethod: "text",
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
