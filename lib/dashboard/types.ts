export type DashboardRunStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export type DashboardDecisionStatus =
  | "auto_approved"
  | "needs_review"
  | "rejected";

export type DashboardStatusFilter =
  | "all"
  | "exceptions"
  | "approved"
  | "review"
  | "rejected"
  | "processing"
  | "failed";

export type DashboardFilterState = {
  status: DashboardStatusFilter;
  query: string;
};

export type DashboardStatusBadge = {
  label: string;
  variant: "approved" | "review" | "rejected" | "info" | "neutral";
};

export type DashboardMetricsRow = {
  id: string;
  status: DashboardRunStatus;
  decision: DashboardDecisionStatus | null;
  totalCents: number | null;
  currency: string | null;
  createdAt: string;
  completedAt: string | null;
};

export type DashboardSummary = {
  runsProcessed: number;
  approved: number;
  review: number;
  rejected: number;
  exceptions: number;
  processing: number;
  failed: number;
  autoApprovedRate: number | null;
  valueProcessedCents: number;
  approvedValueCents: number;
  nonInrDecisions: number;
};

export type DashboardTrendDay = {
  date: string;
  label: string;
  approved: number;
  review: number;
  rejected: number;
  total: number;
};

export type DashboardTrend = {
  days: DashboardTrendDay[];
  startDate: string | null;
  endDate: string | null;
  totals: {
    approved: number;
    review: number;
    rejected: number;
    total: number;
  };
};

export type DashboardRunRow = {
  id: string;
  invoiceNumber: string | null;
  fileName: string;
  vendorName: string | null;
  poNumber: string | null;
  decision: DashboardDecisionStatus | null;
  status: DashboardRunStatus;
  confidence: number | null;
  totalCents: number | null;
  currency: string | null;
  createdAt: string;
};

export type DashboardExceptionRow = {
  id: string;
  invoiceNumber: string | null;
  fileName: string;
  vendorName: string | null;
  totalCents: number | null;
  currency: string | null;
  decision: "needs_review" | "rejected";
  reasonsJson: unknown;
  createdAt: string;
};

export type DashboardException = {
  id: string;
  invoiceNumber: string | null;
  fileName: string;
  vendorName: string | null;
  totalCents: number | null;
  currency: string | null;
  decision: "needs_review" | "rejected";
  reasonCodes: string[];
  reasonCodeCount: number;
  createdAt: string;
};

export type DashboardPoRow = {
  id: string;
  poNumber: string;
  vendorName: string;
  status: string;
  totalCents: number;
  currency: string;
  billedCents: number;
};

export type DashboardPoUtilization = {
  id: string;
  poNumber: string;
  vendorName: string;
  totalCents: number;
  billedCents: number;
  remainingCents: number;
  utilizationPct: number | null;
  currency: string;
};

export type DashboardData = {
  summary: DashboardSummary;
  trend: DashboardTrend;
  runs: DashboardRunRow[];
  runsTotal: number;
  exceptions: DashboardException[];
  pos: DashboardPoUtilization[];
};

export type DashboardStatusOption = {
  value: DashboardStatusFilter;
  label: string;
};
