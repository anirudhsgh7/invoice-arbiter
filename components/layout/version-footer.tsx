import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export function VersionFooter({
  version,
  collapsed = false,
}: {
  version: string;
  collapsed?: boolean;
}) {
  return (
    <div className={cn("shrink-0", collapsed ? "p-3" : "p-4")}>
      <Separator className="mb-4 bg-sidebar-border" />
      {collapsed ? (
        <p className="text-center font-mono text-[10px] leading-4 text-sidebar-muted">
          v{version}
        </p>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <Badge
            variant="outline"
            className="h-[22px] border-sidebar-border bg-sidebar-accent px-2 text-[11px] font-medium text-sidebar-muted"
          >
            Demo workspace
          </Badge>
          <span className="font-mono text-[11px] text-sidebar-muted">
            v{version}
          </span>
        </div>
      )}
    </div>
  );
}
