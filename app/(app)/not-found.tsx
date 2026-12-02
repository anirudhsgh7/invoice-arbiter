import Link from "next/link";
import { FileQuestion } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AppNotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-lg p-8 text-center">
        <FileQuestion
          className="mx-auto size-5 text-muted-foreground"
          aria-hidden="true"
        />
        <h1 className="mt-4 text-h1 text-foreground">
          Page not found
        </h1>
        <p className="mt-1.5 text-body text-muted-foreground">
          The page you are looking for does not exist.
        </p>
        <Button asChild size="lg" className="mt-6 px-4">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </Card>
    </div>
  );
}
