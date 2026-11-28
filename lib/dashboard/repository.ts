import "server-only";

import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  sql,
  type SQL,
} from "drizzle-orm";

import { getDb, type Database } from "@/lib/db";
import {
  purchaseOrders,
  runs,
  vendors,
} from "@/lib/db/schema";

import { parseConfidenceString } from "./format";
import {
  buildDashboardSummary,
  buildDecisionTrend,
  buildExceptionItems,
  buildPoUtilization,
} from "./metrics";
import type {
  DashboardData,
  DashboardExceptionRow,
  DashboardFilterState,
  DashboardMetricsRow,
  DashboardPoRow,
  DashboardRunRow,
  DashboardStatusFilter,
} from "./types";

const TABLE_LIMIT = 25;
const EXCEPTION_GROUP_LIMIT = 5;

function statusCondition(
  status: DashboardStatusFilter,
): SQL | undefined {
  switch (status) {
    case "exceptions":
      return inArray(runs.decision, [
        "needs_review",
        "rejected",
      ]);
    case "approved":
      return eq(runs.decision, "auto_approved");
    case "review":
      return eq(runs.decision, "needs_review");
    case "rejected":
      return eq(runs.decision, "rejected");
    case "processing":
      return inArray(runs.status, ["queued", "processing"]);
    case "failed":
      return eq(runs.status, "failed");
    default:
      return undefined;
  }
}

function searchCondition(query: string): SQL {
  const term = query.toLowerCase();

  return sql`(
    position(${term} in lower(coalesce(${runs.invoiceNumber}, ''))) > 0
    or position(${term} in lower(coalesce(${runs.normalizedInvoiceNumber}, ''))) > 0
    or position(${term} in lower(coalesce(${runs.vendorNameRaw}, ''))) > 0
    or position(${term} in lower(coalesce(${vendors.name}, ''))) > 0
    or position(${term} in lower(coalesce(${runs.poNumberRaw}, ''))) > 0
    or position(${term} in lower(coalesce(${purchaseOrders.poNumber}, ''))) > 0
    or position(${term} in lower(coalesce(${runs.fileName}, ''))) > 0
  )`;
}

function buildWhere(
  filters: DashboardFilterState,
): SQL | undefined {
  const conditions: SQL[] = [];
  const status = statusCondition(filters.status);

  if (status !== undefined) {
    conditions.push(status);
  }

  if (filters.query.length > 0) {
    conditions.push(searchCondition(filters.query));
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

async function loadMetricsRows(
  db: Database,
): Promise<DashboardMetricsRow[]> {
  // The demo corpus is small. If history grows, replace this with
  // aggregate SQL without changing the dashboard view model.
  const rows = await db
    .select({
      id: runs.id,
      status: runs.status,
      decision: runs.decision,
      totalCents: runs.totalCents,
      currency: runs.currency,
      createdAt: runs.createdAt,
      completedAt: runs.completedAt,
    })
    .from(runs);

  return rows.map((row) => ({
    id: row.id,
    status: row.status,
    decision: row.decision,
    totalCents: row.totalCents,
    currency: row.currency,
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
  }));
}

async function loadRunsTable(
  db: Database,
  filters: DashboardFilterState,
): Promise<{ rows: DashboardRunRow[]; total: number }> {
  const where = buildWhere(filters);

  const [rows, countRows] = await Promise.all([
    db
      .select({
        id: runs.id,
        invoiceNumber: runs.invoiceNumber,
        fileName: runs.fileName,
        vendorName: sql<string | null>`coalesce(${vendors.name}, ${runs.vendorNameRaw})`,
        poNumber: sql<string | null>`coalesce(${purchaseOrders.poNumber}, ${runs.poNumberRaw})`,
        decision: runs.decision,
        status: runs.status,
        confidence: runs.confidence,
        totalCents: runs.totalCents,
        currency: runs.currency,
        createdAt: runs.createdAt,
      })
      .from(runs)
      .leftJoin(vendors, eq(runs.vendorId, vendors.id))
      .leftJoin(
        purchaseOrders,
        eq(runs.poId, purchaseOrders.id),
      )
      .where(where)
      .orderBy(desc(runs.createdAt), asc(runs.id))
      .limit(TABLE_LIMIT),
    db
      .select({ value: sql<string>`count(*)` })
      .from(runs)
      .leftJoin(vendors, eq(runs.vendorId, vendors.id))
      .leftJoin(
        purchaseOrders,
        eq(runs.poId, purchaseOrders.id),
      )
      .where(where),
  ]);

  const total = Number(countRows[0]?.value ?? 0);

  return {
    rows: rows.map((row) => ({
      id: row.id,
      invoiceNumber: row.invoiceNumber,
      fileName: row.fileName,
      vendorName: row.vendorName,
      poNumber: row.poNumber,
      decision: row.decision,
      status: row.status,
      confidence: parseConfidenceString(row.confidence),
      totalCents: row.totalCents,
      currency: row.currency,
      createdAt: row.createdAt.toISOString(),
    })),
    total: Number.isFinite(total) ? total : 0,
  };
}

async function loadExceptionGroup(
  db: Database,
  decision: "needs_review" | "rejected",
): Promise<DashboardExceptionRow[]> {
  const rows = await db
    .select({
      id: runs.id,
      invoiceNumber: runs.invoiceNumber,
      fileName: runs.fileName,
      vendorName: sql<string | null>`coalesce(${vendors.name}, ${runs.vendorNameRaw})`,
      totalCents: runs.totalCents,
      currency: runs.currency,
      decision: runs.decision,
      reasonsJson: runs.reasonsJson,
      createdAt: runs.createdAt,
    })
    .from(runs)
    .leftJoin(vendors, eq(runs.vendorId, vendors.id))
    .where(eq(runs.decision, decision))
    .orderBy(desc(runs.createdAt), asc(runs.id))
    .limit(EXCEPTION_GROUP_LIMIT);

  return rows.flatMap((row) => {
    if (
      row.decision !== "needs_review" &&
      row.decision !== "rejected"
    ) {
      return [];
    }

    return [
      {
        id: row.id,
        invoiceNumber: row.invoiceNumber,
        fileName: row.fileName,
        vendorName: row.vendorName,
        totalCents: row.totalCents,
        currency: row.currency,
        decision: row.decision,
        reasonsJson: row.reasonsJson,
        createdAt: row.createdAt.toISOString(),
      },
    ];
  });
}

async function loadExceptionRows(
  db: Database,
): Promise<DashboardExceptionRow[]> {
  const [review, rejected] = await Promise.all([
    loadExceptionGroup(db, "needs_review"),
    loadExceptionGroup(db, "rejected"),
  ]);

  return [...review, ...rejected];
}

async function loadPoRows(
  db: Database,
): Promise<DashboardPoRow[]> {
  const [poRows, billedRows] = await Promise.all([
    db
      .select({
        id: purchaseOrders.id,
        poNumber: purchaseOrders.poNumber,
        vendorName: vendors.name,
        status: purchaseOrders.status,
        totalCents: purchaseOrders.totalCents,
        currency: purchaseOrders.currency,
      })
      .from(purchaseOrders)
      .innerJoin(
        vendors,
        eq(purchaseOrders.vendorId, vendors.id),
      )
      .where(eq(purchaseOrders.status, "open"))
      .orderBy(asc(purchaseOrders.poNumber)),
    db
      .select({
        poId: runs.poId,
        value: sql<string>`coalesce(sum(${runs.totalCents}), 0)`,
      })
      .from(runs)
      .where(
        and(
          eq(runs.decision, "auto_approved"),
          isNotNull(runs.poId),
        ),
      )
      .groupBy(runs.poId),
  ]);
  const billedByPoId = new Map<string, number>();

  for (const row of billedRows) {
    if (row.poId === null) {
      continue;
    }

    const billed = Number(row.value);

    if (Number.isFinite(billed)) {
      billedByPoId.set(row.poId, billed);
    }
  }

  return poRows.map((row) => ({
    ...row,
    billedCents: billedByPoId.get(row.id) ?? 0,
  }));
}

export async function loadDashboardData(
  filters: DashboardFilterState,
): Promise<DashboardData> {
  const db = getDb();
  const [metricsRows, table, exceptionRows, poRows] =
    await Promise.all([
      loadMetricsRows(db),
      loadRunsTable(db, filters),
      loadExceptionRows(db),
      loadPoRows(db),
    ]);

  return {
    summary: buildDashboardSummary(metricsRows),
    trend: buildDecisionTrend(metricsRows),
    runs: table.rows,
    runsTotal: table.total,
    exceptions: buildExceptionItems(exceptionRows),
    pos: buildPoUtilization(poRows),
  };
}
