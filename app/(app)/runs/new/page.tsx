import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-header";
import { NewRunView } from "@/components/run/new-run-view";
import { sampleCatalog } from "@/lib/samples";
import { toInboxSamples } from "@/lib/samples/inbox";

export const metadata: Metadata = {
  title: "New Run",
};

const inboxSamples = toInboxSamples(sampleCatalog);

export default function NewRunPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="New Run"
        description="Upload a vendor invoice or choose a prepared AP inbox sample. One live request runs the real pipeline and records every stage."
      />
      <NewRunView samples={inboxSamples} />
    </div>
  );
}
