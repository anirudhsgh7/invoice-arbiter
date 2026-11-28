import "server-only";

import { and, asc, eq, sql } from "drizzle-orm";

import { getDb, type Database } from "@/lib/db";
import {
  poLineItems,
  purchaseOrders,
  runEvents,
  runs,
  vendors,
} from "@/lib/db/schema";

import type {
  ReportDuplicateOriginalSource,
  ReportEventSource,
  ReportPoLine,
  ReportPurchaseOrderSource,
  ReportRunSource,
  ReportSource,
  ReportVendor,
} from "./types";

type RunRow = {
  id: string;
  status: string;
  source: string;
  decision: string | null;
  confidence: string | null;
  duplicateOfRunId: string | null;
  vendorId: string | null;
  poId: string | null;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
  fileHash: string;
  extractionMethod: string | null;
  documentType: string | null;
  invoiceNumber: string | null;
  normalizedInvoiceNumber: string | null;
  invoiceDate: string | null;
  dueDate: string | null;
  vendorNameRaw: string | null;
  poNumberRaw: string | null;
  currency: string | null;
  subtotalCents: number | null;
  taxCents: number | null;
  shippingCents: number | null;
  totalCents: number | null;
  extractionJson: unknown;
  validationJson: unknown;
  matchJson: unknown;
  reasonsJson: unknown;
  nextAction: string | null;
  model: string | null;
  promptVersion: string | null;
  rulesVersion: number | null;
  rulesJson: unknown;
  durationMs: number | null;
  failureReason: string | null;
  createdAt: Date;
  completedAt: Date | null;
  rawText?: string | null;
};

const BASE_RUN_COLUMNS = {
  id: runs.id,
  status: runs.status,
  source: runs.source,
  decision: runs.decision,
  confidence: runs.confidence,
  duplicateOfRunId: runs.duplicateOfRunId,
  vendorId: runs.vendorId,
  poId: runs.poId,
  fileName: runs.fileName,
  fileMimeType: runs.fileMimeType,
  fileSizeBytes: runs.fileSizeBytes,
  fileHash: runs.fileHash,
  extractionMethod: runs.extractionMethod,
  documentType: runs.documentType,
  invoiceNumber: runs.invoiceNumber,
  normalizedInvoiceNumber: runs.normalizedInvoiceNumber,
  invoiceDate: runs.invoiceDate,
  dueDate: runs.dueDate,
  vendorNameRaw: runs.vendorNameRaw,
  poNumberRaw: runs.poNumberRaw,
  currency: runs.currency,
  subtotalCents: runs.subtotalCents,
  taxCents: runs.taxCents,
  shippingCents: runs.shippingCents,
  totalCents: runs.totalCents,
  extractionJson: runs.extractionJson,
  validationJson: runs.validationJson,
  matchJson: runs.matchJson,
  reasonsJson: runs.reasonsJson,
  nextAction: runs.nextAction,
  model: runs.model,
  promptVersion: runs.promptVersion,
  rulesVersion: runs.rulesVersion,
  rulesJson: runs.rulesJson,
  durationMs: runs.durationMs,
  failureReason: runs.failureReason,
  createdAt: runs.createdAt,
  completedAt: runs.completedAt,
} as const;

export type ReportLoadOptions = {
  includeRawText?: boolean;
};

function toRunSource(row: RunRow): ReportRunSource {
  return {
    id: row.id,
    status: row.status,
    source: row.source,
    decision: row.decision,
    confidence: row.confidence,
    duplicateOfRunId: row.duplicateOfRunId,
    vendorId: row.vendorId,
    poId: row.poId,
    fileName: row.fileName,
    fileMimeType: row.fileMimeType,
    fileSizeBytes: row.fileSizeBytes,
    fileHash: row.fileHash,
    extractionMethod: row.extractionMethod,
    documentType: row.documentType,
    invoiceNumber: row.invoiceNumber,
    normalizedInvoiceNumber: row.normalizedInvoiceNumber,
    invoiceDate: row.invoiceDate,
    dueDate: row.dueDate,
    vendorNameRaw: row.vendorNameRaw,
    poNumberRaw: row.poNumberRaw,
    currency: row.currency,
    subtotalCents: row.subtotalCents,
    taxCents: row.taxCents,
    shippingCents: row.shippingCents,
    totalCents: row.totalCents,
    extractionJson: row.extractionJson,
    validationJson: row.validationJson,
    matchJson: row.matchJson,
    reasonsJson: row.reasonsJson,
    nextAction: row.nextAction,
    model: row.model,
    promptVersion: row.promptVersion,
    rulesVersion: row.rulesVersion,
    rulesJson: row.rulesJson,
    durationMs: row.durationMs,
    failureReason: row.failureReason,
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
  };
}

async function loadEvents(
  db: Database,
  runId: string,
): Promise<ReportEventSource[]> {
  const rows = await db
    .select({
      seq: runEvents.seq,
      type: runEvents.type,
      stage: runEvents.stage,
      level: runEvents.level,
      message: runEvents.message,
      durationMs: runEvents.durationMs,
      dataJson: runEvents.dataJson,
      createdAt: runEvents.createdAt,
    })
    .from(runEvents)
    .where(eq(runEvents.runId, runId))
    .orderBy(asc(runEvents.seq));

  return rows.map((row) => ({
    seq: row.seq,
    type: row.type,
    stage: row.stage,
    level: row.level,
    message: row.message,
    durationMs: row.durationMs,
    at: row.createdAt.toISOString(),
    dataJson: row.dataJson,
  }));
}

async function loadVendor(
  db: Database,
  vendorId: string,
): Promise<ReportVendor | null> {
  const [row] = await db
    .select({
      id: vendors.id,
      name: vendors.name,
      normalizedName: vendors.normalizedName,
      aliases: vendors.aliases,
      status: vendors.status,
      taxId: vendors.taxId,
      country: vendors.country,
    })
    .from(vendors)
    .where(eq(vendors.id, vendorId))
    .limit(1);

  return row ?? null;
}

async function loadPurchaseOrder(
  db: Database,
  poId: string,
): Promise<ReportPurchaseOrderSource | null> {
  const [row] = await db
    .select({
      id: purchaseOrders.id,
      poNumber: purchaseOrders.poNumber,
      vendorId: purchaseOrders.vendorId,
      description: purchaseOrders.description,
      totalCents: purchaseOrders.totalCents,
      currency: purchaseOrders.currency,
      issuedAt: purchaseOrders.issuedAt,
      status: purchaseOrders.status,
    })
    .from(purchaseOrders)
    .where(eq(purchaseOrders.id, poId))
    .limit(1);

  return row ?? null;
}

async function loadPoLines(
  db: Database,
  poId: string,
): Promise<ReportPoLine[]> {
  const rows = await db
    .select({
      id: poLineItems.id,
      lineNumber: poLineItems.lineNumber,
      description: poLineItems.description,
      quantity: poLineItems.quantity,
      unitPriceCents: poLineItems.unitPriceCents,
      amountCents: poLineItems.amountCents,
    })
    .from(poLineItems)
    .where(eq(poLineItems.poId, poId))
    .orderBy(asc(poLineItems.lineNumber));

  return rows;
}

async function loadDuplicateOriginal(
  db: Database,
  runId: string,
): Promise<ReportDuplicateOriginalSource | null> {
  const [row] = await db
    .select({
      id: runs.id,
      invoiceNumber: runs.invoiceNumber,
      fileName: runs.fileName,
      decision: runs.decision,
      createdAt: runs.createdAt,
    })
    .from(runs)
    .where(eq(runs.id, runId))
    .limit(1);

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    invoiceNumber: row.invoiceNumber,
    fileName: row.fileName,
    decision: row.decision,
    createdAt: row.createdAt.toISOString(),
  };
}

async function loadCurrentBilled(
  db: Database,
  poId: string,
): Promise<number> {
  const [row] = await db
    .select({
      value: sql<string>`coalesce(sum(${runs.totalCents}), 0)`,
    })
    .from(runs)
    .where(
      and(
        eq(runs.poId, poId),
        eq(runs.decision, "auto_approved"),
      ),
    );

  const parsed = Number(row?.value ?? 0);

  return Number.isFinite(parsed) ? parsed : 0;
}

export async function loadRunReportSource(
  id: string,
  options: ReportLoadOptions = {},
): Promise<ReportSource | null> {
  const db = getDb();
  const runSelection = options.includeRawText
    ? { ...BASE_RUN_COLUMNS, rawText: runs.rawText }
    : BASE_RUN_COLUMNS;

  const [runRows, events] = await Promise.all([
    db
      .select(runSelection)
      .from(runs)
      .where(eq(runs.id, id))
      .limit(1),
    loadEvents(db, id),
  ]);
  const row = runRows[0];

  if (!row) {
    return null;
  }

  const run = toRunSource(row);

  const [
    vendor,
    purchaseOrder,
    poLines,
    duplicateOriginal,
    currentBilledCents,
  ] = await Promise.all([
    run.vendorId
      ? loadVendor(db, run.vendorId)
      : Promise.resolve(null),
    run.poId
      ? loadPurchaseOrder(db, run.poId)
      : Promise.resolve(null),
    run.poId ? loadPoLines(db, run.poId) : Promise.resolve([]),
    run.duplicateOfRunId
      ? loadDuplicateOriginal(db, run.duplicateOfRunId)
      : Promise.resolve(null),
    run.poId
      ? loadCurrentBilled(db, run.poId)
      : Promise.resolve(null),
  ]);

  const rawText =
    options.includeRawText &&
    "rawText" in row &&
    typeof row.rawText === "string"
      ? row.rawText
      : null;

  return {
    run,
    events,
    vendor,
    purchaseOrder,
    poLines,
    duplicateOriginal,
    currentBilledCents,
    rawText,
  };
}
