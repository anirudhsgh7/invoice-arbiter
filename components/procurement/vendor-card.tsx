import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import {
  vendorHref,
  vendorStatusBadge,
} from "@/lib/procurement/format";
import type { VendorListRow } from "@/lib/procurement/types";
import { formatCents, formatInteger } from "@/lib/run/format";

export function VendorCard({ vendor }: { vendor: VendorListRow }) {
  const status = vendorStatusBadge(vendor.status);

  return (
    <Link
      href={vendorHref(vendor.id)}
      aria-label={`Open vendor ${vendor.name}`}
      className="block rounded-[10px] border border-border bg-card p-4 shadow-card transition-colors hover:border-border-strong hover:bg-muted/20 focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-body-medium font-semibold text-foreground">
          {vendor.name}
        </p>
        <StatusBadge variant={status.variant}>
          {status.label}
        </StatusBadge>
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {vendor.aliases.length === 0 ? (
          <span className="text-micro text-muted-foreground">
            No aliases
          </span>
        ) : (
          vendor.aliases.map((alias) => (
            <span
              key={alias}
              className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] leading-4 text-muted-foreground"
            >
              {alias}
            </span>
          ))
        )}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-small">
        <div>
          <dt className="text-micro text-muted-foreground">Tax ID</dt>
          <dd className="truncate font-mono text-foreground">
            {vendor.taxId ?? "—"}
          </dd>
        </div>
        <div>
          <dt className="text-micro text-muted-foreground">
            Country
          </dt>
          <dd className="font-mono text-foreground">
            {vendor.country ?? "—"}
          </dd>
        </div>
        <div>
          <dt className="text-micro text-muted-foreground">POs</dt>
          <dd className="font-mono text-foreground">
            {formatInteger(vendor.openPoCount)} open ·{" "}
            {formatInteger(vendor.poCount)} total
          </dd>
        </div>
        <div>
          <dt className="text-micro text-muted-foreground">
            Approved spend
          </dt>
          <dd className="font-mono text-foreground">
            {formatCents(vendor.approvedSpendCents, "USD")}
          </dd>
        </div>
        <div>
          <dt className="text-micro text-muted-foreground">Runs</dt>
          <dd className="font-mono text-foreground">
            {formatInteger(vendor.approvedCount)} approved ·{" "}
            {formatInteger(vendor.reviewCount)} review ·{" "}
            {formatInteger(vendor.rejectedCount)} rejected
          </dd>
        </div>
        <div>
          <dt className="text-micro text-muted-foreground">
            Exceptions
          </dt>
          <dd className="font-mono text-foreground">
            {formatInteger(vendor.exceptions)}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center justify-end gap-1 text-micro font-medium text-primary">
        View vendor
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
      </div>
    </Link>
  );
}
