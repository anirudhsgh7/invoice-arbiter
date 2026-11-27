import packageJson from "@/package.json";

import { Sidebar } from "./sidebar";
import { SkipLink } from "./skip-link";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <SkipLink />
      <Sidebar version={packageJson.version} />
      <div className="flex min-h-dvh flex-col lg:pl-[248px]">
        <Topbar version={packageJson.version} />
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
