import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type KpiTone = "neutral" | "approved" | "review" | "info";

const TONE_CLASSES: Record<KpiTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  approved: "bg-approved-bg text-approved",
  review: "bg-review-bg text-review",
  info: "bg-info-bg text-info",
};

export function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "neutral",
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone?: KpiTone;
}) {
  return (
    <Card className="gap-0 rounded-[10px] border border-border bg-card p-5 shadow-card ring-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="min-h-9 text-small font-medium text-muted-foreground">
            {label}
          </p>
          <p className="mt-3 text-display tabular-nums text-foreground">
            {value}
          </p>
        </div>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            TONE_CLASSES[tone],
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-1 text-micro text-muted-foreground">
        {detail}
      </p>
    </Card>
  );
}
