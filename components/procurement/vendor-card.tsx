import Link from "next/link";

import { StatusBadge } from "@/components/common/status-badge";
import {
  vendorHref,
  vendorMetadataLine,
  vendorStatusBadge,
} from "@/lib/procurement/format";
import type { VendorListRow } from "@/lib/procurement/types";
import { formatCompactCents, formatInteger } from "@/lib/run/format";

function countLabel(
  count: number,
  singular: string,
  plural: string,
): string {
  return `${formatInteger(count)} ${count === 1 ? singular : plural}`;
}

export function VendorCard({ vendor }: { vendor: VendorListRow }) {
  const status = vendorStatusBadge(vendor.status);
  const metadata = vendorMetadataLine(vendor);
  const approvedSpend = formatCompactCents(
    vendor.approvedSpendCents,
    "USD",
  );
  const poLabel = `${formatInteger(vendor.openPoCount)} / ${formatInteger(vendor.poCount)}`;
  const poTitle = `${formatInteger(vendor.openPoCount)} open of ${formatInteger(vendor.poCount)} total`;
  const runsLabel = countLabel(vendor.runCount, "run", "runs");
  const exceptionsLabel =
    vendor.exceptions > 0
      ? countLabel(vendor.exceptions, "exception", "exceptions")
      : null;

  return (
    <Link
      href={vendorHref(vendor.id)}
      className="group flex h-full flex-col rounded-[10px] border border-border bg-card p-4 shadow-card transition-colors hover:border-money-green focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <span className="sr-only">Open vendor </span>
      <div className="flex items-start justify-between gap-3">
        <p
          className="min-w-0 truncate text-body-medium font-semibold text-foreground"
          title={vendor.name}
        >
          {vendor.name}
        </p>
        <StatusBadge
          variant={status.variant}
          className="shrink-0"
        >
          {status.label}
        </StatusBadge>
      </div>

      <p
        className="mt-1 truncate text-small text-muted-foreground"
        title={metadata}
      >
        {metadata}
      </p>

      <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-border pt-3">
        <div className="min-w-0">
          <dt className="text-micro text-muted-foreground">
            Approved spend
          </dt>
          <dd
            className="mt-0.5 truncate font-mono text-small text-foreground tabular-nums"
            title={approvedSpend}
          >
            {approvedSpend}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-micro text-muted-foreground">POs</dt>
          <dd
            className="mt-0.5 font-mono text-small text-foreground tabular-nums"
            title={poTitle}
          >
            {poLabel}
            <span className="sr-only"> ({poTitle})</span>
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-micro text-muted-foreground">Runs</dt>
          <dd className="mt-0.5 font-mono text-small text-foreground tabular-nums">
            {runsLabel}
            {exceptionsLabel ? (
              <span className="mt-0.5 flex w-fit items-center rounded bg-review-bg px-1.5 py-0.5 text-[10px] leading-4 font-medium text-review">
                {exceptionsLabel}
              </span>
            ) : null}
          </dd>
        </div>
      </dl>
    </Link>
  );
}
