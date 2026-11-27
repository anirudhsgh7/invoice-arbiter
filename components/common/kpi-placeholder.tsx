import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";

type KpiPlaceholderProps = {
  label: string;
  icon: LucideIcon;
};

export function KpiPlaceholder({ label, icon: Icon }: KpiPlaceholderProps) {
  return (
    <Card className="gap-0 rounded-[10px] border border-border bg-card p-5 shadow-card ring-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="min-h-9 text-small font-medium text-muted-foreground">
            {label}
          </p>
          <p
            className="mt-3 text-display tabular-nums text-foreground/20"
            aria-label="No data yet"
          >
            &mdash;
          </p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground/70">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-1 text-micro text-muted-foreground/70">
        Awaiting first run
      </p>
    </Card>
  );
}
