import { AppShell } from "@/components/layout/app-shell";

// The shell reads usePathname for active navigation. Keep this segment blocking
// until the shell is split into Suspense boundaries.
export const instant = false;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
