import Link from "next/link";
import { FileQuestion } from "lucide-react";

import { AppLogo } from "@/components/layout/app-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-lg space-y-8">
        <div className="flex justify-center">
          <AppLogo tone="dark" />
        </div>
        <Card className="p-8 text-center">
          <FileQuestion
            className="mx-auto size-5 text-muted-foreground"
            aria-hidden="true"
          />
          <h1 className="mt-4 text-h1 text-foreground">Page not found</h1>
          <p className="mt-1.5 text-body text-muted-foreground">
            The page you are looking for does not exist.
          </p>
          <Button asChild size="lg" className="mt-6 self-center px-4">
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
        </Card>
      </div>
    </main>
  );
}
