import Link from "next/link";
import { FileQuestion } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AppNotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-lg rounded-[10px] border border-border bg-card p-8 text-center shadow-card ring-0">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <FileQuestion className="size-5" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-h1 text-foreground">
          Page not found
        </h1>
        <p className="mt-1.5 text-body text-muted-foreground">
          The page you are looking for does not exist.
        </p>
        <Button asChild size="lg" className="mt-6 px-4">
          <Link href="/">Go to dashboard</Link>
        </Button>
      </Card>
    </div>
  );
}
