import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function DashboardEmpty({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border-strong bg-muted/10 px-6 py-10 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-card text-muted-foreground shadow-card ring-1 ring-border">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-body-medium font-medium text-foreground">
          {title}
        </p>
        <p className="mx-auto max-w-md text-small text-muted-foreground">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
