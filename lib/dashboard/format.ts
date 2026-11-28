import type {
  DashboardDecisionStatus,
  DashboardRunStatus,
  DashboardStatusBadge,
} from "./types";

export function parseConfidenceString(
  value: string | null,
): number | null {
  if (value === null) {
    return null;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return null;
  }

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  return Math.min(1, Math.max(0, Math.round(parsed * 1000) / 1000));
}

export function formatTrendLabel(date: string): string {
  const timestamp = Date.parse(`${date}T00:00:00.000Z`);

  if (!Number.isFinite(timestamp)) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(timestamp));
}

export function dashboardStatus(input: {
  status: DashboardRunStatus;
  decision: DashboardDecisionStatus | null;
}): DashboardStatusBadge {
  switch (input.decision) {
    case "auto_approved":
      return { label: "Auto-approved", variant: "approved" };
    case "needs_review":
      return { label: "Needs review", variant: "review" };
    case "rejected":
      return { label: "Rejected", variant: "rejected" };
    default:
      break;
  }

  switch (input.status) {
    case "processing":
      return { label: "Processing", variant: "info" };
    case "queued":
      return { label: "Queued", variant: "neutral" };
    case "failed":
      return { label: "Failed", variant: "rejected" };
    default:
      return { label: "No decision", variant: "neutral" };
  }
}
