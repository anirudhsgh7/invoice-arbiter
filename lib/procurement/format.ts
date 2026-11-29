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

export function vendorMetadataLine(input: {
  country: string | null;
  taxId: string | null;
  aliases: string[];
}): string {
  const parts: string[] = [];
  const country = input.country?.trim();
  const taxId = input.taxId?.trim();

  if (country) {
    parts.push(country);
  }

  if (taxId) {
    parts.push(taxId);
  }

  const aliases = input.aliases
    .map((alias) => alias.trim())
    .filter((alias) => alias.length > 0);

  if (aliases.length > 0) {
    parts.push(`aka ${aliases.join(", ")}`);
  }

  return parts.length > 0 ? parts.join(" · ") : "—";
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
