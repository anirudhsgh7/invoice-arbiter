import { AppShellFrame } from "./app-shell-frame";

export function AppShell({ children }: { children: React.ReactNode }) {
  return <AppShellFrame>{children}</AppShellFrame>;
}
