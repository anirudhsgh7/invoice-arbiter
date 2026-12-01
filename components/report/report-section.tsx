import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type ReportSectionProps = {
  id: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function ReportSection({
  id,
  title,
  description,
  actions,
  children,
  className,
}: ReportSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card",
        className,
      )}
    >
      <div className="flex flex-col gap-3 border-b border-border/80 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-0.5">
          <h2
            id={headingId}
            className="text-[15px] leading-5 font-semibold text-foreground"
          >
            {title}
          </h2>
          {description ? (
            <p className="text-[12px] leading-4 text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">
            {actions}
          </div>
        ) : null}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function ReportEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg bg-surface-inset px-3 py-3 text-small text-muted-foreground">
      {children}
    </p>
  );
}
