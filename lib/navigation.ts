import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
};

export const workspaceNav: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Purchase Orders",
    href: "/purchase-orders",
    icon: ClipboardList,
  },
  {
    label: "Vendors",
    href: "/vendors",
    icon: Building2,
  },
];

export const configurationNav: NavItem[] = [
  {
    label: "Rules",
    href: "/rules",
    icon: SlidersHorizontal,
  },
];

export function isNavActive(pathname: string, item: NavItem) {
  if (item.exact) {
    return pathname === item.href;
  }

  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
