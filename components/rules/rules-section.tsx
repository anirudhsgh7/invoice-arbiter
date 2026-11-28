import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function RulesSection({
  id,
  title,
  description,
  icon: Icon,
  children,
  className,
}: {
  id: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        "overflow-hidden rounded-[10px] border border-border bg-card shadow-card",
        className,
      )}
    >
      <div className="flex items-start gap-3 border-b border-border px-5 py-4">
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
      <div className="space-y-4 p-5">{children}</div>
    </section>
  );
}
