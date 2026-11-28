import {
  CircleCheck,
  CircleX,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import {
  vendorStatusBadge,
  vendorStatusPolicy,
} from "@/lib/procurement/format";
import type { VendorStatus } from "@/lib/procurement/types";
import { cn } from "@/lib/utils";

type Tone = "approved" | "review" | "rejected";

const TONE_CONFIG: Record<
  Tone,
  {
    icon: LucideIcon;
    surface: string;
    iconClass: string;
    labelClass: string;
  }
> = {
  approved: {
    icon: CircleCheck,
    surface: "border-approved-border bg-approved-bg",
    iconClass: "text-approved",
    labelClass: "text-approved",
  },
  review: {
    icon: TriangleAlert,
    surface: "border-review-border bg-review-bg",
    iconClass: "text-review",
    labelClass: "text-review",
  },
  rejected: {
    icon: CircleX,
    surface: "border-rejected-border bg-rejected-bg",
    iconClass: "text-rejected",
    labelClass: "text-rejected",
  },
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
  const config = TONE_CONFIG[tone];
  const Icon = config.icon;
  const badge = vendorStatusBadge(status);

  return (
    <section
      aria-labelledby="vendor-status-heading"
      className={cn(
        "rounded-[10px] border px-5 py-4",
        config.surface,
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-card",
            config.iconClass,
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-1">
          <p
            className={cn(
              "text-micro font-medium tracking-[0.04em] uppercase",
              config.labelClass,
            )}
          >
            Vendor status · {badge.label}
          </p>
          <h2
            id="vendor-status-heading"
            className="text-h3 font-semibold text-foreground"
          >
            {HEADINGS[status]}
          </h2>
          <p className="text-small text-foreground">
            {vendorStatusPolicy(status)}
          </p>
        </div>
      </div>
    </section>
  );
}
