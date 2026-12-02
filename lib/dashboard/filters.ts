import type {
  DashboardFilterState,
  DashboardStatusFilter,
  DashboardStatusOption,
} from "./types";

export const DASHBOARD_STATUS_OPTIONS: readonly DashboardStatusOption[] = [
  { value: "all", label: "All runs" },
  { value: "exceptions", label: "Exceptions" },
  { value: "approved", label: "Auto-approved" },
  { value: "review", label: "Needs review" },
  { value: "rejected", label: "Rejected" },
  { value: "processing", label: "In progress" },
  { value: "failed", label: "Failed" },
];

const STATUS_VALUES = new Set<DashboardStatusFilter>(
  DASHBOARD_STATUS_OPTIONS.map((option) => option.value),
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

export function normalizeDashboardQuery(value: string): string {
  return value.trim().slice(0, 100);
}

export function isDashboardStatusFilter(
  value: string,
): value is DashboardStatusFilter {
  return STATUS_VALUES.has(value as DashboardStatusFilter);
}

export function parseDashboardFilters(
  params: Record<string, string | string[] | undefined>,
): DashboardFilterState {
  const rawStatus = firstString(params.status);
  const status =
    rawStatus !== null && isDashboardStatusFilter(rawStatus)
      ? rawStatus
      : "all";
  const rawQuery = firstString(params.q) ?? "";

  return {
    status,
    query: normalizeDashboardQuery(rawQuery),
  };
}

export function statusFilterLabel(
  status: DashboardStatusFilter,
): string {
  return (
    DASHBOARD_STATUS_OPTIONS.find(
      (option) => option.value === status,
    )?.label ?? "All runs"
  );
}

export function isFilterActive(
  filters: DashboardFilterState,
): boolean {
  return filters.status !== "all" || filters.query.length > 0;
}

export function buildDashboardHref(
  filters: DashboardFilterState,
  hash: string | null = "runs",
): string {
  const params = new URLSearchParams();
  const query = normalizeDashboardQuery(filters.query);

  if (filters.status !== "all") {
    params.set("status", filters.status);
  }

  if (query.length > 0) {
    params.set("q", query);
  }

  const serialized = params.toString();
  const path =
    serialized.length > 0
      ? `/dashboard?${serialized}`
      : "/dashboard";

  return hash !== null ? `${path}#${hash}` : path;
}
