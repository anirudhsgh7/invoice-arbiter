"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import { Breadcrumbs } from "./breadcrumbs";
import { MobileNav } from "./mobile-nav";

export function Topbar({
  version,
  sidebarCollapsed,
  onToggleSidebar,
}: {
  version: string;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}) {
  const toggleLabel = sidebarCollapsed
    ? "Expand sidebar"
    : "Collapse sidebar";
  const ToggleIcon = sidebarCollapsed
    ? PanelLeftOpen
    : PanelLeftClose;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="flex h-14 items-center gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <MobileNav version={version} />
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={toggleLabel}
          aria-expanded={!sidebarCollapsed}
          aria-controls="app-sidebar"
          title={toggleLabel}
          className="hidden size-8 -ml-2 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none lg:inline-flex"
        >
          <ToggleIcon className="size-4" aria-hidden="true" />
        </button>
        <Breadcrumbs />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Badge
            variant="outline"
            className="hidden h-[22px] border-border bg-muted px-2 text-[11px] font-medium text-muted-foreground sm:inline-flex"
          >
            Demo
          </Badge>
        </div>
      </div>
    </header>
  );
}
