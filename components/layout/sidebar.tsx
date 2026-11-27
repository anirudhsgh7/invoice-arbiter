"use client";

import { SidebarContent } from "./sidebar-content";

export function Sidebar({ version }: { version: string }) {
  return (
    <aside
      aria-label="Sidebar"
      className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col bg-sidebar text-sidebar-foreground lg:flex"
    >
      <SidebarContent version={version} />
    </aside>
  );
}
