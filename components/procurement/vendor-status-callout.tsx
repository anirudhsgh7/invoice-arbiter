import {
  vendorStatusBadge,
  vendorStatusPolicy,
} from "@/lib/procurement/format";
import type { VendorStatus } from "@/lib/procurement/types";
import { cn } from "@/lib/utils";

type Tone = "approved" | "review" | "rejected";

const TONE_SURFACE: Record<Tone, string> = {
  approved: "bg-approved-bg",
  review: "bg-review-bg",
  rejected: "bg-rejected-bg",
};

const TONE_LABEL: Record<Tone, string> = {
  approved: "text-approved",
  review: "text-review",
  rejected: "text-rejected",
};

const HEADINGS: Record<VendorStatus, string> = {
  approved: "Approved vendor",
  pending: "Vendor pending onboarding",
  blocked: "Vendor blocked",
};

export function VendorStatusCallout({
  status,
}: {
  status: VendorStatus;
}) {
  const tone: Tone =
    status === "approved"
      ? "approved"
      : status === "pending"
        ? "review"
        : "rejected";
  const badge = vendorStatusBadge(status);

  return (
    <section
      aria-labelledby="vendor-status-heading"
      className={cn("rounded-xl px-5 py-4", TONE_SURFACE[tone])}
    >
      <div className="min-w-0 space-y-1">
        <p
          className={cn(
            "text-micro font-medium tracking-[0.04em] uppercase",
            TONE_LABEL[tone],
          )}
        >
          Vendor status · {badge.label}
        </p>
        <h2
          id="vendor-status-heading"
          className="text-h3 text-foreground"
        >
          {HEADINGS[status]}
        </h2>
        <p className="max-w-[70ch] text-small text-foreground">
          {vendorStatusPolicy(status)}
        </p>
      </div>
    </section>
  );
}
