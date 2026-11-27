import { asc } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import * as schema from "../db/schema";
import type { PreviousRun } from "./types";

export type DecisionDb = NodePgDatabase<typeof schema>;

export async function loadPreviousRuns(
  db: DecisionDb,
): Promise<PreviousRun[]> {
  const rows = await db
    .select({
      id: schema.runs.id,
      vendorId: schema.runs.vendorId,
      normalizedInvoiceNumber: schema.runs.normalizedInvoiceNumber,
      fileHash: schema.runs.fileHash,
      decision: schema.runs.decision,
      duplicateOfRunId: schema.runs.duplicateOfRunId,
      invoiceNumber: schema.runs.invoiceNumber,
      fileName: schema.runs.fileName,
      createdAt: schema.runs.createdAt,
    })
    .from(schema.runs)
    .orderBy(asc(schema.runs.createdAt));

  return rows.map((row) => ({
    id: row.id,
    vendorId: row.vendorId,
    normalizedInvoiceNumber: row.normalizedInvoiceNumber,
    fileHash: row.fileHash,
    decision: row.decision,
    duplicateOfRunId: row.duplicateOfRunId,
    invoiceNumber: row.invoiceNumber,
    fileName: row.fileName,
    createdAt: row.createdAt.toISOString(),
  }));
}
