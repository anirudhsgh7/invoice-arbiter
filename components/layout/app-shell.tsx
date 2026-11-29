import packageJson from "@/package.json";

import { AppShellFrame } from "./app-shell-frame";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AppShellFrame version={packageJson.version}>
      {children}
    </AppShellFrame>
  );
}
