"use client";

import type { RefObject } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CircleAlert,
  CircleCheck,
  RotateCcw,
} from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { describeRunError } from "@/lib/run/error-copy";
import {
  decisionLabel,
  decisionTone,
  formatCents,
  formatConfidence,
  formatDuration,
} from "@/lib/run/format";
import type { RunResultData } from "@/lib/run/types";
import { cn } from "@/lib/utils";

type DecisionCardProps = {
  decision: RunResultData;
  runId: string | null;
  sourceLabel: string | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onRetry: () => void;
  onReset: () => void;
};

const TONE_BAR = {
  approved: "bg-approved-dot",
  review: "bg-review-dot",
  rejected: "bg-rejected-dot",
} as const;

export function DecisionCard({
  decision,
  runId,
  sourceLabel,
  headingRef,
  onRetry,
  onReset,
}: DecisionCardProps) {
  const tone = decisionTone(decision.decision);
  const confidence = formatConfidence(decision.confidence);
  const invoice = decision.invoice;
  const vendor = decision.vendor;
  const po = decision.purchaseOrder;
  const needsHuman =
    decision.decision === "needs_review" ||
    decision.decision === "rejected";
  const processingIssue = decision.reasons.find(
    (reason) => reason.code === "PROCESSING_ERROR",
  );
  const processingCopy = processingIssue
    ? describeRunError(processingIssue.evidence ?? null, {
        message: processingIssue.message,
        retryable: false,
      })
    : null;

  return (
    <section
      aria-labelledby="decision-heading"
      className="overflow-hidden rounded-[10px] border border-border bg-card shadow-card"
    >
      <div className={cn("h-1 w-full", TONE_BAR[tone])} />
      <div className="space-y-5 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant={tone}>
                {decisionLabel(decision.decision)}
              </StatusBadge>
              {sourceLabel ? (
                <span className="truncate text-micro text-muted-foreground">
                  {sourceLabel}
                </span>
              ) : null}
            </div>
            <h2
              id="decision-heading"
              ref={headingRef}
              tabIndex={-1}
              className="text-h2 font-semibold text-foreground outline-none"
            >
              {decisionLabel(decision.decision)}
            </h2>
            {needsHuman ? (
              <p className="text-small text-muted-foreground">
                No payment action will be taken from this decision.
              </p>
            ) : null}
          </div>

          <div className="shrink-0 rounded-lg bg-muted/60 px-3 py-2 text-right">
            <p className="text-micro text-muted-foreground">
              Confidence
            </p>
            <p className="font-mono text-h3 tabular-nums text-foreground">
              {confidence.percent}
            </p>
            <p className="font-mono text-micro text-muted-foreground">
              {confidence.exact}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <SummaryItem
            label="Invoice"
            value={invoice?.number ?? "—"}
          />
          <SummaryItem
            label="Total"
            value={formatCents(
              invoice?.totalCents ?? null,
              invoice?.currency ?? "USD",
            )}
          />
          <SummaryItem label="Vendor" value={vendor?.name ?? "—"} />
          <SummaryItem
            label="Purchase order"
            value={po?.poNumber ?? "No PO matched"}
          />
        </div>

        <div className="space-y-2">
          <h3 className="text-body-medium font-medium text-foreground">
            Why
          </h3>
          <ul className="space-y-2">
            {decision.reasons.map((reason, index) => {
              const passed = reason.code === "ALL_CHECKS_PASSED";
              const Icon = passed ? CircleCheck : CircleAlert;
              const iconClass = passed
                ? "text-approved"
                : decision.decision === "rejected"
                  ? "text-rejected"
                  : "text-review";

              return (
                <li
                  key={`${reason.code}-${index}`}
                  className="flex items-start gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2"
                >
                  <Icon
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      iconClass,
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-mono text-micro text-muted-foreground">
                      {reason.code}
                    </p>
                    <p className="text-small text-foreground">
                      {reason.message}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {processingIssue && processingCopy ? (
          <div
            role="alert"
            className="rounded-lg border border-review-border bg-review-bg px-4 py-3"
          >
            <p className="text-micro font-medium tracking-[0.04em] text-review uppercase">
              Processing issue
            </p>
            <p className="mt-1 text-body-medium font-medium text-foreground">
              {processingCopy.title}
            </p>
            {processingIssue.evidence ? (
              <p className="mt-0.5 font-mono text-micro text-muted-foreground">
                {processingIssue.evidence}
              </p>
            ) : null}
            <p className="mt-1 text-small text-foreground">
              {processingCopy.guidance}
            </p>
            <p className="mt-1 text-micro text-muted-foreground">
              No payment action was taken. The invoice was routed to
              review.
            </p>
            {processingCopy.retryable ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={onRetry}
                  className="gap-1.5"
                >
                  <RotateCcw
                    className="size-3.5"
                    aria-hidden="true"
                  />
                  Try again
                </Button>
                <span className="text-micro text-muted-foreground">
                  A retry creates a new run. Duplicate checks still
                  apply.
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="rounded-lg border border-info-border bg-info-bg px-4 py-3">
          <p className="text-micro font-medium tracking-[0.04em] text-info uppercase">
            Next action
          </p>
          <p className="mt-1 text-body-medium text-foreground">
            {decision.nextAction}
          </p>
        </div>

        <p className="text-small text-muted-foreground">
          {decision.rationale}
        </p>

        {decision.duplicate ? (
          <div className="rounded-lg border border-border bg-muted/20 px-4 py-3">
            <p className="text-body-medium font-medium text-foreground">
              Duplicate submission
            </p>
            <p className="mt-1 text-small text-muted-foreground">
              {decision.duplicate.originalInvoiceNumber
                ? `This invoice was already submitted as ${decision.duplicate.originalInvoiceNumber}.`
                : "This file was already submitted."}
              {decision.duplicate.originalFileName
                ? ` Original file: ${decision.duplicate.originalFileName}.`
                : ""}
            </p>
            {decision.duplicate.originalRunId ? (
              <Button
                asChild
                size="sm"
                variant="outline"
                className="mt-2"
              >
                <Link
                  href={`/runs/${decision.duplicate.originalRunId}`}
                >
                  View original run
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3 border-t border-border pt-4 text-micro sm:grid-cols-4">
          <AuditItem label="Model" value={decision.model ?? "—"} />
          <AuditItem
            label="Prompt"
            value={decision.promptVersion ?? "—"}
          />
          <AuditItem
            label="Rules"
            value={`v${decision.rulesVersion}`}
          />
          <AuditItem
            label="Duration"
            value={formatDuration(decision.durationMs)}
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            className="gap-2"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Run another
          </Button>
          {runId ? (
            <Button asChild className="gap-2">
              <Link href={`/runs/${runId}`}>
                View full report
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button disabled className="gap-2">
              View full report
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

function SummaryItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border px-3 py-2">
      <p className="text-micro text-muted-foreground">{label}</p>
      <p className="mt-0.5 truncate text-body-medium font-medium text-foreground">
        {value}
      </p>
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
      <p className="mt-0.5 truncate font-mono text-foreground" title={value}>
        {value}
      </p>
    </div>
  );
}
