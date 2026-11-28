import { formatTrendLabel } from "./format";
import type {
  DashboardDecisionStatus,
  DashboardException,
  DashboardExceptionRow,
  DashboardMetricsRow,
  DashboardPoRow,
  DashboardPoUtilization,
  DashboardSummary,
  DashboardTrend,
  DashboardTrendDay,
} from "./types";

const MS_PER_DAY = 86_400_000;
const TREND_DAYS = 14;
const EXCEPTION_LIMIT = 5;
const PO_LIMIT = 5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function stringValue(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function datePart(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const parsed = Date.parse(value);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  return new Date(parsed).toISOString().slice(0, 10);
}

function sumCents(rows: DashboardMetricsRow[]): number {
  return rows.reduce(
    (total, row) => total + (row.totalCents ?? 0),
    0,
  );
}

export function buildDashboardSummary(
  rows: DashboardMetricsRow[],
): DashboardSummary {
  const decisions = rows.filter(
    (
      row,
    ): row is DashboardMetricsRow & {
      decision: DashboardDecisionStatus;
    } => row.status === "completed" && row.decision !== null,
  );
  const approvedRows = decisions.filter(
    (row) => row.decision === "auto_approved",
  );
  const reviewRows = decisions.filter(
    (row) => row.decision === "needs_review",
  );
  const rejectedRows = decisions.filter(
    (row) => row.decision === "rejected",
  );
  const usdDecisions = decisions.filter(
    (row) => row.currency === "USD",
  );
  const usdApproved = approvedRows.filter(
    (row) => row.currency === "USD",
  );

  return {
    runsProcessed: decisions.length,
    approved: approvedRows.length,
    review: reviewRows.length,
    rejected: rejectedRows.length,
    exceptions: reviewRows.length + rejectedRows.length,
    processing: rows.filter(
      (row) =>
        row.status === "queued" || row.status === "processing",
    ).length,
    failed: rows.filter((row) => row.status === "failed").length,
    autoApprovedRate:
      decisions.length > 0
        ? approvedRows.length / decisions.length
        : null,
    valueProcessedCents: sumCents(usdDecisions),
    approvedValueCents: sumCents(usdApproved),
  };
}

export function buildDecisionTrend(
  rows: DashboardMetricsRow[],
): DashboardTrend {
  const decisions = rows.filter(
    (
      row,
    ): row is DashboardMetricsRow & {
      decision: DashboardDecisionStatus;
    } => row.status === "completed" && row.decision !== null,
  );
  const dated = decisions.flatMap((row) => {
    const date =
      datePart(row.completedAt) ?? datePart(row.createdAt);

    if (date === null) {
      return [];
    }

    return [{ date, decision: row.decision }];
  });

  if (dated.length === 0) {
    return {
      days: [],
      startDate: null,
      endDate: null,
      totals: {
        approved: 0,
        review: 0,
        rejected: 0,
        total: 0,
      },
    };
  }

  const endDate = dated.reduce(
    (latest, item) =>
      item.date > latest ? item.date : latest,
    dated[0]!.date,
  );
  const endMs = Date.parse(`${endDate}T00:00:00.000Z`);
  const startMs = endMs - (TREND_DAYS - 1) * MS_PER_DAY;
  const startDate = new Date(startMs)
    .toISOString()
    .slice(0, 10);
  const counts = new Map<
    string,
    { approved: number; review: number; rejected: number }
  >();

  for (const item of dated) {
    if (item.date < startDate || item.date > endDate) {
      continue;
    }

    const current = counts.get(item.date) ?? {
      approved: 0,
      review: 0,
      rejected: 0,
    };

    if (item.decision === "auto_approved") {
      current.approved += 1;
    } else if (item.decision === "needs_review") {
      current.review += 1;
    } else {
      current.rejected += 1;
    }

    counts.set(item.date, current);
  }

  const days: DashboardTrendDay[] = [];

  for (let index = 0; index < TREND_DAYS; index += 1) {
    const date = new Date(startMs + index * MS_PER_DAY)
      .toISOString()
      .slice(0, 10);
    const count = counts.get(date) ?? {
      approved: 0,
      review: 0,
      rejected: 0,
    };

    days.push({
      date,
      label: formatTrendLabel(date),
      approved: count.approved,
      review: count.review,
      rejected: count.rejected,
      total: count.approved + count.review + count.rejected,
    });
  }

  const totals = days.reduce(
    (accumulator, day) => ({
      approved: accumulator.approved + day.approved,
      review: accumulator.review + day.review,
      rejected: accumulator.rejected + day.rejected,
      total: accumulator.total + day.total,
    }),
    { approved: 0, review: 0, rejected: 0, total: 0 },
  );

  return {
    days,
    startDate,
    endDate,
    totals,
  };
}

function extractReasonCodes(value: unknown): {
  codes: string[];
  count: number;
} {
  const unique: string[] = [];
  const seen = new Set<string>();

  if (Array.isArray(value)) {
    for (const item of value) {
      if (!isRecord(item)) {
        continue;
      }

      const code = stringValue(item.code);

      if (code === null || seen.has(code)) {
        continue;
      }

      seen.add(code);
      unique.push(code);
    }
  }

  return {
    codes: unique.slice(0, 2),
    count: unique.length,
  };
}

export function buildExceptionItems(
  rows: DashboardExceptionRow[],
): DashboardException[] {
  return [...rows]
    .filter(
      (row) =>
        row.decision === "needs_review" ||
        row.decision === "rejected",
    )
    .sort((left, right) => {
      const rank = (decision: "needs_review" | "rejected") =>
        decision === "needs_review" ? 0 : 1;

      return (
        rank(left.decision) - rank(right.decision) ||
        right.createdAt.localeCompare(left.createdAt) ||
        left.id.localeCompare(right.id)
      );
    })
    .slice(0, EXCEPTION_LIMIT)
    .map((row) => {
      const reasonCodes = extractReasonCodes(row.reasonsJson);

      return {
        id: row.id,
        invoiceNumber: row.invoiceNumber,
        fileName: row.fileName,
        vendorName: row.vendorName,
        totalCents: row.totalCents,
        currency: row.currency,
        decision: row.decision,
        reasonCodes: reasonCodes.codes,
        reasonCodeCount: reasonCodes.count,
        createdAt: row.createdAt,
      };
    });
}

export function buildPoUtilization(
  rows: DashboardPoRow[],
): DashboardPoUtilization[] {
  return rows
    .filter((row) => row.status === "open")
    .map((row) => {
      const totalCents = Math.max(0, Math.round(row.totalCents));
      const billedCents = Math.max(0, Math.round(row.billedCents));
      const utilization =
        totalCents > 0 ? billedCents / totalCents : null;

      return {
        id: row.id,
        poNumber: row.poNumber,
        vendorName: row.vendorName,
        totalCents,
        billedCents,
        remainingCents: totalCents - billedCents,
        utilizationPct:
          utilization === null
            ? null
            : Math.round(utilization * 1000) / 10,
        currency: row.currency,
      };
    })
    .sort((left, right) => {
      if (
        left.utilizationPct === null &&
        right.utilizationPct === null
      ) {
        return left.poNumber.localeCompare(right.poNumber);
      }

      if (left.utilizationPct === null) {
        return 1;
      }

      if (right.utilizationPct === null) {
        return -1;
      }

      return (
        right.utilizationPct - left.utilizationPct ||
        left.poNumber.localeCompare(right.poNumber)
      );
    })
    .slice(0, PO_LIMIT);
}
