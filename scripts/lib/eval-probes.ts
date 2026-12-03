import type {
  InvoiceFixture,
  SampleLayout,
} from "../../lib/samples/types";

export type EvalProbe = {
  id: string;
  title: string;
  invoice: InvoiceFixture;
  layout: SampleLayout;
  renderMode: "digital" | "scan";
  expected: {
    vendorName: string;
    invoiceNumber: string;
    invoiceDate: string;
    dueDate: string;
    poNumber: string | null;
    subtotalCents: number;
    taxCents: number;
    shippingCents: number;
    totalCents: number;
    lineAmountsCents: number[];
  };
};

const BILL_TO = [
  "Aperture Manufacturing India Pvt. Ltd.",
  "Level 4, Prestige Tech Park, Outer Ring Road",
  "Bengaluru, Karnataka 560103",
];

const NOTES = [
  "Vendor GSTIN: 29AAACS1234A1Z5.",
  "Payment terms: Net 30.",
  "This invoice was generated for the Phase 14 extraction eval.",
];

function probe(input: {
  id: string;
  title: string;
  layout: SampleLayout;
  renderMode: "digital" | "scan";
  invoice: InvoiceFixture;
}): EvalProbe {
  const { invoice } = input;

  return {
    ...input,
    expected: {
      vendorName: invoice.vendorName,
      invoiceNumber: invoice.invoiceNumber ?? "",
      invoiceDate: invoice.invoiceDate,
      dueDate: invoice.dueDate,
      poNumber: invoice.poNumber,
      subtotalCents: invoice.subtotalCents,
      taxCents: invoice.taxCents,
      shippingCents: invoice.shippingCents,
      totalCents: invoice.totalCents,
      lineAmountsCents: invoice.lineItems.map(
        (line) => line.amountCents,
      ),
    },
  };
}

export const evalProbes: EvalProbe[] = [
  probe({
    id: "probe-classic-included",
    title: "Classic invoice with tax included",
    layout: "classic",
    renderMode: "digital",
    invoice: {
      vendorName: "Sundara Industrial Supplies Pvt. Ltd.",
      vendorAddress: [
        "Plot 14, Peenya Industrial Area, Phase II",
        "Bengaluru, Karnataka 560058",
      ],
      vendorEmail: "billing@sundaraindustrial.example",
      invoiceNumber: "EV-1001",
      invoiceDate: "2026-11-05",
      dueDate: "2026-12-05",
      poNumber: "PO-1042",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Industrial Shelving Unit",
          quantity: "2",
          unitPriceCents: 12_500_000,
          amountCents: 25_000_000,
        },
      ],
      subtotalCents: 25_000_000,
      taxCents: 0,
      taxLabel: "GST 18% included",
      shippingCents: 0,
      totalCents: 25_000_000,
      notes: NOTES,
    },
  }),
  probe({
    id: "probe-modern-shipping",
    title: "Modern invoice with separated tax and shipping",
    layout: "modern",
    renderMode: "digital",
    invoice: {
      vendorName: "Cascade Facility Services Pvt. Ltd.",
      vendorAddress: ["Unit 7, Andheri East", "Mumbai, Maharashtra 400069"],
      vendorEmail: "billing@cascadefacilities.example",
      invoiceNumber: "EV-1002",
      invoiceDate: "2026-11-06",
      dueDate: "2026-12-06",
      poNumber: "PO-3011",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Facilities service call",
          quantity: "1",
          unitPriceCents: 15_000_000,
          amountCents: 15_000_000,
        },
        {
          description: "Window cleaning",
          quantity: "1",
          unitPriceCents: 20_000_000,
          amountCents: 20_000_000,
        },
      ],
      subtotalCents: 35_000_000,
      taxCents: 6_300_000,
      taxLabel: "IGST 18%",
      shippingCents: 1_500_000,
      totalCents: 42_800_000,
      notes: NOTES,
    },
  }),
  probe({
    id: "probe-compact-multiline",
    title: "Compact invoice with three lines",
    layout: "compact",
    renderMode: "digital",
    invoice: {
      vendorName: "Sahyadri Components Pvt. Ltd.",
      vendorAddress: ["Unit 5, Bhosari MIDC", "Pune, Maharashtra 411026"],
      vendorEmail: "accounts@sahyadricomponents.example",
      invoiceNumber: "EV-1003",
      invoiceDate: "2026-11-07",
      dueDate: "2026-12-07",
      poNumber: "PO-6001",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Aluminum bracket",
          quantity: "120",
          unitPriceCents: 100_000,
          amountCents: 12_000_000,
        },
        {
          description: "Mounting hardware",
          quantity: "80",
          unitPriceCents: 100_000,
          amountCents: 8_000_000,
        },
        {
          description: "Protective coating",
          quantity: "50",
          unitPriceCents: 100_000,
          amountCents: 5_000_000,
        },
      ],
      subtotalCents: 25_000_000,
      taxCents: 0,
      taxLabel: "GST 18% included",
      shippingCents: 0,
      totalCents: 25_000_000,
      notes: NOTES,
    },
  }),
  probe({
    id: "probe-scan-full",
    title: "Image-only scan with all fields",
    layout: "modern",
    renderMode: "scan",
    invoice: {
      vendorName: "Bluepeak IT Services Pvt. Ltd.",
      vendorAddress: ["Level 3, Cyber Towers, Hitec City", "Hyderabad, Telangana 500081"],
      vendorEmail: "billing@bluepeak.example",
      invoiceNumber: "EV-1004",
      invoiceDate: "2026-11-08",
      dueDate: "2026-12-08",
      poNumber: "PO-6003",
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Managed IT support",
          quantity: "1",
          unitPriceCents: 48_000_000,
          amountCents: 48_000_000,
        },
      ],
      subtotalCents: 48_000_000,
      taxCents: 8_640_000,
      taxLabel: "IGST 18%",
      shippingCents: 0,
      totalCents: 56_640_000,
      notes: NOTES,
    },
  }),
  probe({
    id: "probe-no-po",
    title: "Classic invoice without a PO reference",
    layout: "classic",
    renderMode: "digital",
    invoice: {
      vendorName: "Meridian Industrial Supply Pvt. Ltd.",
      vendorAddress: [
        "No. 18, Ambattur Industrial Estate",
        "Chennai, Tamil Nadu 600058",
      ],
      vendorEmail: "finance@meridianindustrial.example",
      invoiceNumber: "EV-1005",
      invoiceDate: "2026-11-09",
      dueDate: "2026-12-09",
      poNumber: null,
      currency: "INR",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Precision fitting",
          quantity: "200",
          unitPriceCents: 110_000,
          amountCents: 22_000_000,
        },
        {
          description: "Seal kit",
          quantity: "100",
          unitPriceCents: 180_000,
          amountCents: 18_000_000,
        },
      ],
      subtotalCents: 40_000_000,
      taxCents: 0,
      taxLabel: "GST 18% included",
      shippingCents: 0,
      totalCents: 40_000_000,
      notes: NOTES,
    },
  }),
];
