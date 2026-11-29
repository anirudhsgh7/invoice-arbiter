"use client";

import { cn } from "@/lib/utils";

import { Sidebar } from "./sidebar";
import { SkipLink } from "./skip-link";
import { Topbar } from "./topbar";
import { useSidebarCollapsed } from "./use-sidebar-collapsed";

export function AppShellFrame({
  version,
  children,
}: {
  version: string;
  children: React.ReactNode;
}) {
  const { collapsed, toggle } = useSidebarCollapsed();

  return (
    <div className="min-h-dvh bg-background">
      <SkipLink />
      <Sidebar version={version} collapsed={collapsed} />
      <div
        className={cn(
          "flex min-h-dvh flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]",
        )}
      >
        <Topbar
          version={version}
          sidebarCollapsed={collapsed}
          onToggleSidebar={toggle}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
