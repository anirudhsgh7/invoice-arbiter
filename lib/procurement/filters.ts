import type { PurchaseOrderStatus, VendorStatus } from "./types";
import { normalizeProcurementQuery } from "./search";

export type PurchaseOrderFilterState = {
  query: string;
  status: PurchaseOrderStatus | "all";
};

export type VendorFilterState = {
  query: string;
  status: VendorStatus | "all";
};

export type ProcurementStatusOption<T extends string> = {
  value: T;
  label: string;
};

export const PURCHASE_ORDER_STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "canceled", label: "Canceled" },
] as const satisfies ReadonlyArray<
  ProcurementStatusOption<PurchaseOrderStatus | "all">
>;

export const VENDOR_STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending" },
  { value: "blocked", label: "Blocked" },
] as const satisfies ReadonlyArray<
  ProcurementStatusOption<VendorStatus | "all">
>;

const PO_STATUS_VALUES = new Set<string>(
  PURCHASE_ORDER_STATUS_OPTIONS.map((option) => option.value),
);
const VENDOR_STATUS_VALUES = new Set<string>(
  VENDOR_STATUS_OPTIONS.map((option) => option.value),
);

function firstString(
  value: string | string[] | undefined,
): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.find((item) => typeof item === "string") ?? null;
  }

  return null;
}

export function isPurchaseOrderStatusFilter(
  value: string,
): value is PurchaseOrderStatus | "all" {
  return PO_STATUS_VALUES.has(value);
}

export function isVendorStatusFilter(
  value: string,
): value is VendorStatus | "all" {
  return VENDOR_STATUS_VALUES.has(value);
}

export function parsePurchaseOrderFilters(
  params: Record<string, string | string[] | undefined>,
): PurchaseOrderFilterState {
  const rawStatus = firstString(params.status);
  const status =
    rawStatus !== null && isPurchaseOrderStatusFilter(rawStatus)
      ? rawStatus
      : "all";

  return {
    query: normalizeProcurementQuery(firstString(params.q) ?? ""),
    status,
  };
}

export function parseVendorFilters(
  params: Record<string, string | string[] | undefined>,
): VendorFilterState {
  const rawStatus = firstString(params.status);
  const status =
    rawStatus !== null && isVendorStatusFilter(rawStatus)
      ? rawStatus
      : "all";

  return {
    query: normalizeProcurementQuery(firstString(params.q) ?? ""),
    status,
  };
}

export function buildProcurementListHref(
  basePath: string,
  filters: { query: string; status: string },
): string {
  const params = new URLSearchParams();
  const query = normalizeProcurementQuery(filters.query);

  if (query.length > 0) {
    params.set("q", query);
  }

  if (filters.status !== "all") {
    params.set("status", filters.status);
  }

  const serialized = params.toString();

  return serialized.length > 0
    ? `${basePath}?${serialized}`
    : basePath;
}

export function buildPurchaseOrderListHref(
  filters: PurchaseOrderFilterState,
): string {
  return buildProcurementListHref("/purchase-orders", filters);
}

export function buildVendorListHref(
  filters: VendorFilterState,
): string {
  return buildProcurementListHref("/vendors", filters);
}

export function hasPurchaseOrderFilters(
  filters: PurchaseOrderFilterState,
): boolean {
  return filters.query.length > 0 || filters.status !== "all";
}

export function hasVendorFilters(
  filters: VendorFilterState,
): boolean {
  return filters.query.length > 0 || filters.status !== "all";
}
