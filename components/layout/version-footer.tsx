import { cn } from "@/lib/utils";

export function VersionFooter({
  version,
  collapsed = false,
}: {
  version: string;
  collapsed?: boolean;
}) {
  return (
    <div className={cn("shrink-0", collapsed ? "p-3" : "px-6 py-4")}>
      {collapsed ? (
        <p className="text-center font-mono text-[10px] leading-4 text-sidebar-muted">
          v{version}
        </p>
      ) : (
        <p className="font-mono text-micro text-sidebar-muted">
          Demo workspace · v{version}
        </p>
      )}
    </div>
  );
}
