import {
  CircleCheck,
  CircleX,
  ListChecks,
  MinusCircle,
  TriangleAlert,
} from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import type { ReportCheck } from "@/lib/report/types";
import { cn } from "@/lib/utils";

import { ReportEmpty, ReportSection } from "./report-section";

const STATUS_LABELS: Record<ReportCheck["status"], string> = {
  pass: "Pass",
  warning: "Warning",
  fail: "Fail",
  skipped: "Skipped",
};

const STATUS_CLASSES: Record<ReportCheck["status"], string> = {
  pass: "text-approved",
  warning: "text-review",
  fail: "text-rejected",
  skipped: "text-muted-foreground",
};

function StatusIcon({ status }: { status: ReportCheck["status"] }) {
  const className = "size-4 shrink-0";

  switch (status) {
    case "pass":
      return (
        <CircleCheck
          className={cn(className, "text-approved")}
          aria-hidden="true"
        />
      );
    case "warning":
      return (
        <TriangleAlert
          className={cn(className, "text-review")}
          aria-hidden="true"
        />
      );
    case "fail":
      return (
        <CircleX
          className={cn(className, "text-rejected")}
          aria-hidden="true"
        />
      );
    default:
      return (
        <MinusCircle
          className={cn(className, "text-muted-foreground/70")}
          aria-hidden="true"
        />
      );
  }
}

export function CheckLedger({ checks }: { checks: ReportCheck[] }) {
  const counts = {
    pass: checks.filter((check) => check.status === "pass").length,
    warning: checks.filter((check) => check.status === "warning").length,
    fail: checks.filter((check) => check.status === "fail").length,
    skipped: checks.filter((check) => check.status === "skipped").length,
  };

  return (
    <ReportSection
      id="checks"
      title="Check ledger"
      description="Deterministic validation checks recorded when this invoice was processed. The decision is made by the rules engine, not by the model."
      icon={ListChecks}
    >
      {checks.length === 0 ? (
        <ReportEmpty>
          The check ledger was not recorded for this run.
        </ReportEmpty>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <StatusBadge variant="approved">
              Passed {counts.pass}
            </StatusBadge>
            <StatusBadge variant="review">
              Warnings {counts.warning}
            </StatusBadge>
            <StatusBadge variant="rejected">
              Failed {counts.fail}
            </StatusBadge>
            <StatusBadge variant="neutral">
              Skipped {counts.skipped}
            </StatusBadge>
          </div>

          <ul className="divide-y divide-border/80">
            {checks.map((check, index) => (
              <li
                key={`${check.code}-${index}`}
                className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <StatusIcon status={check.status} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <p className="text-body-medium font-medium text-foreground">
                      {check.label}
                    </p>
                    <span
                      className={cn(
                        "text-micro",
                        STATUS_CLASSES[check.status],
                      )}
                    >
                      {STATUS_LABELS[check.status]}
                    </span>
                  </div>
                  <p className="text-small text-foreground">
                    {check.message}
                  </p>
                  {check.evidence ? (
                    <p className="text-small break-words text-muted-foreground">
                      <span className="font-medium">Evidence:</span>{" "}
                      {check.evidence}
                    </p>
                  ) : null}
                  {check.details.length > 0 ? (
                    <dl className="mt-2 grid gap-x-4 gap-y-1 text-micro sm:grid-cols-[160px_1fr]">
                      {check.details.map((detail) => (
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
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ReportSection>
  );
}
