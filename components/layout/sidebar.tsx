"use client";

import { cn } from "@/lib/utils";

import { SidebarContent } from "./sidebar-content";

export function Sidebar({
  version,
  collapsed,
}: {
  version: string;
  collapsed: boolean;
}) {
  return (
    <aside
      id="app-sidebar"
      aria-label="Sidebar"
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex",
        collapsed ? "w-[76px]" : "w-[248px]",
      )}
    >
      <SidebarContent version={version} collapsed={collapsed} />
    </aside>
  );
}
