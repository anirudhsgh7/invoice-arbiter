import type { ReactNode } from "react";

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
      className={cn("gap-0 py-0", className)}
    >
      <CardHeader className="items-start gap-3 border-b border-border/80 px-5 py-4">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle>
            <h2
              id={headingId}
              className="text-[15px] leading-5 font-semibold text-foreground"
            >
              {title}
            </h2>
          </CardTitle>
          {description ? (
            <CardDescription className="text-[12px] leading-4 text-muted-foreground">
              {description}
            </CardDescription>
          ) : null}
        </div>
        {actions ? (
          <CardAction className={actionsClassName}>{actions}</CardAction>
        ) : null}
      </CardHeader>
      <CardContent className={cn("px-5 py-4", contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
}
