import Link from "next/link";
import {
  CircleCheck,
  CircleX,
  FileWarning,
  TriangleAlert,
} from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import {
  purchaseOrderHref,
  vendorHref,
} from "@/lib/procurement/format";
import {
  formatCents,
  formatConfidence,
  formatDuration,
} from "@/lib/run/format";
import { formatUtcDateTime } from "@/lib/report/format";
import type {
  ReportReason,
  ReportTone,
  RunReport,
} from "@/lib/report/types";
import { cn } from "@/lib/utils";

type BannerTone = ReportTone | "info" | "neutral";

const TONE_BAR: Record<BannerTone, string> = {
  approved: "bg-approved-dot",
  review: "bg-review-dot",
  rejected: "bg-rejected-dot",
  info: "bg-info-dot",
  neutral: "bg-neutral-dot",
};

const NEXT_ACTION_STYLES: Record<BannerTone, string> = {
  approved: "border-approved-border bg-approved-bg",
  review: "border-review-border bg-review-bg",
  rejected: "border-rejected-border bg-rejected-bg",
  info: "border-info-border bg-info-bg",
  neutral: "border-border bg-muted/20",
};

const NEXT_ACTION_LABEL: Record<BannerTone, string> = {
  approved: "text-approved",
  review: "text-review",
  rejected: "text-rejected",
  info: "text-info",
  neutral: "text-muted-foreground",
};

function bannerTone(report: RunReport): BannerTone {
  if (report.decision) {
    return report.decision.tone;
  }

  switch (report.run.status) {
    case "failed":
      return "rejected";
    case "processing":
      return "info";
    case "completed":
      return "review";
    default:
      return "neutral";
  }
}

function bannerHeading(report: RunReport): string {
  if (report.decision) {
    return report.decision.label;
  }

  switch (report.run.status) {
    case "failed":
      return "Processing failed";
    case "processing":
      return "Processing";
    case "completed":
      return "No decision recorded";
    default:
      return "Queued";
  }
}

function bannerBadgeVariant(
  tone: BannerTone,
): "approved" | "review" | "rejected" | "info" | "neutral" {
  return tone;
}

function bannerStateNote(report: RunReport): string | null {
  if (report.decision) {
    return report.decision.status === "needs_review" ||
      report.decision.status === "rejected"
      ? "No payment action was taken from this decision."
      : null;
  }

  switch (report.run.status) {
    case "processing":
      return "This run has not finished. No decision is recorded yet.";
    case "failed":
      return "The pipeline failed before recording a decision.";
    case "completed":
      return "The run is marked completed, but no decision was recorded.";
    default:
      return "This run is queued and has not started.";
  }
}

function ReasonRow({ reason }: { reason: ReportReason }) {
  const passed =
    reason.code === "ALL_CHECKS_PASSED" || reason.impact === "none";
  const rejected = reason.impact === "reject";
  const Icon = passed
    ? CircleCheck
    : rejected
      ? CircleX
      : TriangleAlert;
  const iconClass = passed
    ? "text-approved"
    : rejected
      ? "text-rejected"
      : "text-review";

  return (
    <li className="flex items-start gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2">
      <Icon
        className={cn("mt-0.5 size-4 shrink-0", iconClass)}
        aria-hidden="true"
      />
      <div className="min-w-0 space-y-0.5">
        <p className="font-mono text-micro text-muted-foreground">
          {reason.code}
        </p>
        <p className="text-small text-foreground">{reason.message}</p>
        {reason.evidence ? (
          <p className="text-micro break-words text-muted-foreground">
            Evidence: {reason.evidence}
          </p>
        ) : null}
      </div>
    </li>
  );
}

function SummaryItem({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href?: string;
}) {
  const valueClass =
    "mt-0.5 block truncate text-body-medium font-medium text-foreground";

  return (
    <div className="min-w-0 rounded-lg border border-border px-3 py-2">
      <p className="text-micro text-muted-foreground">{label}</p>
      {href ? (
        <Link
          href={href}
          className={`${valueClass} hover:text-primary hover:underline`}
          title={value}
        >
          {value}
        </Link>
      ) : (
        <p className={valueClass} title={value}>
          {value}
        </p>
      )}
    </div>
  );
}

function AuditItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-muted-foreground">{label}</p>
      <p
        className="mt-0.5 truncate font-mono text-foreground"
        title={value}
      >
        {value}
      </p>
    </div>
  );
}

export function DecisionBanner({ report }: { report: RunReport }) {
  const tone = bannerTone(report);
  const decision = report.decision;
  const confidence = decision?.confidence ?? null;
  const formattedConfidence =
    confidence !== null ? formatConfidence(confidence) : null;
  const vendorName =
    report.vendor?.name ?? report.run.vendorNameRaw ?? "—";
  const stateNote = bannerStateNote(report);

  return (
    <section
      aria-labelledby="decision-heading"
      className="overflow-hidden rounded-[10px] border border-border bg-card shadow-card"
    >
      <div className={cn("h-1 w-full", TONE_BAR[tone])} />
      <div className="space-y-5 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant={bannerBadgeVariant(tone)}>
                {bannerHeading(report)}
              </StatusBadge>
              <StatusBadge
                variant={
                  report.provenance === "live" ? "info" : "neutral"
                }
              >
                {report.provenance === "live"
                  ? "Live pipeline run"
                  : "Seeded demo history"}
              </StatusBadge>
              <span className="text-micro text-muted-foreground">
                {report.run.source === "sample"
                  ? "Sample inbox"
                  : "PDF upload"}
              </span>
            </div>

            <h2
              id="decision-heading"
              className="text-h2 font-semibold text-foreground"
            >
              {bannerHeading(report)}
            </h2>
            <p className="text-small text-muted-foreground">
              {vendorName} ·{" "}
              {report.run.invoiceNumber ?? "No invoice number"} ·{" "}
              {formatUtcDateTime(report.run.createdAt)}
            </p>
            <p className="break-all font-mono text-micro text-muted-foreground">
              Run {report.run.id}
            </p>
          </div>

          <div className="shrink-0 rounded-lg bg-muted/60 px-4 py-3 text-right">
            <p className="text-micro text-muted-foreground">
              Confidence
            </p>
            <p className="font-mono text-h3 tabular-nums text-foreground">
              {formattedConfidence?.percent ?? "—"}
            </p>
            <p className="font-mono text-micro text-muted-foreground">
              {formattedConfidence?.exact ?? "No decision"}
            </p>
          </div>
        </div>

        {decision?.rationale ? (
          <p className="text-body text-foreground">
            {decision.rationale}
          </p>
        ) : (
          <p className="text-small text-muted-foreground">
            {report.run.status === "failed"
              ? "No rationale was recorded because the pipeline failed."
              : "No rationale was recorded for this run."}
          </p>
        )}

        {stateNote ? (
          <p className="text-small text-muted-foreground">
            {stateNote}
          </p>
        ) : null}

        {report.run.failureReason ? (
          <div
            className={cn(
              "rounded-lg border px-4 py-3",
              report.run.status === "failed"
                ? "border-rejected-border bg-rejected-bg"
                : "border-review-border bg-review-bg",
            )}
          >
            <p
              className={cn(
                "flex items-center gap-2 text-micro font-medium tracking-[0.04em] uppercase",
                report.run.status === "failed"
                  ? "text-rejected"
                  : "text-review",
              )}
            >
              <FileWarning className="size-3.5" aria-hidden="true" />
              {report.run.status === "failed"
                ? "Failure reason"
                : "Processing detail"}
            </p>
            <p className="mt-1 text-small break-words text-foreground">
              {report.run.failureReason}
            </p>
            {report.run.status !== "failed" ? (
              <p className="mt-1 text-micro text-muted-foreground">
                No payment action was taken. The invoice was routed to
                review.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryItem
            label="Invoice"
            value={report.run.invoiceNumber ?? "—"}
          />
          <SummaryItem
            label="Vendor"
            value={vendorName}
            href={
              report.vendor
                ? vendorHref(report.vendor.id)
                : undefined
            }
          />
          <SummaryItem
            label="Purchase order"
            value={report.purchaseOrder?.poNumber ?? "No PO matched"}
            href={
              report.purchaseOrder
                ? purchaseOrderHref(report.purchaseOrder.id)
                : undefined
            }
          />
          <SummaryItem
            label="Total"
            value={formatCents(
              report.run.totalCents,
              report.run.currency,
            )}
          />
        </div>

        {decision ? (
          <div className="space-y-2">
            <h3 className="text-body-medium font-medium text-foreground">
              Decision reasons
            </h3>
            {decision.reasons.length > 0 ? (
              <ul className="space-y-2">
                {decision.reasons.map((reason, index) => (
                  <ReasonRow
                    key={`${reason.code}-${index}`}
                    reason={reason}
                  />
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border border-border bg-muted/20 px-3 py-2 text-small text-muted-foreground">
                Reason detail was not recorded for this run.
              </p>
            )}
          </div>
        ) : null}

        {decision?.nextAction ? (
          <div
            className={cn(
              "rounded-lg border px-4 py-3",
              NEXT_ACTION_STYLES[tone],
            )}
          >
            <p
              className={cn(
                "text-micro font-medium tracking-[0.04em] uppercase",
                NEXT_ACTION_LABEL[tone],
              )}
            >
              Next action
            </p>
            <p className="mt-1 text-body-medium text-foreground">
              {decision.nextAction}
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 border-t border-border pt-4 text-micro sm:grid-cols-4">
          <AuditItem
            label="Model"
            value={report.run.model ?? "—"}
          />
          <AuditItem
            label="Prompt"
            value={report.run.promptVersion ?? "—"}
          />
          <AuditItem
            label="Rules"
            value={
              report.run.rulesVersion !== null
                ? `v${report.run.rulesVersion}`
                : "—"
            }
          />
          <AuditItem
            label="Duration"
            value={formatDuration(report.run.durationMs)}
          />
        </div>
      </div>
    </section>
  );
}
