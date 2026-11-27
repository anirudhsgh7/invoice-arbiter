import { and, asc, eq, ne } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import * as schema from "../db/schema";
import type { PreviousRun } from "./types";

export type DecisionDb = NodePgDatabase<typeof schema>;

export async function loadPreviousRuns(
  db: DecisionDb,
  excludeRunId?: string | null,
): Promise<PreviousRun[]> {
  const where = excludeRunId
    ? and(
        eq(schema.runs.status, "completed"),
        ne(schema.runs.id, excludeRunId),
      )
    : eq(schema.runs.status, "completed");
  const rows = await db
    .select({
      id: schema.runs.id,
      status: schema.runs.status,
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
    .where(where)
    .orderBy(asc(schema.runs.createdAt));

  return rows.map((row) => ({
    id: row.id,
    status: row.status,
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
