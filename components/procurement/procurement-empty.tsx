import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function ProcurementEmpty({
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
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border-strong bg-muted/20 px-6 py-8 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-card text-muted-foreground shadow-card">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="space-y-1">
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
