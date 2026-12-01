import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

export type StatusVariant =
  | "approved"
  | "review"
  | "rejected"
  | "info"
  | "neutral";

const statusBadgeVariants = cva(
  "inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full border px-2 text-[11px] leading-none font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        approved: "border-approved-border bg-approved-bg text-approved",
        review: "border-review-border bg-review-bg text-review",
        rejected: "border-rejected-border bg-rejected-bg text-rejected",
        info: "border-info-border bg-info-bg text-info",
        neutral: "border-neutral-border bg-neutral-bg text-neutral",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

const dotVariants: Record<StatusVariant, string> = {
  approved: "bg-approved-dot",
  review: "bg-review-dot",
  rejected: "bg-rejected-dot",
  info: "bg-info-dot",
  neutral: "bg-neutral-dot",
};

type StatusBadgeProps = {
  variant?: StatusVariant;
  children: React.ReactNode;
  className?: string;
};

export function StatusBadge({
  variant = "neutral",
  children,
  className,
}: StatusBadgeProps) {
  return (
    <span className={cn(statusBadgeVariants({ variant }), className)}>
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", dotVariants[variant])}
      />
      {children}
    </span>
  );
}
