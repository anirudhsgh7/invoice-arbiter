import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <Card
      className={cn(
        "flex min-h-[280px] flex-col items-center justify-center gap-4 px-6 py-12 text-center",
        className,
      )}
    >
      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
      <div className="space-y-1.5">
        <h2 className="text-h3 text-foreground">{title}</h2>
        <p className="mx-auto max-w-md text-small text-muted-foreground">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </Card>
  );
}
