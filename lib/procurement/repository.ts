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
  poLineItems,
  purchaseOrders,
  runs,
  vendors,
} from "@/lib/db/schema";

import { parseConfidenceString } from "../dashboard/format";
import { DEFAULT_RULE_SETTINGS } from "../rules/defaults";
import type { PurchaseOrderToleranceOptions } from "../rules/options";
import { buildPurchaseOrderLedger } from "./ledger";
import type {
  ProcurementDecision,
  ProcurementRunStatus,
  ProcurementVendor,
  PurchaseOrderDetail,
  PurchaseOrderLedger,
  PurchaseOrderLine,
  PurchaseOrderListData,
  PurchaseOrderListRow,
  PurchaseOrderRun,
  PurchaseOrderStatus,
  PurchaseOrderSummary,
  VendorDetail,
  VendorListData,
  VendorListRow,
  VendorStatus,
  VendorSummary,
} from "./types";

type PoBaseRow = {
  id: string;
  poNumber: string;
  vendorId: string;
  vendorName: string;
  vendorNormalizedName: string;
  vendorAliases: string[];
  vendorStatus: VendorStatus;
  vendorTaxId: string | null;
  vendorCountry: string | null;
  description: string | null;
  totalCents: number;
  currency: string;
  issuedAt: string;
  status: PurchaseOrderStatus;
};

type PoAggregate = {
  approvedCents: number;
  pendingCents: number;
  rejectedCents: number;
  approvedRunCount: number;
  pendingRunCount: number;
  rejectedRunCount: number;
};

const EMPTY_AGGREGATE: PoAggregate = {
  approvedCents: 0,
  pendingCents: 0,
  rejectedCents: 0,
  approvedRunCount: 0,
  pendingRunCount: 0,
  rejectedRunCount: 0,
};

type LinkedRunRow = {
  id: string;
  invoiceNumber: string | null;
  fileName: string;
  vendorName: string | null;
  decision: ProcurementDecision | null;
  status: ProcurementRunStatus;
  confidence: string | null;
  totalCents: number | null;
  currency: string | null;
  poId: string | null;
  poNumber: string | null;
  createdAt: Date;
  completedAt: Date | null;
};

type VendorBaseRow = {
  id: string;
  name: string;
  normalizedName: string;
  aliases: string[];
  status: VendorStatus;
  taxId: string | null;
  country: string | null;
};

type VendorPoCount = {
  poCount: number;
  openPoCount: number;
  closedPoCount: number;
};

type VendorRunAggregate = {
  runCount: number;
  approvedCount: number;
  reviewCount: number;
  rejectedCount: number;
  approvedSpendCents: number;
};

const EMPTY_VENDOR_PO_COUNT: VendorPoCount = {
  poCount: 0,
  openPoCount: 0,
  closedPoCount: 0,
};

const EMPTY_VENDOR_RUN_AGGREGATE: VendorRunAggregate = {
  runCount: 0,
  approvedCount: 0,
  reviewCount: 0,
  rejectedCount: 0,
  approvedSpendCents: 0,
};

function toVendor(row: VendorBaseRow): ProcurementVendor {
  return {
    id: row.id,
    name: row.name,
    normalizedName: row.normalizedName,
    aliases: row.aliases,
    status: row.status,
    taxId: row.taxId,
    country: row.country,
  };
}

function vendorFromPoRow(row: PoBaseRow): ProcurementVendor {
  return {
    id: row.vendorId,
    name: row.vendorName,
    normalizedName: row.vendorNormalizedName,
    aliases: row.vendorAliases,
    status: row.vendorStatus,
    taxId: row.vendorTaxId,
    country: row.vendorCountry,
  };
}

function poAggregateKey(poId: string, currency: string): string {
  return `${poId}:${currency}`;
}

function toPoLedger(
  totalCents: number,
  aggregate: PoAggregate,
  options: PurchaseOrderToleranceOptions,
): PurchaseOrderLedger {
  return buildPurchaseOrderLedger(
    {
      totalCents,
      approvedCents: aggregate.approvedCents,
      pendingCents: aggregate.pendingCents,
      rejectedCents: aggregate.rejectedCents,
      approvedRunCount: aggregate.approvedRunCount,
      pendingRunCount: aggregate.pendingRunCount,
      rejectedRunCount: aggregate.rejectedRunCount,
    },
    options,
  );
}

function toPoListRow(
  base: PoBaseRow,
  aggregate: PoAggregate,
  options: PurchaseOrderToleranceOptions,
): PurchaseOrderListRow {
  return {
    id: base.id,
    poNumber: base.poNumber,
    vendorId: base.vendorId,
    vendorName: base.vendorName,
    description: base.description,
    totalCents: base.totalCents,
    currency: base.currency,
    issuedAt: base.issuedAt,
    status: base.status,
    ledger: toPoLedger(base.totalCents, aggregate, options),
  };
}

function mapRun(row: LinkedRunRow): PurchaseOrderRun {
  return {
    id: row.id,
    invoiceNumber: row.invoiceNumber,
    fileName: row.fileName,
    vendorName: row.vendorName,
    decision: row.decision,
    status: row.status,
    confidence: parseConfidenceString(row.confidence),
    totalCents: row.totalCents,
    currency: row.currency,
    poId: row.poId,
    poNumber: row.poNumber,
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
  };
}

async function loadPoBaseRows(
  db: Database,
  options: { id?: string; vendorId?: string } = {},
): Promise<PoBaseRow[]> {
  const conditions: SQL[] = [];

  if (options.id !== undefined) {
    conditions.push(eq(purchaseOrders.id, options.id));
  }

  if (options.vendorId !== undefined) {
    conditions.push(
      eq(purchaseOrders.vendorId, options.vendorId),
    );
  }

  const rows = await db
    .select({
      id: purchaseOrders.id,
      poNumber: purchaseOrders.poNumber,
      vendorId: purchaseOrders.vendorId,
      vendorName: vendors.name,
      vendorNormalizedName: vendors.normalizedName,
      vendorAliases: vendors.aliases,
      vendorStatus: vendors.status,
      vendorTaxId: vendors.taxId,
      vendorCountry: vendors.country,
      description: purchaseOrders.description,
      totalCents: purchaseOrders.totalCents,
      currency: purchaseOrders.currency,
      issuedAt: purchaseOrders.issuedAt,
      status: purchaseOrders.status,
    })
    .from(purchaseOrders)
    .innerJoin(
      vendors,
      eq(purchaseOrders.vendorId, vendors.id),
    )
    .where(
      conditions.length > 0 ? and(...conditions) : undefined,
    )
    .orderBy(asc(purchaseOrders.poNumber));

  return rows;
}

async function loadPoAggregates(
  db: Database,
  poIds?: string[],
): Promise<Map<string, PoAggregate>> {
  const conditions: SQL[] = [
    isNotNull(runs.poId),
    eq(runs.status, "completed"),
  ];

  if (poIds !== undefined) {
    if (poIds.length === 0) {
      return new Map();
    }

    conditions.push(inArray(runs.poId, poIds));
  }

  const rows = await db
    .select({
      poId: runs.poId,
      currency: runs.currency,
      approvedCents: sql<string>`coalesce(sum(${runs.totalCents}) filter (where ${runs.decision} = 'auto_approved'), 0)`,
      pendingCents: sql<string>`coalesce(sum(${runs.totalCents}) filter (where ${runs.decision} = 'needs_review'), 0)`,
      rejectedCents: sql<string>`coalesce(sum(${runs.totalCents}) filter (where ${runs.decision} = 'rejected'), 0)`,
      approvedRunCount: sql<string>`count(${runs.id}) filter (where ${runs.decision} = 'auto_approved')`,
      pendingRunCount: sql<string>`count(${runs.id}) filter (where ${runs.decision} = 'needs_review')`,
      rejectedRunCount: sql<string>`count(${runs.id}) filter (where ${runs.decision} = 'rejected')`,
    })
    .from(runs)
    .where(and(...conditions))
    .groupBy(runs.poId, runs.currency);
  const aggregates = new Map<string, PoAggregate>();

  for (const row of rows) {
    if (row.poId === null || row.currency === null) {
      continue;
    }

    aggregates.set(poAggregateKey(row.poId, row.currency), {
      approvedCents: Number(row.approvedCents),
      pendingCents: Number(row.pendingCents),
      rejectedCents: Number(row.rejectedCents),
      approvedRunCount: Number(row.approvedRunCount),
      pendingRunCount: Number(row.pendingRunCount),
      rejectedRunCount: Number(row.rejectedRunCount),
    });
  }

  return aggregates;
}

function aggregateFor(
  aggregates: Map<string, PoAggregate>,
  poId: string,
  currency: string,
): PoAggregate {
  return (
    aggregates.get(poAggregateKey(poId, currency)) ??
    EMPTY_AGGREGATE
  );
}

async function loadPoLineItems(
  db: Database,
  poId: string,
): Promise<PurchaseOrderLine[]> {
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

async function loadLinkedRuns(
  db: Database,
  options: { poId?: string; vendorId?: string },
): Promise<PurchaseOrderRun[]> {
  const conditions: SQL[] = [];

  if (options.poId !== undefined) {
    conditions.push(eq(runs.poId, options.poId));
  }

  if (options.vendorId !== undefined) {
    conditions.push(eq(runs.vendorId, options.vendorId));
  }

  const rows = await db
    .select({
      id: runs.id,
      invoiceNumber: runs.invoiceNumber,
      fileName: runs.fileName,
      vendorName: sql<string | null>`coalesce(${vendors.name}, ${runs.vendorNameRaw})`,
      decision: runs.decision,
      status: runs.status,
      confidence: runs.confidence,
      totalCents: runs.totalCents,
      currency: runs.currency,
      poId: runs.poId,
      poNumber: purchaseOrders.poNumber,
      createdAt: runs.createdAt,
      completedAt: runs.completedAt,
    })
    .from(runs)
    .leftJoin(vendors, eq(runs.vendorId, vendors.id))
    .leftJoin(
      purchaseOrders,
      eq(runs.poId, purchaseOrders.id),
    )
    .where(
      conditions.length > 0 ? and(...conditions) : undefined,
    )
    .orderBy(desc(runs.createdAt), asc(runs.id))
    .limit(25);

  return rows.map(mapRun);
}

async function loadVendorBaseRows(
  db: Database,
  id?: string,
): Promise<VendorBaseRow[]> {
  return db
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
    .where(id !== undefined ? eq(vendors.id, id) : undefined)
    .orderBy(asc(vendors.name));
}

async function loadVendorPoCounts(
  db: Database,
): Promise<Map<string, VendorPoCount>> {
  const rows = await db
    .select({
      vendorId: purchaseOrders.vendorId,
      poCount: sql<string>`count(${purchaseOrders.id})`,
      openPoCount: sql<string>`count(${purchaseOrders.id}) filter (where ${purchaseOrders.status} = 'open')`,
      closedPoCount: sql<string>`count(${purchaseOrders.id}) filter (where ${purchaseOrders.status} = 'closed')`,
    })
    .from(purchaseOrders)
    .groupBy(purchaseOrders.vendorId);
  const counts = new Map<string, VendorPoCount>();

  for (const row of rows) {
    counts.set(row.vendorId, {
      poCount: Number(row.poCount),
      openPoCount: Number(row.openPoCount),
      closedPoCount: Number(row.closedPoCount),
    });
  }

  return counts;
}

async function loadVendorRunAggregates(
  db: Database,
  vendorId?: string,
): Promise<Map<string, VendorRunAggregate>> {
  const conditions: SQL[] = [isNotNull(runs.vendorId)];

  if (vendorId !== undefined) {
    conditions.push(eq(runs.vendorId, vendorId));
  }

  const rows = await db
    .select({
      vendorId: runs.vendorId,
      runCount: sql<string>`count(${runs.id})`,
      approvedCount: sql<string>`count(${runs.id}) filter (where ${runs.decision} = 'auto_approved')`,
      reviewCount: sql<string>`count(${runs.id}) filter (where ${runs.decision} = 'needs_review')`,
      rejectedCount: sql<string>`count(${runs.id}) filter (where ${runs.decision} = 'rejected')`,
      approvedSpendCents: sql<string>`coalesce(sum(${runs.totalCents}) filter (where ${runs.decision} = 'auto_approved' and ${runs.currency} = 'USD'), 0)`,
    })
    .from(runs)
    .where(and(...conditions))
    .groupBy(runs.vendorId);
  const aggregates = new Map<string, VendorRunAggregate>();

  for (const row of rows) {
    if (row.vendorId === null) {
      continue;
    }

    aggregates.set(row.vendorId, {
      runCount: Number(row.runCount),
      approvedCount: Number(row.approvedCount),
      reviewCount: Number(row.reviewCount),
      rejectedCount: Number(row.rejectedCount),
      approvedSpendCents: Number(row.approvedSpendCents),
    });
  }

  return aggregates;
}

function toVendorSummary(
  pos: PurchaseOrderListRow[],
  runAggregate: VendorRunAggregate,
): VendorSummary {
  return {
    poCount: pos.length,
    openPoCount: pos.filter((po) => po.status === "open").length,
    closedPoCount: pos.filter(
      (po) => po.status === "closed",
    ).length,
    runCount: runAggregate.runCount,
    approvedCount: runAggregate.approvedCount,
    reviewCount: runAggregate.reviewCount,
    rejectedCount: runAggregate.rejectedCount,
    approvedSpendCents: runAggregate.approvedSpendCents,
    exceptions:
      runAggregate.reviewCount + runAggregate.rejectedCount,
  };
}

export async function loadPurchaseOrderList(
  options: PurchaseOrderToleranceOptions = DEFAULT_RULE_SETTINGS,
): Promise<PurchaseOrderListData> {
  const db = getDb();
  const [bases, aggregates] = await Promise.all([
    loadPoBaseRows(db),
    loadPoAggregates(db),
  ]);
  const rows = bases.map((base) =>
    toPoListRow(
      base,
      aggregateFor(aggregates, base.id, base.currency),
      options,
    ),
  );
  const usdRows = rows.filter(
    (row) => row.currency === "USD",
  );
  const summary: PurchaseOrderSummary = {
    totalCount: rows.length,
    openCount: rows.filter((row) => row.status === "open")
      .length,
    closedCount: rows.filter(
      (row) => row.status === "closed",
    ).length,
    canceledCount: rows.filter(
      (row) => row.status === "canceled",
    ).length,
    approvedCents: usdRows.reduce(
      (total, row) => total + row.ledger.approvedCents,
      0,
    ),
    remainingCents: usdRows.reduce(
      (total, row) => total + row.ledger.remainingCents,
      0,
    ),
    inReviewCents: usdRows.reduce(
      (total, row) => total + row.ledger.pendingCents,
      0,
    ),
  };

  return { rows, summary };
}

export async function loadPurchaseOrderDetail(
  id: string,
  options: PurchaseOrderToleranceOptions = DEFAULT_RULE_SETTINGS,
): Promise<PurchaseOrderDetail | null> {
  const db = getDb();
  const [bases, aggregates, lineItems, runsForPo] =
    await Promise.all([
      loadPoBaseRows(db, { id }),
      loadPoAggregates(db, [id]),
      loadPoLineItems(db, id),
      loadLinkedRuns(db, { poId: id }),
    ]);
  const base = bases[0];

  if (!base) {
    return null;
  }

  return {
    po: toPoListRow(
      base,
      aggregateFor(aggregates, base.id, base.currency),
      options,
    ),
    vendor: vendorFromPoRow(base),
    lineItems,
    runs: runsForPo,
  };
}

export async function loadVendorList(): Promise<VendorListData> {
  const db = getDb();
  const [vendorRows, poCounts, runAggregates] =
    await Promise.all([
      loadVendorBaseRows(db),
      loadVendorPoCounts(db),
      loadVendorRunAggregates(db),
    ]);
  const rows: VendorListRow[] = vendorRows.map((vendor) => {
    const poCount =
      poCounts.get(vendor.id) ?? EMPTY_VENDOR_PO_COUNT;
    const runAggregate =
      runAggregates.get(vendor.id) ??
      EMPTY_VENDOR_RUN_AGGREGATE;

    return {
      ...toVendor(vendor),
      poCount: poCount.poCount,
      openPoCount: poCount.openPoCount,
      closedPoCount: poCount.closedPoCount,
      runCount: runAggregate.runCount,
      approvedCount: runAggregate.approvedCount,
      reviewCount: runAggregate.reviewCount,
      rejectedCount: runAggregate.rejectedCount,
      approvedSpendCents: runAggregate.approvedSpendCents,
      exceptions:
        runAggregate.reviewCount +
        runAggregate.rejectedCount,
    };
  });
  const summary = {
    totalCount: rows.length,
    approvedCount: rows.filter(
      (row) => row.status === "approved",
    ).length,
    pendingCount: rows.filter(
      (row) => row.status === "pending",
    ).length,
    blockedCount: rows.filter(
      (row) => row.status === "blocked",
    ).length,
    approvedSpendCents: rows.reduce(
      (total, row) => total + row.approvedSpendCents,
      0,
    ),
  };

  return { rows, summary };
}

export async function loadVendorDetail(
  id: string,
  options: PurchaseOrderToleranceOptions = DEFAULT_RULE_SETTINGS,
): Promise<VendorDetail | null> {
  const db = getDb();
  const [vendorRows, poBases, runsForVendor, runAggregates] =
    await Promise.all([
      loadVendorBaseRows(db, id),
      loadPoBaseRows(db, { vendorId: id }),
      loadLinkedRuns(db, { vendorId: id }),
      loadVendorRunAggregates(db, id),
    ]);
  const vendorRow = vendorRows[0];

  if (!vendorRow) {
    return null;
  }

  const aggregates =
    poBases.length > 0
      ? await loadPoAggregates(
          db,
          poBases.map((po) => po.id),
        )
      : new Map<string, PoAggregate>();
  const pos = poBases.map((base) =>
    toPoListRow(
      base,
      aggregateFor(aggregates, base.id, base.currency),
      options,
    ),
  );
  const runAggregate =
    runAggregates.get(id) ?? EMPTY_VENDOR_RUN_AGGREGATE;

  return {
    vendor: toVendor(vendorRow),
    pos,
    runs: runsForVendor,
    summary: toVendorSummary(pos, runAggregate),
  };
}
