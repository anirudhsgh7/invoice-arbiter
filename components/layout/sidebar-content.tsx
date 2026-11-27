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
  onNavigate?: () => void;
  className?: string;
};

export function SidebarContent({
  version,
  onNavigate,
  className,
}: SidebarContentProps) {
  const pathname = usePathname();
  const newRunActive = pathname === "/runs/new";

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="flex h-16 shrink-0 items-center px-6 pr-14">
        <Link
          href="/"
          onClick={onNavigate}
          className="rounded-lg focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar focus-visible:outline-none"
        >
          <AppLogo />
        </Link>
      </div>

      <div className="px-4">
        <Link
          href="/runs/new"
          onClick={onNavigate}
          aria-current={newRunActive ? "page" : undefined}
          className={cn(
            "flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-body-medium font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar focus-visible:outline-none",
            newRunActive && "bg-primary-hover ring-1 ring-sidebar-accent-bar",
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
          New run
        </Link>
      </div>

      <nav
        aria-label="Primary"
        className="mt-6 flex-1 overflow-y-auto px-4 pb-4"
      >
        <NavGroup
          label="Workspace"
          items={workspaceNav}
          pathname={pathname}
          onNavigate={onNavigate}
        />
        <NavGroup
          label="Configuration"
          items={configurationNav}
          pathname={pathname}
          onNavigate={onNavigate}
          className="mt-6"
        />
      </nav>

      <VersionFooter version={version} />
    </div>
  );
}

type NavGroupProps = {
  label: string;
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
  className?: string;
};

function NavGroup({
  label,
  items,
  pathname,
  onNavigate,
  className,
}: NavGroupProps) {
  return (
    <div className={className}>
      <p className="px-2 text-[11px] font-medium tracking-[0.08em] text-sidebar-muted uppercase">
        {label}
      </p>
      <ul className="mt-2 space-y-1">
        {items.map((item) => {
          const active = isNavActive(pathname, item);
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-body-medium transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar focus-visible:outline-none",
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
                    active ? "text-sidebar-accent-bar" : "text-sidebar-muted",
                  )}
                  aria-hidden="true"
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
