import Link from "next/link";
import { CopyX } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { decisionLabel } from "@/lib/run/format";
import { formatUtcDateTime } from "@/lib/report/format";
import type { ReportDuplicate } from "@/lib/report/types";

import { ReportSection } from "./report-section";

function duplicateDescription(
  type: ReportDuplicate["type"],
): string {
  switch (type) {
    case "file_hash":
      return "This file was already submitted as an earlier run.";
    case "invoice_number":
      return "This invoice number was already submitted for this vendor.";
    default:
      return "A duplicate was recorded, but its type was not recorded.";
  }
}

function MetaRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border py-2 last:border-b-0">
      <dt className="text-micro text-muted-foreground">{label}</dt>
      <dd className="text-small break-words text-foreground">
        {children}
      </dd>
    </div>
  );
}

export function DuplicateCard({
  duplicate,
}: {
  duplicate: ReportDuplicate;
}) {
  return (
    <ReportSection
      id="duplicate"
      title="Duplicate submission"
      description="This run was flagged as a duplicate of an earlier submission."
      icon={CopyX}
    >
      <p className="text-small text-foreground">
        {duplicateDescription(duplicate.type)}
      </p>

      {duplicate.available ? (
        <>
          <dl className="mt-3">
            <MetaRow label="Original invoice">
              {duplicate.invoiceNumber ?? "—"}
            </MetaRow>
            <MetaRow label="Original file">
              {duplicate.fileName ?? "—"}
            </MetaRow>
            <MetaRow label="Original decision">
              {duplicate.decision ? (
                <StatusBadge
                  variant={
                    duplicate.decision === "auto_approved"
                      ? "approved"
                      : duplicate.decision === "needs_review"
                        ? "review"
                        : "rejected"
                  }
                >
                  {decisionLabel(duplicate.decision)}
                </StatusBadge>
              ) : (
                "—"
              )}
            </MetaRow>
            <MetaRow label="Created">
              {formatUtcDateTime(duplicate.createdAt)}
            </MetaRow>
          </dl>
          {duplicate.runId ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="mt-3"
            >
              <Link href={`/runs/${duplicate.runId}`}>
                View original run
              </Link>
            </Button>
          ) : null}
        </>
      ) : (
        <div className="mt-3 rounded-lg border border-border bg-muted/20 px-3 py-2 text-small text-muted-foreground">
          {duplicate.runId
            ? "The original run is no longer available."
            : "The original run link was not recorded."}
        </div>
      )}
    </ReportSection>
  );
}
