import { Badge } from "@/components/ui/badge";

import { Breadcrumbs } from "./breadcrumbs";
import { MobileNav } from "./mobile-nav";

export function Topbar({ version }: { version: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="flex h-14 items-center gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <MobileNav version={version} />
        <Breadcrumbs />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Badge
            variant="outline"
            className="hidden h-[22px] border-border bg-muted px-2 text-[11px] font-medium text-muted-foreground sm:inline-flex"
          >
            Demo
          </Badge>
        </div>
      </div>
    </header>
  );
}
