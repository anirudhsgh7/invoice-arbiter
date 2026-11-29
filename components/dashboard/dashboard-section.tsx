import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type DashboardSectionProps = {
  id: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  actionsClassName?: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
};

export function DashboardSection({
  id,
  title,
  description,
  icon: Icon,
  actions,
  actionsClassName,
  children,
  className,
  contentClassName,
}: DashboardSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <Card
      id={id}
      aria-labelledby={headingId}
      className={cn("gap-0 py-0 shadow-none", className)}
    >
      <CardHeader className="items-start gap-3 border-b px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          {Icon ? (
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Icon className="size-4" aria-hidden="true" />
            </span>
          ) : null}
          <div className="flex min-w-0 flex-col gap-1">
            <CardTitle>
              <h2
                id={headingId}
                className="text-h3 font-semibold text-foreground"
              >
                {title}
              </h2>
            </CardTitle>
            {description ? (
              <CardDescription className="text-small">
                {description}
              </CardDescription>
            ) : null}
          </div>
        </div>
        {actions ? (
          <CardAction className={actionsClassName}>
            {actions}
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className={cn("px-5 py-5", contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
}
