import { Scale } from "lucide-react";

import { cn } from "@/lib/utils";

type AppLogoProps = {
  className?: string;
  compact?: boolean;
  tone?: "light" | "dark";
};

export function AppLogo({
  className,
  compact = false,
  tone = "light",
}: AppLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-lg shadow-[inset_0_0_0_1px_rgb(255_255_255/12%)]",
          tone === "dark"
            ? "bg-primary text-primary-foreground"
            : "bg-sidebar-primary text-sidebar-primary-foreground",
        )}
      >
        <Scale className="size-4" strokeWidth={2.2} aria-hidden="true" />
      </span>
      {compact ? null : (
        <span
          className={cn(
            "text-[15px] font-semibold tracking-[-0.01em]",
            tone === "dark" ? "text-foreground" : "text-sidebar-foreground",
          )}
        >
          Invoice Arbiter
        </span>
      )}
    </span>
  );
}
