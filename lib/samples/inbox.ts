import type { SampleInboxItem } from "../run/types";

import type { SampleDefinition } from "./types";

export function toInboxSamples(
  catalog: SampleDefinition[],
): SampleInboxItem[] {
  return [...catalog]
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
}
