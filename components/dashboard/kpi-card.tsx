import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type KpiTone = "neutral" | "approved" | "review" | "info";

const TONE_BAR: Record<KpiTone, string> = {
  neutral: "bg-border-strong",
  approved: "bg-approved-dot",
  review: "bg-review-dot",
  info: "bg-info-dot",
};

const TONE_ICON: Record<KpiTone, string> = {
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
  detail: ReactNode;
  icon: LucideIcon;
  tone?: KpiTone;
}) {
  return (
    <Card className="relative gap-0 overflow-hidden py-0 shadow-none">
      <span
        aria-hidden="true"
        className={cn("absolute inset-x-0 top-0 h-1", TONE_BAR[tone])}
      />
      <CardHeader className="grid-cols-[1fr_auto] items-start gap-3 px-5 pt-5 pb-0">
        <CardTitle className="!text-[13px] font-medium text-muted-foreground">
          {label}
        </CardTitle>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            TONE_ICON[tone],
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-5 pt-3 pb-5">
        <p className="font-heading text-[2rem] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums">
          {value}
        </p>
        <p className="text-small leading-5 text-muted-foreground">
          {detail}
        </p>
      </CardContent>
    </Card>
  );
}
