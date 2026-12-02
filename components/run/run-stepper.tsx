"use client";

import { useEffect, useState } from "react";
import {
  Circle,
  CircleCheck,
  CircleX,
  ChevronDown,
  LoaderCircle,
  MinusCircle,
} from "lucide-react";

import {
  STAGE_LABELS,
  decisionLabel,
  formatCents,
  formatConfidence,
  formatDuration,
  formatEventTime,
  formatInteger,
  shortHash,
} from "@/lib/run/format";
import {
  PIPELINE_STAGES,
  type StageState,
  type StageStatus,
} from "@/lib/run/types";
import { cn } from "@/lib/utils";

type RunStepperProps = {
  stages: Record<(typeof PIPELINE_STAGES)[number], StageState>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0
    ? value
    : null;
}

function numberValue(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : null;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function stageSummary(
  stage: (typeof PIPELINE_STAGES)[number],
  state: StageState,
): string {
  const data = isRecord(state.data) ? state.data : null;

  if (!data) {
    return state.status === "skipped" ? "Not reached" : "Not started";
  }

  if (stage === "intake") {
    return stringValue(data.fileName) ?? "Invoice accepted";
  }

  if (stage === "read") {
    const method = data.method === "vision" ? "Vision" : "Text";
    const pages = numberValue(data.pageCount);
    return pages === null
      ? method
      : `${method} · ${pages} page${pages === 1 ? "" : "s"}`;
  }

  if (stage === "extract") {
    const invoiceNumber =
      stringValue(data.invoiceNumber) ?? "No invoice number";
    return `${invoiceNumber} · ${formatCents(numberValue(data.totalCents))}`;
  }

  if (stage === "validate") {
    const issues = stringArray(data.issues);
    return issues.length === 0
      ? "No issues"
      : `${issues.length} issue${issues.length === 1 ? "" : "s"}`;
  }

  if (stage === "match") {
    const vendor = isRecord(data.vendor) ? data.vendor : null;
    const po = isRecord(data.purchaseOrder)
      ? data.purchaseOrder
      : null;

    if (vendor && po) {
      return `${stringValue(vendor.name) ?? "Vendor"} · ${
        stringValue(po.poNumber) ?? "PO"
      }`;
    }

    return vendor
      ? (stringValue(vendor.name) ?? "Vendor matched")
      : "No vendor match";
  }

  if (stage === "decide") {
    const decision =
      data.decision === "auto_approved" ||
      data.decision === "needs_review" ||
      data.decision === "rejected"
        ? decisionLabel(data.decision)
        : "Decision recorded";
    const confidence = numberValue(data.confidence);

    return confidence === null
      ? decision
      : `${decision} · ${formatConfidence(confidence).percent}`;
  }

  return stringValue(data.completedAt)
    ? `Recorded ${formatEventTime(String(data.completedAt))}`
    : "Run recorded";
}

function stageDetails(
  stage: (typeof PIPELINE_STAGES)[number],
  state: StageState,
): Array<{ label: string; value: string }> {
  const data = isRecord(state.data) ? state.data : null;
  const details: Array<{ label: string; value: string }> = [];

  if (!data) {
    return details;
  }

  if (stage === "intake") {
    const source = stringValue(data.source);
    const fileName = stringValue(data.fileName);
    const size = numberValue(data.sizeBytes);
    const hash = stringValue(data.sha256);

    if (source) details.push({ label: "Source", value: source });
    if (fileName) details.push({ label: "File", value: fileName });
    if (size !== null) {
      details.push({
        label: "Size",
        value: `${formatInteger(size)} bytes`,
      });
    }
    if (hash) {
      details.push({
        label: "SHA-256",
        value: shortHash(hash),
      });
    }
  }

  if (stage === "read") {
    const method = stringValue(data.method);
    const pages = numberValue(data.pageCount);
    const text = numberValue(data.visibleTextLength);
    const image = numberValue(data.imageCoverage);
    const warnings = stringArray(data.warnings);

    if (method) details.push({ label: "Method", value: method });
    if (pages !== null) {
      details.push({ label: "Pages", value: String(pages) });
    }
    if (text !== null) {
      details.push({
        label: "Visible text",
        value: `${formatInteger(text)} chars`,
      });
    }
    if (image !== null) {
      details.push({
        label: "Image coverage",
        value: `${Math.round(image * 100)}%`,
      });
    }
    if (warnings.length > 0) {
      details.push({
        label: "Warnings",
        value: warnings.join(" · "),
      });
    }
  }

  if (stage === "extract") {
    const model = stringValue(data.model);
    const documentType = stringValue(data.documentType);
    const invoiceNumber = stringValue(data.invoiceNumber);
    const total = numberValue(data.totalCents);
    const confidence = numberValue(data.confidence);
    const attempts = numberValue(data.attempts);
    const usage = isRecord(data.usage) ? data.usage : null;
    const tokens = usage ? numberValue(usage.totalTokens) : null;

    if (model) details.push({ label: "Model", value: model });
    if (documentType) {
      details.push({ label: "Document", value: documentType });
    }
    if (invoiceNumber) {
      details.push({ label: "Invoice", value: invoiceNumber });
    }
    if (total !== null) {
      details.push({ label: "Total", value: formatCents(total) });
    }
    if (confidence !== null) {
      details.push({
        label: "Confidence",
        value: formatConfidence(confidence).exact,
      });
    }
    if (attempts !== null) {
      details.push({ label: "Attempts", value: String(attempts) });
    }
    if (tokens !== null) {
      details.push({
        label: "Tokens",
        value: formatInteger(tokens),
      });
    }
  }

  if (stage === "validate") {
    const quality = numberValue(data.extractionQuality);
    const coverage = numberValue(data.coverage);
    const issues = stringArray(data.issues);

    if (quality !== null) {
      details.push({
        label: "Extraction quality",
        value: formatConfidence(quality).exact,
      });
    }
    if (coverage !== null) {
      details.push({
        label: "Coverage",
        value: `${Math.round(coverage * 100)}%`,
      });
    }
    details.push({
      label: "Issues",
      value: issues.length > 0 ? issues.join(" · ") : "None",
    });
  }

  if (stage === "match") {
    const vendor = isRecord(data.vendor) ? data.vendor : null;
    const po = isRecord(data.purchaseOrder)
      ? data.purchaseOrder
      : null;
    const duplicate = isRecord(data.duplicate)
      ? data.duplicate
      : null;
    const issues = stringArray(data.issues);

    if (vendor) {
      details.push({
        label: "Vendor",
        value: [
          stringValue(vendor.name),
          stringValue(vendor.status),
        ]
          .filter(Boolean)
          .join(" · ") || "Matched",
      });
    }
    if (po) {
      details.push({
        label: "PO",
        value: [
          stringValue(po.poNumber),
          numberValue(po.remainingCents) !== null
            ? `${formatCents(numberValue(po.remainingCents))} remaining`
            : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Matched",
      });
    }
    if (duplicate) {
      details.push({
        label: "Duplicate",
        value:
          duplicate.found === true
            ? `${stringValue(duplicate.type) ?? "match"} · ${
                stringValue(duplicate.originalRunId) ?? "original"
              }`
            : "None",
      });
    }
    details.push({
      label: "Issues",
      value: issues.length > 0 ? issues.join(" · ") : "None",
    });
  }

  if (stage === "decide") {
    const decision =
      data.decision === "auto_approved" ||
      data.decision === "needs_review" ||
      data.decision === "rejected"
        ? decisionLabel(data.decision)
        : "Recorded";
    const confidence = numberValue(data.confidence);
    const reasonCodes = stringArray(data.reasonCodes);
    const nextAction = stringValue(data.nextAction);

    details.push({ label: "Decision", value: decision });
    if (confidence !== null) {
      details.push({
        label: "Confidence",
        value: formatConfidence(confidence).exact,
      });
    }
    details.push({
      label: "Reasons",
      value: reasonCodes.length > 0 ? reasonCodes.join(" · ") : "—",
    });
    if (nextAction) {
      details.push({ label: "Next action", value: nextAction });
    }
  }

  if (stage === "record") {
    const decision =
      data.decision === "auto_approved" ||
      data.decision === "needs_review" ||
      data.decision === "rejected"
        ? decisionLabel(data.decision)
        : "Recorded";
    const completedAt = stringValue(data.completedAt);

    details.push({ label: "Decision", value: decision });
    if (completedAt) {
      details.push({
        label: "Completed",
        value: `${formatEventTime(completedAt)} UTC`,
      });
    }
  }

  if (state.status === "failed") {
    const code = stringValue(data.code);
    const retryable = data.retryable;

    if (code) details.push({ label: "Error code", value: code });
    if (typeof retryable === "boolean") {
      details.push({
        label: "Retryable",
        value: retryable ? "Yes" : "No",
      });
    }
  }

  return details;
}

function StageIcon({ status }: { status: StageStatus }) {
  const className = "size-4";

  switch (status) {
    case "active":
      return (
        <LoaderCircle
          className={cn(
            className,
            "animate-spin text-info motion-reduce:animate-none",
          )}
          aria-hidden="true"
        />
      );
    case "complete":
      return (
        <CircleCheck
          className={cn(className, "text-approved")}
          aria-hidden="true"
        />
      );
    case "failed":
      return (
        <CircleX
          className={cn(className, "text-rejected")}
          aria-hidden="true"
        />
      );
    case "skipped":
      return (
        <MinusCircle
          className={cn(className, "text-muted-foreground/60")}
          aria-hidden="true"
        />
      );
    default:
      return (
        <Circle
          className={cn(className, "text-muted-foreground/60")}
          aria-hidden="true"
        />
      );
  }
}

function statusLabel(status: StageStatus): string {
  switch (status) {
    case "active":
      return "Running…";
    case "complete":
      return "Complete";
    case "failed":
      return "Failed";
    case "skipped":
      return "Skipped";
    default:
      return "Waiting";
  }
}

export function RunStepper({ stages }: RunStepperProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [now, setNow] = useState(0);
  const hasActive = PIPELINE_STAGES.some(
    (stage) => stages[stage].status === "active",
  );

  useEffect(() => {
    if (!hasActive) {
      return;
    }

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 500);

    return () => window.clearInterval(timer);
  }, [hasActive]);

  function toggle(stage: string) {
    setExpanded((current) => {
      const next = new Set(current);

      if (next.has(stage)) {
        next.delete(stage);
      } else {
        next.add(stage);
      }

      return next;
    });
  }

  return (
    <ol className="space-y-1" aria-label="Pipeline stages">
      {PIPELINE_STAGES.map((stage, index) => {
        const state = stages[stage];
        const last = index === PIPELINE_STAGES.length - 1;
        const details = stageDetails(stage, state);
        const expandable = details.length > 0;
        const isExpanded = expanded.has(stage);
        const active = state.status === "active";
        const elapsedMs =
          active && state.startedAt && now > 0
            ? Math.max(0, now - Date.parse(state.startedAt))
            : null;
        const duration =
          state.durationMs !== null
            ? formatDuration(state.durationMs)
            : elapsedMs !== null
              ? formatDuration(elapsedMs)
              : null;
        const detailsId = `stage-details-${stage}`;

        return (
          <li key={stage} className="relative pl-8">
            {!last ? (
              <span
                aria-hidden="true"
                className="absolute top-8 bottom-0 left-[15px] w-px bg-border"
              />
            ) : null}
            <span className="absolute top-0.5 left-0 z-10 flex size-8 items-center justify-center rounded-full bg-card">
              <StageIcon status={state.status} />
            </span>

            <button
              type="button"
              disabled={!expandable}
              aria-current={active ? "step" : undefined}
              aria-expanded={expandable ? isExpanded : undefined}
              aria-controls={expandable ? detailsId : undefined}
              onClick={() => {
                if (expandable) {
                  toggle(stage);
                }
              }}
              className={cn(
                "flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-default",
                active && "bg-accent/50",
                expandable && "hover:bg-muted/40",
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-body-medium font-medium text-foreground">
                    {STAGE_LABELS[stage]}
                  </span>
                  <span className="text-micro text-muted-foreground">
                    {stageSummary(stage, state)}
                  </span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 pt-0.5">
                <span
                  className={cn(
                    "text-micro",
                    active
                      ? "text-info"
                      : state.status === "complete"
                        ? "text-approved"
                        : state.status === "failed"
                          ? "text-rejected"
                          : "text-muted-foreground",
                  )}
                >
                  {duration ?? statusLabel(state.status)}
                </span>
                {expandable ? (
                  <ChevronDown
                    className={cn(
                      "size-4 text-muted-foreground transition-transform motion-reduce:transition-none",
                      isExpanded && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                ) : null}
              </span>
            </button>

            {expandable && isExpanded ? (
              <div
                id={detailsId}
                className="mt-1 ml-2 border-l border-border py-1 pl-4"
              >
                <dl className="grid gap-x-4 gap-y-1.5 text-small sm:grid-cols-[140px_1fr]">
                  {details.map((detail) => (
                    <div
                      key={`${detail.label}-${detail.value}`}
                      className="contents"
                    >
                      <dt className="text-muted-foreground">
                        {detail.label}
                      </dt>
                      <dd className="break-words text-foreground">
                        {detail.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
