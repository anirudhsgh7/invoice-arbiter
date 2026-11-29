"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  configurationNav,
  isNavActive,
  workspaceNav,
  type NavItem,
} from "@/lib/navigation";

import { AppLogo } from "./app-logo";
import { VersionFooter } from "./version-footer";

type SidebarContentProps = {
  version: string;
  collapsed?: boolean;
  onNavigate?: () => void;
  className?: string;
};

export function SidebarContent({
  version,
  collapsed = false,
  onNavigate,
  className,
}: SidebarContentProps) {
  const pathname = usePathname();
  const newRunActive = pathname === "/runs/new";

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div
        className={cn(
          "flex h-16 shrink-0 items-center",
          collapsed ? "justify-center px-3" : "px-6 pr-14",
        )}
      >
        <Link
          href="/"
          onClick={onNavigate}
          aria-label="Invoice Arbiter home"
          className="rounded-lg focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar focus-visible:outline-none"
        >
          <AppLogo compact={collapsed} />
        </Link>
      </div>

      <div className={cn(collapsed ? "px-3" : "px-4")}>
        <Link
          href="/runs/new"
          onClick={onNavigate}
          aria-current={newRunActive ? "page" : undefined}
          aria-label="New run"
          title={collapsed ? "New run" : undefined}
          className={cn(
            "flex h-9 items-center justify-center gap-2 rounded-lg bg-sidebar-primary text-body-medium font-medium text-sidebar-primary-foreground transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar focus-visible:outline-none",
            collapsed ? "px-0" : "px-3",
            newRunActive && "ring-1 ring-sidebar-accent-bar",
          )}
        >
          <Plus className="size-4 shrink-0" aria-hidden="true" />
          <span className={collapsed ? "sr-only" : ""}>New run</span>
        </Link>
      </div>

      <nav
        aria-label="Primary"
        className={cn(
          "mt-6 flex-1 overflow-y-auto pb-4",
          collapsed ? "px-3" : "px-4",
        )}
      >
        <NavGroup
          label="Workspace"
          items={workspaceNav}
          pathname={pathname}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
        <NavGroup
          label="Configuration"
          items={configurationNav}
          pathname={pathname}
          collapsed={collapsed}
          onNavigate={onNavigate}
          className="mt-6"
        />
      </nav>

      <VersionFooter version={version} collapsed={collapsed} />
    </div>
  );
}

type NavGroupProps = {
  label: string;
  items: NavItem[];
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
  className?: string;
};

function NavGroup({
  label,
  items,
  pathname,
  collapsed,
  onNavigate,
  className,
}: NavGroupProps) {
  return (
    <div className={className}>
      <p
        className={cn(
          "text-[11px] font-medium tracking-[0.08em] text-sidebar-muted uppercase",
          collapsed ? "sr-only" : "px-2",
        )}
      >
        {label}
      </p>
      <ul
        className={cn(
          "flex flex-col gap-1",
          collapsed ? "mt-0" : "mt-2",
        )}
      >
        {items.map((item) => {
          const active = isNavActive(pathname, item);
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "relative flex h-9 items-center gap-2.5 rounded-lg text-body-medium transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar focus-visible:outline-none",
                  collapsed ? "justify-center px-0" : "px-2.5",
                  active
                    ? "bg-sidebar-active text-sidebar-foreground"
                    : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground",
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-sidebar-accent-bar"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active
                      ? "text-sidebar-foreground"
                      : "text-sidebar-muted",
                  )}
                  aria-hidden="true"
                />
                <span className={collapsed ? "sr-only" : "truncate"}>
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
