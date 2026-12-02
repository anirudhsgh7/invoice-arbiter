import { cn } from "@/lib/utils";

import { BrandMark } from "./brand-mark";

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
      <BrandMark className="size-7 shrink-0" />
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
