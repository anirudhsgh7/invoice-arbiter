import { and, eq, isNotNull } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

import * as schema from "../db/schema";
import { parseQuantityToMilli } from "../validation/normalize";

import type {
  MatchingDataset,
  MatchingPoLine,
  MatchingPurchaseOrder,
  MatchingVendor,
} from "./types";

export type MatchingDb = NodePgDatabase<typeof schema>;

export async function loadMatchingDataset(
  db: MatchingDb,
): Promise<MatchingDataset> {
  const vendorRows = await db.select().from(schema.vendors);
  const poRows = await db.select().from(schema.purchaseOrders);
  const lineRows = await db.select().from(schema.poLineItems);
  const billedRows = await db
    .select({
      poId: schema.runs.poId,
      totalCents: schema.runs.totalCents,
    })
    .from(schema.runs)
    .where(
      and(
        eq(schema.runs.decision, "auto_approved"),
        isNotNull(schema.runs.poId),
      ),
    );

  const linesByPoId = new Map<string, MatchingPoLine[]>();

  for (const line of lineRows) {
    const quantityMilli = parseQuantityToMilli(String(line.quantity)) ?? 0;
    const mapped: MatchingPoLine = {
      id: line.id,
      poId: line.poId,
      lineNumber: line.lineNumber,
      description: line.description,
      quantityMilli,
      unitPriceCents: line.unitPriceCents,
      amountCents: line.amountCents,
    };
    const existing = linesByPoId.get(line.poId) ?? [];
    existing.push(mapped);
    linesByPoId.set(line.poId, existing);
  }

  const vendors: MatchingVendor[] = vendorRows.map((vendor) => ({
    id: vendor.id,
    name: vendor.name,
    normalizedName: vendor.normalizedName,
    aliases: vendor.aliases,
    status: vendor.status,
  }));

  const purchaseOrders: MatchingPurchaseOrder[] = poRows
    .map((po) => ({
      id: po.id,
      poNumber: po.poNumber,
      normalizedPoNumber: po.normalizedPoNumber,
      vendorId: po.vendorId,
      totalCents: po.totalCents,
      currency: po.currency,
      issuedAt: po.issuedAt,
      status: po.status,
      lineItems: (linesByPoId.get(po.id) ?? []).sort(
        (left, right) => left.lineNumber - right.lineNumber,
      ),
    }))
    .sort((left, right) => left.poNumber.localeCompare(right.poNumber));

  const billedByPoId: Record<string, number> = {};

  for (const run of billedRows) {
    if (run.poId === null) {
      continue;
    }

    billedByPoId[run.poId] =
      (billedByPoId[run.poId] ?? 0) + (run.totalCents ?? 0);
  }

  return {
    vendors,
    purchaseOrders,
    billedByPoId,
  };
}
