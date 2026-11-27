"use client";

import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

function getBreadcrumbLabel(pathname: string) {
  if (pathname === "/") return "Dashboard";
  if (pathname === "/runs/new") return "New Run";
  if (pathname.startsWith("/runs/")) return "Run Report";
  if (pathname.startsWith("/purchase-orders")) return "Purchase Orders";
  if (pathname.startsWith("/vendors")) return "Vendors";
  if (pathname.startsWith("/rules")) return "Rules";
  return "Page";
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const label = getBreadcrumbLabel(pathname);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-2 text-body">
        <li className="hidden text-muted-foreground sm:block">AP Workspace</li>
        <li className="hidden sm:block" aria-hidden="true">
          <ChevronRight className="size-3.5 text-muted-foreground/70" />
        </li>
        <li className="min-w-0 truncate font-medium text-foreground">
          <span aria-current="page">{label}</span>
        </li>
      </ol>
    </nav>
  );
}
