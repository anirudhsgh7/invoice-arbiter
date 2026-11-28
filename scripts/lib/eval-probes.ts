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
  "Aperture Manufacturing",
  "500 Harbor Boulevard, Suite 900",
  "Seattle, WA 98104",
];

const NOTES = [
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
      vendorName: "Northwind Supply Co.",
      vendorAddress: ["1420 Foundry Lane", "Columbus, OH 43215"],
      vendorEmail: "billing@northwindsupply.example",
      invoiceNumber: "EV-1001",
      invoiceDate: "2026-11-05",
      dueDate: "2026-12-05",
      poNumber: "PO-1042",
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Industrial Shelving Unit",
          quantity: "2",
          unitPriceCents: 125000,
          amountCents: 250000,
        },
      ],
      subtotalCents: 250000,
      taxCents: 0,
      taxLabel: "Tax included",
      shippingCents: 0,
      totalCents: 250000,
      notes: NOTES,
    },
  }),
  probe({
    id: "probe-modern-shipping",
    title: "Modern invoice with separated tax and shipping",
    layout: "modern",
    renderMode: "digital",
    invoice: {
      vendorName: "Cascade Facility Services",
      vendorAddress: ["27 Civic Plaza", "Austin, TX 78701"],
      vendorEmail: "billing@cascadefacilities.example",
      invoiceNumber: "EV-1002",
      invoiceDate: "2026-11-06",
      dueDate: "2026-12-06",
      poNumber: "PO-3011",
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Facilities service call",
          quantity: "1",
          unitPriceCents: 150000,
          amountCents: 150000,
        },
        {
          description: "Window cleaning",
          quantity: "1",
          unitPriceCents: 200000,
          amountCents: 200000,
        },
      ],
      subtotalCents: 350000,
      taxCents: 28000,
      taxLabel: "Sales tax (8%)",
      shippingCents: 15000,
      totalCents: 393000,
      notes: NOTES,
    },
  }),
  probe({
    id: "probe-compact-multiline",
    title: "Compact invoice with three lines",
    layout: "compact",
    renderMode: "digital",
    invoice: {
      vendorName: "Summit Components",
      vendorAddress: ["410 Ridge Road", "Boise, ID 83702"],
      vendorEmail: "billing@summitcomponents.example",
      invoiceNumber: "EV-1003",
      invoiceDate: "2026-11-07",
      dueDate: "2026-12-07",
      poNumber: "PO-6001",
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Aluminum bracket",
          quantity: "120",
          unitPriceCents: 1000,
          amountCents: 120000,
        },
        {
          description: "Mounting hardware",
          quantity: "80",
          unitPriceCents: 1000,
          amountCents: 80000,
        },
        {
          description: "Protective coating",
          quantity: "50",
          unitPriceCents: 1000,
          amountCents: 50000,
        },
      ],
      subtotalCents: 250000,
      taxCents: 0,
      taxLabel: "Tax included",
      shippingCents: 0,
      totalCents: 250000,
      notes: NOTES,
    },
  }),
  probe({
    id: "probe-scan-full",
    title: "Image-only scan with all fields",
    layout: "modern",
    renderMode: "scan",
    invoice: {
      vendorName: "Bluepeak IT Services",
      vendorAddress: ["75 Signal Way", "Salt Lake City, UT 84101"],
      vendorEmail: "billing@bluepeak.example",
      invoiceNumber: "EV-1004",
      invoiceDate: "2026-11-08",
      dueDate: "2026-12-08",
      poNumber: "PO-6003",
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Managed IT support",
          quantity: "1",
          unitPriceCents: 480000,
          amountCents: 480000,
        },
      ],
      subtotalCents: 480000,
      taxCents: 38400,
      taxLabel: "Sales tax (8%)",
      shippingCents: 0,
      totalCents: 518400,
      notes: NOTES,
    },
  }),
  probe({
    id: "probe-no-po",
    title: "Classic invoice without a PO reference",
    layout: "classic",
    renderMode: "digital",
    invoice: {
      vendorName: "Meridian Industrial Supply",
      vendorAddress: ["910 Industrial Way", "Cleveland, OH 44113"],
      vendorEmail: "finance@meridianindustrial.example",
      invoiceNumber: "EV-1005",
      invoiceDate: "2026-11-09",
      dueDate: "2026-12-09",
      poNumber: null,
      currency: "USD",
      billTo: BILL_TO,
      lineItems: [
        {
          description: "Precision fitting",
          quantity: "200",
          unitPriceCents: 1100,
          amountCents: 220000,
        },
        {
          description: "Seal kit",
          quantity: "100",
          unitPriceCents: 1800,
          amountCents: 180000,
        },
      ],
      subtotalCents: 400000,
      taxCents: 0,
      taxLabel: "Tax included",
      shippingCents: 0,
      totalCents: 400000,
      notes: NOTES,
    },
  }),
];
