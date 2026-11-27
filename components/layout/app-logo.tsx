import { Scale } from "lucide-react";

import { cn } from "@/lib/utils";

type AppLogoProps = {
  className?: string;
  tone?: "light" | "dark";
};

export function AppLogo({ className, tone = "light" }: AppLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[inset_0_0_0_1px_rgb(255_255_255/12%)]">
        <Scale className="size-4" strokeWidth={2.2} aria-hidden="true" />
      </span>
      <span
        className={cn(
          "text-[15px] font-semibold tracking-[-0.01em]",
          tone === "dark" ? "text-foreground" : "text-sidebar-foreground",
        )}
      >
        Invoice Arbiter
      </span>
    </span>
  );
}
