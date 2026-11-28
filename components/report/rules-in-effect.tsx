import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import {
  formatRuleDays,
  formatRuleMargin,
  formatRuleMoney,
  formatRulePercent,
  formatRuleSource,
} from "@/lib/rules/format";
import { formatUtcDateTime } from "@/lib/report/format";
import type { RunReport } from "@/lib/report/types";

import { ReportEmpty, ReportSection } from "./report-section";

function RuleRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border py-1.5 last:border-b-0">
      <dt className="text-small text-muted-foreground">{label}</dt>
      <dd className="text-right font-mono text-small text-foreground">
        {value}
      </dd>
    </div>
  );
}

export function RulesInEffect({ report }: { report: RunReport }) {
  const version = report.audit.rulesVersion;
  const snapshot = report.audit.rulesSnapshot;

  return (
    <ReportSection
      id="rules"
      title="Rules in effect"
      description="Tolerances and thresholds recorded for this run."
      icon={SlidersHorizontal}
      actions={
        version !== null ? (
          <StatusBadge variant="info">Rules v{version}</StatusBadge>
        ) : null
      }
    >
      {snapshot === null ? (
        <div className="space-y-2">
          <ReportEmpty>
            The exact rules snapshot was not recorded for this run.
          </ReportEmpty>
          {version !== null ? (
            <p className="text-micro text-muted-foreground">
              Recorded rules version: v{version}.
            </p>
          ) : null}
          <Link
            href="/rules"
            className="inline-block text-small font-medium text-primary hover:underline"
          >
            View current rules
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-micro text-muted-foreground">
            <span className="font-medium text-foreground">
              {formatRuleSource(snapshot.source)}
            </span>
            {snapshot.savedAt !== null ? (
              <span>· {formatUtcDateTime(snapshot.savedAt)}</span>
            ) : null}
          </div>

          <dl>
            <RuleRow
              label="PO amount tolerance"
              value={`${formatRulePercent(snapshot.settings.poAmountTolerancePct)} · min ${formatRuleMoney(snapshot.settings.poAmountToleranceMinCents)}`}
            />
            <RuleRow
              label="Line price tolerance"
              value={formatRulePercent(
                snapshot.settings.linePriceTolerancePct,
              )}
            />
            <RuleRow
              label="Arithmetic tolerance"
              value={formatRuleMoney(
                snapshot.settings.arithmeticToleranceCents,
              )}
            />
            <RuleRow
              label="Auto-approve confidence"
              value={formatRulePercent(
                snapshot.settings.autoApproveMinConfidence,
              )}
            />
            <RuleRow
              label="Duplicate window"
              value={formatRuleDays(
                snapshot.settings.duplicateWindowDays,
              )}
            />
          </dl>

          <details className="rounded-lg border border-border px-3 py-2">
            <summary className="cursor-pointer rounded-sm text-small font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none">
              Advanced matching thresholds
            </summary>
            <dl className="mt-2">
              <RuleRow
                label="Vendor match minimum"
                value={formatRulePercent(
                  snapshot.settings.vendorMatchMinScore,
                )}
              />
              <RuleRow
                label="Vendor ambiguity margin"
                value={formatRuleMargin(
                  snapshot.settings.vendorAmbiguityMargin,
                )}
              />
              <RuleRow
                label="PO inference minimum"
                value={formatRulePercent(
                  snapshot.settings.poInferenceMinScore,
                )}
              />
              <RuleRow
                label="PO inference margin"
                value={formatRuleMargin(
                  snapshot.settings.poInferenceMinMargin,
                )}
              />
            </dl>
          </details>

          <p className="text-micro text-muted-foreground">
            Recorded when the run was created. Later rule changes do
            not affect this run.
          </p>
        </div>
      )}
    </ReportSection>
  );
}
