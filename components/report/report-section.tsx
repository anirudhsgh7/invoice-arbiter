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
  icon: Icon,
  actions,
  children,
  className,
}: ReportSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "overflow-hidden rounded-[10px] border border-border bg-card shadow-card",
        className,
      )}
    >
      <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          {Icon ? (
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Icon className="size-4" aria-hidden="true" />
            </span>
          ) : null}
          <div className="min-w-0 space-y-0.5">
            <h2
              id={headingId}
              className="text-h3 font-semibold text-foreground"
            >
              {title}
            </h2>
            {description ? (
              <p className="text-small text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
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
    <p className="rounded-lg border border-border bg-muted/20 px-3 py-3 text-small text-muted-foreground">
      {children}
    </p>
  );
}
