import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export function VersionFooter({ version }: { version: string }) {
  return (
    <div className="shrink-0 p-4">
      <Separator className="mb-4 bg-sidebar-border" />
      <div className="flex items-center justify-between gap-2">
        <Badge
          variant="outline"
          className="h-[22px] border-sidebar-border bg-white/5 px-2 text-[11px] font-medium text-sidebar-muted"
        >
          Demo workspace
        </Badge>
        <span className="font-mono text-[11px] text-sidebar-muted">
          v{version}
        </span>
      </div>
    </div>
  );
}
