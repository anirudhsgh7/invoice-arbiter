"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

type ParentContext = {
  label: string;
  href: string;
  current: string;
};

function parentContext(pathname: string): ParentContext | null {
  if (pathname.startsWith("/runs/") && pathname !== "/runs/new") {
    return { label: "Runs", href: "/dashboard#runs", current: "Report" };
  }

  if (pathname.startsWith("/purchase-orders/")) {
    return {
      label: "Purchase orders",
      href: "/purchase-orders",
      current: "Purchase order",
    };
  }

  if (pathname.startsWith("/vendors/")) {
    return {
      label: "Vendors",
      href: "/vendors",
      current: "Vendor",
    };
  }

  return null;
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const parent = parentContext(pathname);

  return (
    <nav aria-label="Workspace context" className="min-w-0">
      <ol className="flex items-center gap-2 text-small">
        {parent ? (
          <>
            <li className="min-w-0">
              <Link
                href={parent.href}
                className="truncate font-medium text-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
              >
                {parent.label}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="size-3.5 text-muted-foreground/70" />
            </li>
            <li className="min-w-0 truncate text-muted-foreground">
              {parent.current}
            </li>
          </>
        ) : (
          <li className="min-w-0 truncate text-muted-foreground">
            AP workspace
          </li>
        )}
      </ol>
    </nav>
  );
}
