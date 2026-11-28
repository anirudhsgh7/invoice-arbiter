import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageHeader } from "@/components/common/page-header";
import { RulesForm } from "@/components/rules/rules-form";
import { RulesSkeleton } from "@/components/rules/rules-skeleton";
import { getActiveRules } from "@/lib/rules/load";

export const metadata: Metadata = {
  title: "Rules",
};

async function RulesContent() {
  await connection();
  const active = await getActiveRules();

  return <RulesForm active={active} />;
}

export default function RulesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Rules"
        description="Tolerances and decision policy used by the invoice engine."
      />
      <Suspense fallback={<RulesSkeleton />}>
        <RulesContent />
      </Suspense>
    </div>
  );
}
