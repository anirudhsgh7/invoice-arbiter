import {
  seedPurchaseOrders,
  seedRuns,
  seedVendors,
} from "../../scripts/lib/seed-data";
import { parseQuantityToMilli } from "../../lib/validation/normalize";
import type {
  MatchingDataset,
  MatchingPoLine,
  MatchingPurchaseOrder,
  MatchingVendor,
} from "../../lib/matching/types";

export function vendorIdFor(key: string): string {
  return `vendor-${key}`;
}

export function poIdFor(key: string): string {
  return `po-${key}`;
}

export function buildMatchingDataset(): MatchingDataset {
  const vendors: MatchingVendor[] = seedVendors.map((vendor) => ({
    id: vendorIdFor(vendor.key),
    name: vendor.name,
    normalizedName: vendor.normalizedName,
    aliases: vendor.aliases,
    status: vendor.status,
  }));

  const purchaseOrders: MatchingPurchaseOrder[] = seedPurchaseOrders.map(
    (po) => ({
      id: poIdFor(po.key),
      poNumber: po.poNumber,
      normalizedPoNumber: po.normalizedPoNumber,
      vendorId: vendorIdFor(po.vendorKey),
      totalCents: po.totalCents,
      currency: "INR",
      issuedAt: po.issuedAt,
      status: po.status,
      lineItems: po.lines.map((line): MatchingPoLine => ({
        id: `line-${po.key}-${line.lineNumber}`,
        poId: poIdFor(po.key),
        lineNumber: line.lineNumber,
        description: line.description,
        quantityMilli: parseQuantityToMilli(line.quantity) ?? 0,
        unitPriceCents: line.unitPriceCents,
        amountCents: line.amountCents,
      })),
    }),
  );

  const billedByPoId: Record<string, number> = {};

  for (const run of seedRuns) {
    if (run.decision === "auto_approved" && run.poKey) {
      const id = poIdFor(run.poKey);
      billedByPoId[id] = (billedByPoId[id] ?? 0) + run.totalCents;
    }
  }

  return {
    vendors,
    purchaseOrders,
    billedByPoId,
  };
}

export function cloneDataset(dataset: MatchingDataset): MatchingDataset {
  return structuredClone(dataset);
}
