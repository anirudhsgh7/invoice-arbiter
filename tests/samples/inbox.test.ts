import { describe, expect, it } from "vitest";

import { sampleCatalog } from "../../lib/samples";
import { toInboxSamples } from "../../lib/samples/inbox";

const DISPLAY_KEYS = [
  "description",
  "fileName",
  "id",
  "renderMode",
  "scenario",
  "sourceEmail",
  "title",
];

const SOURCE_EMAIL_KEYS = ["from", "receivedAt", "subject"];

describe("sample inbox projection", () => {
  it("returns the ten samples in demo order", () => {
    const items = toInboxSamples(sampleCatalog);

    expect(items.map((item) => item.id)).toEqual([
      "happy",
      "missing-number-scan",
      "duplicate",
      "split-overrun",
      "ambiguous-po",
      "price-variance",
      "quantity-mismatch",
      "gst-mismatch",
      "missing-po",
      "closed-po",
    ]);
  });

  it("contains only display fields", () => {
    for (const item of toInboxSamples(sampleCatalog)) {
      expect(Object.keys(item).sort()).toEqual(DISPLAY_KEYS);
      expect(Object.keys(item.sourceEmail).sort()).toEqual(
        SOURCE_EMAIL_KEYS,
      );
      expect(item).not.toHaveProperty("expected");
      expect(item).not.toHaveProperty("invoice");
      expect(item).not.toHaveProperty("filePath");
      expect(item).not.toHaveProperty("mimeType");
    }
  });

  it("does not mutate the catalog order", () => {
    const before = sampleCatalog.map((sample) => sample.id);
    toInboxSamples(sampleCatalog);

    expect(sampleCatalog.map((sample) => sample.id)).toEqual(before);
  });
});
