import type { VendorSummary as VendorSummaryData } from "@/lib/procurement/types";
import { formatCents, formatInteger } from "@/lib/run/format";

import { ProcurementSection } from "./procurement-section";

function Stat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-micro text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-mono text-body-medium tabular-nums text-foreground">
        {value}
      </dd>
    </div>
  );
}

export function VendorSummary({
  summary,
}: {
  summary: VendorSummaryData;
}) {
  return (
    <ProcurementSection
      id="vendor-summary"
      title="Vendor summary"
      description="Activity across purchase orders and runs."
    >
      <dl className="grid grid-cols-2 gap-4 border-y border-border/80 py-4 sm:grid-cols-4">
        <Stat
          label="POs"
          value={`${formatInteger(summary.openPoCount)} open · ${formatInteger(summary.poCount)} total`}
        />
        <Stat
          label="Runs"
          value={formatInteger(summary.runCount)}
        />
        <Stat
          label="Approved spend"
          value={formatCents(summary.approvedSpendCents, "USD")}
        />
        <Stat
          label="Exceptions"
          value={formatInteger(summary.exceptions)}
        />
      </dl>
      <p className="mt-2 text-micro text-muted-foreground">
        {formatInteger(summary.approvedCount)} approved ·{" "}
        {formatInteger(summary.reviewCount)} review ·{" "}
        {formatInteger(summary.rejectedCount)} rejected · USD approved
        spend.
      </p>
    </ProcurementSection>
  );
}
