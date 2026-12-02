import type { PurchaseOrderStatus, VendorStatus } from "./types";

export type PurchaseOrderSearchRow = {
  poNumber: string;
  vendorName: string;
  description: string | null;
  issuedAt: string;
  status: PurchaseOrderStatus;
};

export type VendorSearchRow = {
  name: string;
  normalizedName: string;
  aliases: string[];
  country: string | null;
  taxId: string | null;
  status: VendorStatus;
};

export function normalizeProcurementQuery(value: string): string {
  const leftTrimmed = value.replace(/^\s+/, "");
  const capped = leftTrimmed.slice(0, 100);

  // Preserve trailing spaces while the user is typing a multi-word
  // query; an all-whitespace value is still treated as empty.
  return capped.trim().length > 0 ? capped : "";
}

function queryTokens(query: string): string[] {
  return normalizeProcurementQuery(query)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function matchesTokens(
  values: Array<string | null | undefined>,
  tokens: string[],
): boolean {
  if (tokens.length === 0) {
    return true;
  }

  const haystack = values
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.toLowerCase());

  return tokens.every((token) =>
    haystack.some((value) => value.includes(token)),
  );
}

export function filterPurchaseOrderRows<T extends PurchaseOrderSearchRow>(
  rows: readonly T[],
  filters: {
    query: string;
    status: PurchaseOrderStatus | "all";
  },
): T[] {
  const tokens = queryTokens(filters.query);

  return rows.filter((row) => {
    if (filters.status !== "all" && row.status !== filters.status) {
      return false;
    }

    return matchesTokens(
      [row.poNumber, row.vendorName, row.description, row.issuedAt],
      tokens,
    );
  });
}

export function filterVendorRows<T extends VendorSearchRow>(
  rows: readonly T[],
  filters: {
    query: string;
    status: VendorStatus | "all";
  },
): T[] {
  const tokens = queryTokens(filters.query);

  return rows.filter((row) => {
    if (filters.status !== "all" && row.status !== filters.status) {
      return false;
    }

    return matchesTokens(
      [
        row.name,
        row.normalizedName,
        row.aliases.join(" "),
        row.country,
        row.taxId,
      ],
      tokens,
    );
  });
}
