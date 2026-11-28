export type PurchaseOrderStatus = "open" | "closed" | "canceled";

export type VendorStatus = "approved" | "pending" | "blocked";

export type ProcurementDecision =
  | "auto_approved"
  | "needs_review"
  | "rejected";

export type ProcurementRunStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export type ProcurementStatusBadge = {
  label: string;
  variant: "approved" | "review" | "rejected" | "info" | "neutral";
};

export type PurchaseOrderLedgerInput = {
  totalCents: number;
  approvedCents: number;
  pendingCents: number;
  rejectedCents: number;
  approvedRunCount?: number;
  pendingRunCount?: number;
  rejectedRunCount?: number;
};

export type PurchaseOrderLedger = {
  totalCents: number;
  approvedCents: number;
  pendingCents: number;
  rejectedCents: number;
  approvedRunCount: number;
  pendingRunCount: number;
  rejectedRunCount: number;
  remainingCents: number;
  utilizationPct: number | null;
  toleranceCents: number;
  currentOverRemainingCents: number;
  currentOverToleranceCents: number;
  projectedCents: number;
  projectedRemainingCents: number;
  projectedUtilizationPct: number | null;
  projectedOverRemainingCents: number;
  projectedOverToleranceCents: number;
};

export type ProcurementVendor = {
  id: string;
  name: string;
  normalizedName: string;
  aliases: string[];
  status: VendorStatus;
  taxId: string | null;
  country: string | null;
};

export type PurchaseOrderLine = {
  id: string;
  lineNumber: number;
  description: string;
  quantity: string;
  unitPriceCents: number;
  amountCents: number;
};

export type PurchaseOrderRun = {
  id: string;
  invoiceNumber: string | null;
  fileName: string;
  vendorName: string | null;
  decision: ProcurementDecision | null;
  status: ProcurementRunStatus;
  confidence: number | null;
  totalCents: number | null;
  currency: string | null;
  poId: string | null;
  poNumber: string | null;
  createdAt: string;
  completedAt: string | null;
};

export type PurchaseOrderListRow = {
  id: string;
  poNumber: string;
  vendorId: string;
  vendorName: string;
  description: string | null;
  totalCents: number;
  currency: string;
  issuedAt: string;
  status: PurchaseOrderStatus;
  ledger: PurchaseOrderLedger;
};

export type PurchaseOrderSummary = {
  totalCount: number;
  openCount: number;
  closedCount: number;
  canceledCount: number;
  approvedCents: number;
  remainingCents: number;
  inReviewCents: number;
};

export type PurchaseOrderListData = {
  rows: PurchaseOrderListRow[];
  summary: PurchaseOrderSummary;
};

export type PurchaseOrderDetail = {
  po: PurchaseOrderListRow;
  vendor: ProcurementVendor;
  lineItems: PurchaseOrderLine[];
  runs: PurchaseOrderRun[];
};

export type VendorSummary = {
  poCount: number;
  openPoCount: number;
  closedPoCount: number;
  runCount: number;
  approvedCount: number;
  reviewCount: number;
  rejectedCount: number;
  approvedSpendCents: number;
  exceptions: number;
};

export type VendorListRow = ProcurementVendor & VendorSummary;

export type VendorListSummary = {
  totalCount: number;
  approvedCount: number;
  pendingCount: number;
  blockedCount: number;
  approvedSpendCents: number;
};

export type VendorListData = {
  rows: VendorListRow[];
  summary: VendorListSummary;
};

export type VendorDetail = {
  vendor: ProcurementVendor;
  pos: PurchaseOrderListRow[];
  runs: PurchaseOrderRun[];
  summary: VendorSummary;
};
