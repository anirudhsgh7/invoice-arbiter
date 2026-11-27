import type { Metadata } from "next";

import { PageHeader } from "@/components/common/page-header";
import { NewRunView } from "@/components/run/new-run-view";
import type { SampleInboxItem } from "@/lib/run/types";
import { sampleCatalog } from "@/lib/samples";

export const metadata: Metadata = {
  title: "New Run",
};

const inboxSamples: SampleInboxItem[] = [...sampleCatalog]
  .sort((left, right) => left.demoOrder - right.demoOrder)
  .map((sample) => ({
    id: sample.id,
    title: sample.title,
    scenario: sample.scenario,
    description: sample.description,
    fileName: sample.fileName,
    renderMode: sample.renderMode,
    sourceEmail: {
      from: sample.sourceEmail.from,
      subject: sample.sourceEmail.subject,
      receivedAt: sample.sourceEmail.receivedAt,
    },
  }));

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
