import Link from "next/link";
import { ClipboardList } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import {
  purchaseOrderHref,
  purchaseOrderStatusBadge,
} from "@/lib/procurement/format";
import { formatCents } from "@/lib/run/format";
import {
  formatScore,
  formatUtcDate,
  formatYesNo,
} from "@/lib/report/format";
import type {
  ReportMatchingOptions,
  ReportPoCandidate,
  ReportPoPosition,
  ReportPurchaseOrder,
  ReportReason,
  ReportRun,
} from "@/lib/report/types";
import {
  formatQuantityMilli,
  parseQuantityToMilli,
} from "@/lib/validation/normalize";

import { ReportEmpty, ReportSection } from "./report-section";

function formatQuantity(value: string): string {
  const milli = parseQuantityToMilli(value);

  return milli !== null ? (formatQuantityMilli(milli) ?? value) : value;
}

function MoneyRow({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border py-2 last:border-b-0">
      <dt className="text-small text-muted-foreground">{label}</dt>
      <dd
        className={
          emphasis
            ? "font-mono text-body-medium font-semibold text-foreground"
            : "font-mono text-small text-foreground"
        }
      >
        {value}
      </dd>
    </div>
  );
}

function PoLinesDetail({
  purchaseOrder,
}: {
  purchaseOrder: ReportPurchaseOrder;
}) {
  if (purchaseOrder.lineItems.length === 0) {
    return null;
  }

  return (
    <details className="mt-4 rounded-lg border border-border px-4 py-3">
      <summary className="cursor-pointer rounded-sm text-body-medium font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none">
        PO line items ({purchaseOrder.lineItems.length})
      </summary>
      <ul className="mt-2 space-y-2 text-small">
        {purchaseOrder.lineItems.map((line) => (
          <li
            key={line.id}
            className="break-words border-b border-border pb-2 last:border-b-0 last:pb-0"
          >
            <p className="text-foreground">
              <span className="font-mono text-micro text-muted-foreground">
                {line.lineNumber}.
              </span>{" "}
              {line.description}
            </p>
            <p className="mt-0.5 font-mono text-micro text-muted-foreground">
              {formatQuantity(line.quantity)} ×{" "}
              {formatCents(
                line.unitPriceCents,
                purchaseOrder.currency,
              )}{" "}
              ={" "}
              {formatCents(line.amountCents, purchaseOrder.currency)}
            </p>
          </li>
        ))}
      </ul>
    </details>
  );
}

function positionCallout(
  position: ReportPoPosition | null,
  purchaseOrder: ReportPurchaseOrder,
): { tone: "approved" | "review" | "neutral"; text: string } {
  if (position === null || position.source === "none") {
    return {
      tone: "neutral",
      text: "PO balance detail was not recorded for this run.",
    };
  }

  if (position.source === "current") {
    return {
      tone: "neutral",
      text: "The decision-time balance was not recorded for this run. The current PO position is shown.",
    };
  }

  if (position.withinTolerance === true) {
    return {
      tone: "approved",
      text: "The invoice is within the remaining PO balance and tolerance.",
    };
  }

  if (position.withinTolerance === false) {
    const overRemaining =
      position.overRemainingCents !== null
        ? formatCents(
            position.overRemainingCents,
            purchaseOrder.currency,
          )
        : null;
    const overTolerance =
      position.overToleranceCents !== null
        ? formatCents(
            position.overToleranceCents,
            purchaseOrder.currency,
          )
        : null;

    if (overRemaining !== null && overTolerance !== null) {
      return {
        tone: "review",
        text: `This invoice exceeds the remaining PO balance by ${overRemaining}; ${overTolerance} is beyond the allowed tolerance.`,
      };
    }

    return {
      tone: "review",
      text: "The invoice is outside the recorded PO balance or tolerance.",
    };
  }

  return {
    tone: "neutral",
    text: "The tolerance position was not recorded for this run.",
  };
}

function CandidateCard({
  candidate,
}: {
  candidate: ReportPoCandidate;
}) {
  const scores = [
    candidate.amountScore !== null
      ? `amount ${formatScore(candidate.amountScore)}`
      : null,
    candidate.dateScore !== null
      ? `date ${formatScore(candidate.dateScore)}`
      : null,
    candidate.lineScore !== null
      ? `lines ${formatScore(candidate.lineScore)}`
      : null,
  ].filter((value): value is string => value !== null);

  const status = purchaseOrderStatusBadge(candidate.status);

  return (
    <li className="rounded-lg border border-border px-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={purchaseOrderHref(candidate.poId)}
          className="font-mono text-body-medium text-foreground hover:text-primary hover:underline"
        >
          {candidate.poNumber}
        </Link>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-micro">
        <div>
          <dt className="text-muted-foreground">Score</dt>
          <dd className="font-mono text-foreground">
            {formatScore(candidate.score)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Remaining</dt>
          <dd className="font-mono text-foreground">
            {formatCents(candidate.remainingCents, candidate.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Over remaining</dt>
          <dd className="font-mono text-foreground">
            {formatCents(
              candidate.overRemainingCents,
              candidate.currency,
            )}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Within tolerance</dt>
          <dd className="text-foreground">
            {formatYesNo(candidate.withinTolerance)}
          </dd>
        </div>
      </dl>
      {scores.length > 0 ? (
        <p className="mt-2 font-mono text-micro text-muted-foreground">
          {scores.join(" · ")}
        </p>
      ) : null}
    </li>
  );
}

function CandidateThresholds({
  candidates,
  options,
}: {
  candidates: ReportPoCandidate[];
  options: ReportMatchingOptions | null;
}) {
  const top = candidates[0];
  const runnerUp = candidates[1];
  const margin =
    top && runnerUp ? top.score - runnerUp.score : null;

  return (
    <dl className="mt-3 space-y-1 rounded-lg border border-border bg-muted/20 px-3 py-2 text-micro">
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-muted-foreground">Required score</dt>
        <dd className="font-mono text-foreground">
          {options?.poInferenceMinScore !== null &&
          options?.poInferenceMinScore !== undefined
            ? formatScore(options.poInferenceMinScore)
            : "Not recorded"}
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-muted-foreground">Required margin</dt>
        <dd className="font-mono text-foreground">
          {options?.poInferenceMinMargin !== null &&
          options?.poInferenceMinMargin !== undefined
            ? formatScore(options.poInferenceMinMargin)
            : "Not recorded"}
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-muted-foreground">Top-two margin</dt>
        <dd className="font-mono text-foreground">
          {formatScore(margin)}
        </dd>
      </div>
      {margin !== null ? (
        <p className="pt-1 text-muted-foreground">
          Derived from the recorded candidate scores.
        </p>
      ) : null}
    </dl>
  );
}

export function InvoicePoComparison({
  run,
  purchaseOrder,
  poPosition,
  candidates,
  matchingOptions,
  reasons,
}: {
  run: ReportRun;
  purchaseOrder: ReportPurchaseOrder | null;
  poPosition: ReportPoPosition | null;
  candidates: ReportPoCandidate[];
  matchingOptions: ReportMatchingOptions | null;
  reasons: ReportReason[];
}) {
  if (purchaseOrder === null) {
    const ambiguous = reasons.some(
      (reason) => reason.code === "PO_AMBIGUOUS",
    );

    return (
      <ReportSection
        id="po"
        title="Invoice vs PO"
        description="Purchase order context recorded with the decision."
        icon={ClipboardList}
      >
        {run.status !== "completed" ? (
          <ReportEmpty>
            Matching did not complete for this run.
          </ReportEmpty>
        ) : candidates.length > 0 ? (
          <div className="space-y-3">
            <p className="text-small text-foreground">
              {ambiguous
                ? "No purchase order was selected. The engine refused to guess when the top candidates were too close."
                : "No purchase order was selected."}
            </p>
            <ul className="space-y-2">
              {candidates.map((candidate) => (
                <CandidateCard
                  key={candidate.poId}
                  candidate={candidate}
                />
              ))}
            </ul>
            <CandidateThresholds
              candidates={candidates}
              options={matchingOptions}
            />
          </div>
        ) : (
          <ReportEmpty>
            No open purchase order candidates were found for this vendor
            and invoice.
          </ReportEmpty>
        )}
      </ReportSection>
    );
  }

  const currency = purchaseOrder.currency;
  const callout = positionCallout(poPosition, purchaseOrder);
  const poStatus = purchaseOrderStatusBadge(purchaseOrder.status);
  const currentDiffers =
    poPosition !== null &&
    poPosition.source === "decision" &&
    poPosition.currentBilledCents !== null &&
    (poPosition.currentBilledCents !== poPosition.billedCents ||
      poPosition.currentRemainingCents !== poPosition.remainingCents);

  return (
    <ReportSection
      id="po"
      title="Invoice vs PO"
      description="Purchase order context recorded with the decision."
      icon={ClipboardList}
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={purchaseOrderHref(purchaseOrder.id)}
            className="font-mono text-body-medium text-foreground hover:text-primary hover:underline"
          >
            {purchaseOrder.poNumber}
          </Link>
          <StatusBadge variant={poStatus.variant}>
            {poStatus.label}
          </StatusBadge>
        </div>
        <p className="text-small text-muted-foreground">
          {purchaseOrder.description ?? "No description recorded"}
        </p>
        <p className="text-micro text-muted-foreground">
          Issued {formatUtcDate(purchaseOrder.issuedAt)}
        </p>
      </div>

      <dl className="mt-4">
        <MoneyRow
          label="PO total"
          value={formatCents(purchaseOrder.totalCents, currency)}
        />
        {poPosition !== null ? (
          <>
            <MoneyRow
              label={
                poPosition.source === "decision"
                  ? "Billed at decision"
                  : "Current billed"
              }
              value={formatCents(
                poPosition.billedCents,
                currency,
              )}
            />
            <MoneyRow
              label={
                poPosition.source === "decision"
                  ? "Remaining at decision"
                  : "Current remaining"
              }
              value={formatCents(
                poPosition.remainingCents,
                currency,
              )}
            />
            {poPosition.toleranceCents !== null ? (
              <MoneyRow
                label="Tolerance"
                value={formatCents(
                  poPosition.toleranceCents,
                  currency,
                )}
              />
            ) : null}
            <MoneyRow
              label="Invoice total"
              value={formatCents(run.totalCents, run.currency)}
              emphasis
            />
            {poPosition.overRemainingCents !== null ? (
              <MoneyRow
                label="Over remaining"
                value={formatCents(
                  poPosition.overRemainingCents,
                  currency,
                )}
              />
            ) : null}
            {poPosition.overToleranceCents !== null ? (
              <MoneyRow
                label="Beyond tolerance"
                value={formatCents(
                  poPosition.overToleranceCents,
                  currency,
                )}
              />
            ) : null}
            <MoneyRow
              label="Within tolerance"
              value={formatYesNo(poPosition.withinTolerance)}
            />
          </>
        ) : (
          <MoneyRow
            label="Invoice total"
            value={formatCents(run.totalCents, run.currency)}
            emphasis
          />
        )}
      </dl>

      <div
        className={
          callout.tone === "approved"
            ? "mt-4 rounded-lg border border-approved-border bg-approved-bg px-3 py-2 text-small text-foreground"
            : callout.tone === "review"
              ? "mt-4 rounded-lg border border-review-border bg-review-bg px-3 py-2 text-small text-foreground"
              : "mt-4 rounded-lg border border-border bg-muted/20 px-3 py-2 text-small text-muted-foreground"
        }
      >
        {callout.text}
      </div>

      {currentDiffers ? (
        <p className="mt-2 text-micro text-muted-foreground">
          Current position:{" "}
          {formatCents(poPosition.currentBilledCents, currency)}{" "}
          billed ·{" "}
          {formatCents(
            poPosition.currentRemainingCents,
            currency,
          )}{" "}
          remaining.
        </p>
      ) : null}

      {run.currency !== null &&
      purchaseOrder.currency !== run.currency ? (
        <p className="mt-2 text-micro text-review">
          Invoice currency {run.currency} differs from PO currency{" "}
          {purchaseOrder.currency}.
        </p>
      ) : null}

      <PoLinesDetail purchaseOrder={purchaseOrder} />
    </ReportSection>
  );
}
