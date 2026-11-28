import Link from "next/link";
import { ArrowUpRight, Building2 } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import {
  vendorHref,
  vendorStatusBadge,
} from "@/lib/procurement/format";
import type { ProcurementVendor } from "@/lib/procurement/types";

import { ProcurementSection } from "./procurement-section";

function MetaRow({
  label,
  children,
  mono = false,
}: {
  label: string;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="border-b border-border py-2 last:border-b-0">
      <dt className="text-micro text-muted-foreground">{label}</dt>
      <dd
        className={
          mono
            ? "mt-0.5 font-mono text-small break-words text-foreground"
            : "mt-0.5 text-small break-words text-foreground"
        }
      >
        {children}
      </dd>
    </div>
  );
}

export function VendorIdentity({
  vendor,
  showLink = false,
  title = "Vendor identity",
}: {
  vendor: ProcurementVendor;
  showLink?: boolean;
  title?: string;
}) {
  const status = vendorStatusBadge(vendor.status);

  return (
    <ProcurementSection
      id="vendor-identity"
      title={title}
      icon={Building2}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge variant={status.variant}>
            {status.label}
          </StatusBadge>
          {showLink ? (
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="gap-1"
            >
              <Link href={vendorHref(vendor.id)}>
                View vendor
                <ArrowUpRight
                  className="size-3.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          ) : null}
        </div>
      }
    >
      <dl>
        <MetaRow label="Legal name">{vendor.name}</MetaRow>
        <MetaRow label="Normalized name" mono>
          {vendor.normalizedName}
        </MetaRow>
        <MetaRow label="Aliases">
          {vendor.aliases.length === 0 ? (
            <span className="text-muted-foreground">
              No aliases
            </span>
          ) : (
            <span className="flex flex-wrap gap-1">
              {vendor.aliases.map((alias) => (
                <span
                  key={alias}
                  className="rounded bg-muted px-1.5 py-0.5 font-mono text-micro text-muted-foreground"
                >
                  {alias}
                </span>
              ))}
            </span>
          )}
        </MetaRow>
        <MetaRow label="Tax ID" mono>
          {vendor.taxId ?? "—"}
        </MetaRow>
        <MetaRow label="Country" mono>
          {vendor.country ?? "—"}
        </MetaRow>
      </dl>
    </ProcurementSection>
  );
}
