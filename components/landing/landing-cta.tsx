import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

type LandingCtaProps = {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "light";
  size?: "default" | "compact";
  className?: string;
};

export function LandingCta({
  href,
  children,
  variant = "primary",
  size = "default",
  className,
}: LandingCtaProps) {
  return (
    <Link
      href={href}
      className={cn(
        "ia-cta",
        `ia-cta--${variant}`,
        size === "compact" && "ia-cta--compact",
        className,
      )}
    >
      <span>{children}</span>
      <ArrowRight className="ia-cta__arrow" aria-hidden="true" size={16} />
    </Link>
  );
}
