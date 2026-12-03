import { createHash } from "node:crypto";

import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
  type RGB,
} from "pdf-lib";
import sharp from "sharp";

import type {
  InvoiceFixture,
  SampleDefinition,
  SampleLayout,
} from "../../lib/samples";

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const FIXED_DATE = new Date("2026-11-01T00:00:00.000Z");

const inr = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const colors = {
  ink: rgb(0.063, 0.094, 0.157),
  muted: rgb(0.4, 0.44, 0.5),
  border: rgb(0.894, 0.906, 0.925),
  surface: rgb(0.965, 0.969, 0.976),
  accent: rgb(0.082, 0.369, 0.937),
  accentSoft: rgb(0.937, 0.957, 1),
  white: rgb(1, 1, 1),
  teal: rgb(0.055, 0.576, 0.518),
  tealSoft: rgb(0.925, 0.98, 0.973),
  warning: rgb(0.71, 0.278, 0.031),
};

export function formatMoney(cents: number): string {
  return `INR ${inr.format(cents / 100)}`;
}

function setFixedMetadata(
  document: PDFDocument,
  title: string,
  author: string,
  subject: string,
) {
  document.setTitle(title);
  document.setAuthor(author);
  document.setSubject(subject);
  document.setProducer("Invoice Arbiter sample generator");
  document.setCreator("Invoice Arbiter");
  document.setCreationDate(FIXED_DATE);
  document.setModificationDate(FIXED_DATE);
}

function drawRight(
  page: PDFPage,
  text: string,
  rightX: number,
  y: number,
  font: PDFFont,
  size: number,
  color = colors.ink,
) {
  page.drawText(text, {
    x: rightX - font.widthOfTextAtSize(text, size),
    y,
    font,
    size,
    color,
  });
}

function drawTable(
  page: PDFPage,
  invoice: InvoiceFixture,
  fonts: {
    regular: PDFFont;
    bold: PDFFont;
  },
  options: {
    topY: number;
    descriptionX: number;
    quantityRight: number;
    unitRight: number;
    amountRight: number;
    headerColor: RGB;
    headerTextColor: RGB;
    rowHeight?: number;
  },
) {
  const {
    topY,
    descriptionX,
    quantityRight,
    unitRight,
    amountRight,
    headerColor,
    headerTextColor,
    rowHeight = 24,
  } = options;

  page.drawRectangle({
    x: descriptionX - 8,
    y: topY - 6,
    width: amountRight - descriptionX + 16,
    height: rowHeight,
    color: headerColor,
  });

  page.drawText("DESCRIPTION", {
    x: descriptionX,
    y: topY,
    font: fonts.bold,
    size: 8,
    color: headerTextColor,
  });
  drawRight(page, "QTY", quantityRight, topY, fonts.bold, 8, headerTextColor);
  drawRight(page, "UNIT", unitRight, topY, fonts.bold, 8, headerTextColor);
  drawRight(
    page,
    "AMOUNT",
    amountRight,
    topY,
    fonts.bold,
    8,
    headerTextColor,
  );

  invoice.lineItems.forEach((line, index) => {
    const y = topY - rowHeight * (index + 1);
    page.drawText(line.description, {
      x: descriptionX,
      y,
      font: fonts.regular,
      size: 9,
      color: colors.ink,
    });
    drawRight(
      page,
      line.quantity,
      quantityRight,
      y,
      fonts.regular,
      9,
      colors.muted,
    );
    drawRight(
      page,
      formatMoney(line.unitPriceCents),
      unitRight,
      y,
      fonts.regular,
      9,
      colors.muted,
    );
    drawRight(
      page,
      formatMoney(line.amountCents),
      amountRight,
      y,
      fonts.bold,
      9,
      colors.ink,
    );
    page.drawLine({
      start: { x: descriptionX - 8, y: y - 7 },
      end: { x: amountRight, y: y - 7 },
      thickness: 0.5,
      color: colors.border,
    });
  });

  return topY - rowHeight * (invoice.lineItems.length + 1);
}

function drawTotals(
  page: PDFPage,
  invoice: InvoiceFixture,
  fonts: {
    regular: PDFFont;
    bold: PDFFont;
  },
  options: {
    y: number;
    labelX: number;
    valueRight: number;
    box?: {
      color: RGB;
      border: RGB;
    };
  },
) {
  const { y, labelX, valueRight, box } = options;
  const rows = [
    { label: "Subtotal", value: formatMoney(invoice.subtotalCents) },
    { label: invoice.taxLabel, value: formatMoney(invoice.taxCents) },
    ...(invoice.shippingCents > 0
      ? [{ label: "Shipping", value: formatMoney(invoice.shippingCents) }]
      : []),
    { label: "Total", value: formatMoney(invoice.totalCents), total: true },
  ];

  if (box) {
    page.drawRectangle({
      x: labelX - 16,
      y: y - rows.length * 22 - 8,
      width: valueRight - labelX + 16,
      height: rows.length * 22 + 18,
      color: box.color,
      borderColor: box.border,
      borderWidth: 0.5,
    });
  }

  rows.forEach((row, index) => {
    const rowY = y - index * 22;
    const font = row.total ? fonts.bold : fonts.regular;
    const size = row.total ? 11 : 9;
    page.drawText(row.label, {
      x: labelX,
      y: rowY,
      font,
      size,
      color: row.total ? colors.ink : colors.muted,
    });
    drawRight(
      page,
      row.value,
      valueRight,
      rowY,
      font,
      size,
      row.total ? colors.ink : colors.muted,
    );
  });

  return y - rows.length * 22;
}

function drawNotes(
  page: PDFPage,
  invoice: InvoiceFixture,
  font: PDFFont,
  y: number,
) {
  invoice.notes.forEach((note, index) => {
    page.drawText(note, {
      x: 48,
      y: y - index * 14,
      font,
      size: 8,
      color: colors.muted,
    });
  });
}

async function createClassicInvoice(invoice: InvoiceFixture) {
  const document = await PDFDocument.create();
  const page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const regular = await document.embedFont(StandardFonts.TimesRoman);
  const bold = await document.embedFont(StandardFonts.TimesRomanBold);
  const fonts = { regular, bold };

  page.drawText(invoice.vendorName, {
    x: 48,
    y: 744,
    font: bold,
    size: 22,
    color: colors.ink,
  });
  invoice.vendorAddress.forEach((line, index) => {
    page.drawText(line, {
      x: 48,
      y: 722 - index * 12,
      font: regular,
      size: 9,
      color: colors.muted,
    });
  });
  page.drawText(invoice.vendorEmail, {
    x: 48,
    y: 698,
    font: regular,
    size: 9,
    color: colors.muted,
  });

  drawRight(page, "INVOICE", 564, 744, bold, 24, colors.ink);
  drawRight(
    page,
    invoice.invoiceNumber ? `No. ${invoice.invoiceNumber}` : "Invoice number: not provided",
    564,
    722,
    regular,
    9,
    colors.muted,
  );
  drawRight(page, `Date: ${invoice.invoiceDate}`, 564, 708, regular, 9, colors.muted);
  drawRight(page, `Due: ${invoice.dueDate}`, 564, 694, regular, 9, colors.muted);
  if (invoice.poNumber) {
    drawRight(page, `PO: ${invoice.poNumber}`, 564, 680, regular, 9, colors.muted);
  }

  page.drawLine({
    start: { x: 48, y: 660 },
    end: { x: 564, y: 660 },
    thickness: 1.5,
    color: colors.accent,
  });

  page.drawText("BILL TO", {
    x: 48,
    y: 636,
    font: bold,
    size: 8,
    color: colors.muted,
  });
  invoice.billTo.forEach((line, index) => {
    page.drawText(line, {
      x: 48,
      y: 620 - index * 13,
      font: index === 0 ? bold : regular,
      size: 9,
      color: colors.ink,
    });
  });

  page.drawText("INVOICE DETAILS", {
    x: 360,
    y: 636,
    font: bold,
    size: 8,
    color: colors.muted,
  });
  const detailLines = [
    invoice.invoiceNumber ? `Invoice: ${invoice.invoiceNumber}` : "Invoice: missing",
    `Currency: ${invoice.currency}`,
    invoice.poNumber ? `PO reference: ${invoice.poNumber}` : "PO reference: none",
  ];
  detailLines.forEach((line, index) => {
    page.drawText(line, {
      x: 360,
      y: 620 - index * 13,
      font: regular,
      size: 9,
      color: colors.ink,
    });
  });

  const tableEnd = drawTable(page, invoice, fonts, {
    topY: 566,
    descriptionX: 48,
    quantityRight: 362,
    unitRight: 444,
    amountRight: 564,
    headerColor: colors.surface,
    headerTextColor: colors.muted,
  });

  page.drawText("Thank you for your business.", {
    x: 48,
    y: 112,
    font: regular,
    size: 9,
    color: colors.muted,
  });

  drawTotals(page, invoice, fonts, {
    y: tableEnd - 22,
    labelX: 380,
    valueRight: 564,
  });

  drawNotes(page, invoice, regular, 170);

  return document;
}

async function createModernInvoice(invoice: InvoiceFixture) {
  const document = await PDFDocument.create();
  const page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const fonts = { regular, bold };

  page.drawRectangle({
    x: 0,
    y: 692,
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT - 692,
    color: colors.ink,
  });
  page.drawText(invoice.vendorName, {
    x: 48,
    y: 752,
    font: bold,
    size: 23,
    color: colors.white,
  });
  invoice.vendorAddress.forEach((line, index) => {
    page.drawText(line, {
      x: 48,
      y: 730 - index * 12,
      font: regular,
      size: 9,
      color: rgb(0.82, 0.84, 0.87),
    });
  });
  drawRight(page, "INVOICE", 564, 748, bold, 28, colors.white);
  drawRight(page, invoice.currency, 564, 726, regular, 9, rgb(0.82, 0.84, 0.87));

  const meta = [
    { label: "INVOICE NO.", value: invoice.invoiceNumber ?? "—" },
    { label: "INVOICE DATE", value: invoice.invoiceDate },
    { label: "DUE DATE", value: invoice.dueDate },
    { label: "PO REFERENCE", value: invoice.poNumber ?? "—" },
  ];

  meta.forEach((item, index) => {
    const x = 48 + index * 133;
    page.drawText(item.label, {
      x,
      y: 660,
      font: bold,
      size: 7,
      color: colors.muted,
    });
    page.drawText(item.value, {
      x,
      y: 646,
      font: regular,
      size: 9,
      color: colors.ink,
    });
  });

  page.drawText("BILL TO", {
    x: 48,
    y: 610,
    font: bold,
    size: 8,
    color: colors.muted,
  });
  invoice.billTo.forEach((line, index) => {
    page.drawText(line, {
      x: 48,
      y: 594 - index * 13,
      font: index === 0 ? bold : regular,
      size: 9,
      color: colors.ink,
    });
  });

  const tableEnd = drawTable(page, invoice, fonts, {
    topY: 540,
    descriptionX: 48,
    quantityRight: 362,
    unitRight: 444,
    amountRight: 564,
    headerColor: colors.accentSoft,
    headerTextColor: colors.accent,
  });

  drawTotals(page, invoice, fonts, {
    y: tableEnd - 24,
    labelX: 380,
    valueRight: 564,
    box: {
      color: colors.accentSoft,
      border: rgb(0.78, 0.84, 0.97),
    },
  });

  drawNotes(page, invoice, regular, 132);
  page.drawLine({
    start: { x: 48, y: 80 },
    end: { x: 564, y: 80 },
    thickness: 0.5,
    color: colors.border,
  });
  page.drawText("Aperture Manufacturing India · Accounts Payable", {
    x: 48,
    y: 62,
    font: regular,
    size: 8,
    color: colors.muted,
  });
  drawRight(page, invoice.vendorEmail, 564, 62, regular, 8, colors.muted);

  return document;
}

async function createCompactInvoice(invoice: InvoiceFixture) {
  const document = await PDFDocument.create();
  const page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const mono = await document.embedFont(StandardFonts.Courier);
  const fonts = { regular, bold };

  page.drawRectangle({
    x: 40,
    y: 704,
    width: 532,
    height: 48,
    color: colors.teal,
  });
  page.drawText(invoice.vendorName, {
    x: 56,
    y: 724,
    font: bold,
    size: 16,
    color: colors.white,
  });
  invoice.vendorAddress.forEach((line, index) => {
    page.drawText(line, {
      x: 56,
      y: 694 - index * 11,
      font: regular,
      size: 8,
      color: colors.muted,
    });
  });
  drawRight(page, "INVOICE", 556, 724, bold, 24, colors.white);

  page.drawText("BILL TO", {
    x: 40,
    y: 646,
    font: bold,
    size: 7,
    color: colors.muted,
  });
  invoice.billTo.forEach((line, index) => {
    page.drawText(line, {
      x: 40,
      y: 632 - index * 12,
      font: index === 0 ? bold : regular,
      size: 8,
      color: colors.ink,
    });
  });

  const meta = [
    { label: "Invoice", value: invoice.invoiceNumber ?? "missing" },
    { label: "Date", value: invoice.invoiceDate },
    { label: "Due", value: invoice.dueDate },
    { label: "PO", value: invoice.poNumber ?? "none" },
  ];
  meta.forEach((item, index) => {
    const y = 646 - index * 15;
    page.drawText(item.label, {
      x: 330,
      y,
      font: bold,
      size: 7,
      color: colors.muted,
    });
    page.drawText(item.value, {
      x: 400,
      y,
      font: index === 0 ? mono : regular,
      size: 8,
      color: colors.ink,
    });
  });

  page.drawLine({
    start: { x: 40, y: 574 },
    end: { x: 572, y: 574 },
    thickness: 1,
    color: colors.teal,
  });

  const tableEnd = drawTable(page, invoice, fonts, {
    topY: 548,
    descriptionX: 40,
    quantityRight: 360,
    unitRight: 446,
    amountRight: 572,
    headerColor: colors.tealSoft,
    headerTextColor: colors.teal,
  });

  drawTotals(page, invoice, fonts, {
    y: tableEnd - 20,
    labelX: 390,
    valueRight: 572,
    box: {
      color: colors.tealSoft,
      border: rgb(0.78, 0.92, 0.89),
    },
  });

  drawNotes(page, invoice, regular, 118);
  drawRight(
    page,
    invoice.invoiceNumber ? `Ref ${invoice.invoiceNumber}` : "Reference unavailable",
    572,
    60,
    mono,
    7,
    colors.muted,
  );

  return document;
}

async function createScannedInvoice(invoice: InvoiceFixture) {
  const width = 1275;
  const height = 1650;
  const lineRows = invoice.lineItems
    .map((line, index) => {
      const y = 660 + index * 78;
      return `
        <text x="120" y="${y}" font-size="25" fill="#101828">${escapeXml(line.description)}</text>
        <text x="760" y="${y}" font-size="25" fill="#475467" text-anchor="end">${escapeXml(line.quantity)}</text>
        <text x="920" y="${y}" font-size="25" fill="#475467" text-anchor="end">${formatMoney(line.unitPriceCents)}</text>
        <text x="1170" y="${y}" font-size="25" fill="#101828" text-anchor="end">${formatMoney(line.amountCents)}</text>
        <line x1="120" y1="${y + 22}" x2="1160" y2="${y + 22}" stroke="#E4E7EC" stroke-width="1.5"/>
      `;
    })
    .join("");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="${width}" height="${height}" fill="#F1EFEA"/>
      <g transform="rotate(-0.28 ${width / 2} ${height / 2})">
        <rect x="73" y="61" width="1130" height="1528" fill="#DAD6CE" opacity="0.55"/>
        <rect x="58" y="48" width="1130" height="1528" fill="#FFFFFF"/>
        <rect x="58" y="48" width="1130" height="168" fill="#0B1220"/>
        <text x="108" y="132" font-family="Helvetica, Arial, sans-serif" font-size="42" font-weight="700" fill="#FFFFFF">${escapeXml(invoice.vendorName)}</text>
        <text x="108" y="176" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="#D0D5DD">${escapeXml(invoice.vendorAddress.join(" · "))}</text>
        <text x="1140" y="140" font-family="Helvetica, Arial, sans-serif" font-size="50" font-weight="700" fill="#FFFFFF" text-anchor="end">INVOICE</text>
        <text x="1140" y="176" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="#D0D5DD" text-anchor="end">${escapeXml(invoice.currency)}</text>

        <text x="108" y="300" font-family="Helvetica, Arial, sans-serif" font-size="17" fill="#667085" letter-spacing="2">BILL TO</text>
        ${invoice.billTo
          .map(
            (line, index) =>
              `<text x="108" y="${336 + index * 31}" font-family="Helvetica, Arial, sans-serif" font-size="24" fill="#101828" font-weight="${index === 0 ? 700 : 400}">${escapeXml(line)}</text>`,
          )
          .join("")}

        <text x="720" y="300" font-family="Helvetica, Arial, sans-serif" font-size="17" fill="#667085" letter-spacing="2">INVOICE DETAILS</text>
        <text x="720" y="340" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#667085">Invoice number</text>
        <text x="1160" y="340" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#101828" text-anchor="end">${invoice.invoiceNumber ? escapeXml(invoice.invoiceNumber) : "Not provided"}</text>
        <text x="720" y="382" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#667085">Invoice date</text>
        <text x="1160" y="382" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#101828" text-anchor="end">${escapeXml(invoice.invoiceDate)}</text>
        <text x="720" y="424" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#667085">Due date</text>
        <text x="1160" y="424" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#101828" text-anchor="end">${escapeXml(invoice.dueDate)}</text>
        <text x="720" y="466" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#667085">PO reference</text>
        <text x="1160" y="466" font-family="Helvetica, Arial, sans-serif" font-size="22" fill="#101828" text-anchor="end">${invoice.poNumber ? escapeXml(invoice.poNumber) : "Not provided"}</text>

        <rect x="108" y="560" width="1052" height="56" fill="#EFF4FF"/>
        <text x="120" y="596" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#155EEF">DESCRIPTION</text>
        <text x="760" y="596" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#155EEF" text-anchor="end">QTY</text>
        <text x="920" y="596" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#155EEF" text-anchor="end">UNIT</text>
        <text x="1170" y="596" font-family="Helvetica, Arial, sans-serif" font-size="18" font-weight="700" fill="#155EEF" text-anchor="end">AMOUNT</text>
        ${lineRows}

        <text x="860" y="930" font-family="Helvetica, Arial, sans-serif" font-size="23" fill="#667085">Subtotal</text>
        <text x="1160" y="930" font-family="Helvetica, Arial, sans-serif" font-size="23" fill="#101828" text-anchor="end">${formatMoney(invoice.subtotalCents)}</text>
        <text x="860" y="974" font-family="Helvetica, Arial, sans-serif" font-size="23" fill="#667085">${escapeXml(invoice.taxLabel)}</text>
        <text x="1160" y="974" font-family="Helvetica, Arial, sans-serif" font-size="23" fill="#101828" text-anchor="end">${formatMoney(invoice.taxCents)}</text>
        <line x1="860" y1="1004" x2="1160" y2="1004" stroke="#D0D5DD" stroke-width="2"/>
        <text x="860" y="1050" font-family="Helvetica, Arial, sans-serif" font-size="30" font-weight="700" fill="#101828">Total</text>
        <text x="1160" y="1050" font-family="Helvetica, Arial, sans-serif" font-size="30" font-weight="700" fill="#101828" text-anchor="end">${formatMoney(invoice.totalCents)}</text>

        ${invoice.notes
          .map(
            (note, index) =>
              `<text x="108" y="${1200 + index * 33}" font-family="Helvetica, Arial, sans-serif" font-size="21" fill="#667085">${escapeXml(note)}</text>`,
          )
          .join("")}

        <text x="108" y="1430" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#98A2B3">Scanned copy · submitted by accounts payable</text>
        <text x="1140" y="1430" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#98A2B3" text-anchor="end">${escapeXml(invoice.vendorEmail)}</text>
      </g>
    </svg>
  `;

  const png = await sharp(Buffer.from(svg))
    .png({ compressionLevel: 9 })
    .toBuffer();

  const document = await PDFDocument.create();
  const page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const image = await document.embedPng(png);
  page.drawImage(image, {
    x: 0,
    y: 0,
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
  });
  setFixedMetadata(
    document,
    invoice.invoiceNumber
      ? `Scanned invoice ${invoice.invoiceNumber}`
      : "Scanned invoice",
    invoice.vendorName,
    invoice.poNumber ? `Purchase order ${invoice.poNumber}` : "No PO reference",
  );

  return document;
}

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

async function createDigitalInvoice(
  invoice: InvoiceFixture,
  layout: SampleLayout,
) {
  let document: PDFDocument;

  switch (layout) {
    case "classic":
      document = await createClassicInvoice(invoice);
      break;
    case "modern":
      document = await createModernInvoice(invoice);
      break;
    case "compact":
      document = await createCompactInvoice(invoice);
      break;
  }

  setFixedMetadata(
    document,
    invoice.invoiceNumber ? `Invoice ${invoice.invoiceNumber}` : "Invoice",
    invoice.vendorName,
    invoice.poNumber ? `Purchase order ${invoice.poNumber}` : "No PO reference",
  );

  return document.save();
}

export type SamplePdfInput = Pick<
  SampleDefinition,
  "invoice" | "layout" | "renderMode"
>;

export async function generateSamplePdf(
  sample: SamplePdfInput,
): Promise<Uint8Array> {
  if (sample.renderMode === "scan") {
    const document = await createScannedInvoice(sample.invoice);
    return document.save();
  }

  return createDigitalInvoice(sample.invoice, sample.layout);
}

export async function generateHistoricalInvoicePdf(input: {
  invoiceNumber: string;
  vendorName: string;
  poNumber: string | null;
  invoiceDate: string | null;
  totalCents: number;
  variant: string;
}): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);

  page.drawText(input.vendorName, {
    x: 56,
    y: 722,
    font: bold,
    size: 20,
    color: colors.ink,
  });
  drawRight(page, "HISTORICAL INVOICE", 556, 724, bold, 12, colors.muted);
  page.drawLine({
    start: { x: 56, y: 700 },
    end: { x: 556, y: 700 },
    thickness: 1,
    color: colors.border,
  });

  const rows = [
    ["Invoice number", input.invoiceNumber],
    ["Invoice date", input.invoiceDate ?? "Missing"],
    ["PO reference", input.poNumber ?? "None"],
    ["Total", formatMoney(input.totalCents)],
  ];

  rows.forEach(([label, value], index) => {
    const y = 640 - index * 28;
    page.drawText(label, {
      x: 56,
      y,
      font: regular,
      size: 11,
      color: colors.muted,
    });
    page.drawText(value, {
      x: 220,
      y,
      font: index === rows.length - 1 ? bold : regular,
      size: 11,
      color: colors.ink,
    });
  });

  page.drawText("Seeded demo history · Invoice Arbiter", {
    x: 56,
    y: 80,
    font: regular,
    size: 8,
    color: colors.muted,
  });
  page.drawText(`Fixture: ${input.variant}`, {
    x: 56,
    y: 66,
    font: regular,
    size: 7,
    color: colors.muted,
  });

  setFixedMetadata(
    document,
    `Historical invoice ${input.invoiceNumber}`,
    input.vendorName,
    "Seeded historical run",
  );

  return document.save();
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
