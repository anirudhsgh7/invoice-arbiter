import type {
  ProcurementStatusBadge,
  PurchaseOrderStatus,
  VendorStatus,
} from "./types";

export function purchaseOrderStatusBadge(
  status: PurchaseOrderStatus,
): ProcurementStatusBadge {
  switch (status) {
    case "open":
      return { label: "Open", variant: "neutral" };
    case "closed":
      return { label: "Closed", variant: "review" };
    case "canceled":
      return { label: "Canceled", variant: "rejected" };
    default:
      return { label: "Unknown", variant: "neutral" };
  }
}

export function vendorStatusBadge(
  status: VendorStatus,
): ProcurementStatusBadge {
  switch (status) {
    case "approved":
      return { label: "Approved", variant: "approved" };
    case "pending":
      return { label: "Pending", variant: "review" };
    case "blocked":
      return { label: "Blocked", variant: "rejected" };
    default:
      return { label: "Unknown", variant: "neutral" };
  }
}

export function vendorStatusPolicy(status: VendorStatus): string {
  switch (status) {
    case "approved":
      return "Approved vendor. Invoices can auto-approve when all validation, duplicate, vendor, PO, and tolerance checks pass.";
    case "pending":
      return "Pending onboarding. Invoices from this vendor route to review until the vendor is approved.";
    case "blocked":
      return "Blocked vendor. Invoices from this vendor are rejected and must not be paid.";
    default:
      return "The vendor status could not be determined.";
  }
}

export function formatUtilization(
  percentage: number | null,
): string {
  return percentage === null
    ? "—"
    : `${percentage.toFixed(1)}%`;
}

export function purchaseOrderHref(id: string): string {
  return `/purchase-orders/${encodeURIComponent(id)}`;
}

export function vendorHref(id: string): string {
  return `/vendors/${encodeURIComponent(id)}`;
}

export function runHref(id: string): string {
  return `/runs/${encodeURIComponent(id)}`;
}
