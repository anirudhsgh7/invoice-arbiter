import { describe, expect, it } from "vitest";

import { toAuditExport } from "../../lib/report/audit";
import { buildRunReport } from "../../lib/report/build";
import {
  makeLiveReportSource,
  makeSeededReportSource,
} from "../fixtures/report";

function hasKey(value: unknown, key: string): boolean {
  if (Array.isArray(value)) {
    return value.some((item) => hasKey(item, key));
  }

  if (typeof value === "object" && value !== null) {
    return Object.entries(value).some(
      ([entryKey, entryValue]) =>
        entryKey === key || hasKey(entryValue, key),
    );
  }

  return false;
}

describe("audit export", () => {
  it("exports the live report with raw evidence and no PDF bytes", () => {
    const source = makeLiveReportSource({});
    const report = buildRunReport(source);
    const generatedAt = "2026-11-28T12:00:00.000Z";
    const audit = toAuditExport(report, generatedAt);

    expect(audit.version).toBe(1);
    expect(audit.generatedAt).toBe(generatedAt);
    expect(audit.provenance).toBe("live");
    expect(audit.run.id).toBe(report.run.id);
    expect(audit.run.rawText).toBe(source.rawText);
    expect(audit.run.model).toBe("gemini-3.5-flash-lite");
    expect(audit.decision?.status).toBe("auto_approved");
    expect(audit.decision?.rationaleSource).toBe("recorded");
    expect(audit.checks).toHaveLength(4);
    expect(audit.fields).toHaveLength(12);
    expect(audit.lineItems).toHaveLength(2);
    expect(audit.lineMatches).toHaveLength(2);
    expect(audit.poPosition?.source).toBe("decision");
    expect(audit.events).toHaveLength(9);
    expect(audit.audit.raw.extractionJson).toBe(
      source.run.extractionJson,
    );
    expect(audit.audit.raw.validationJson).toBe(
      source.run.validationJson,
    );
    expect(audit.audit.raw.matchJson).toBe(source.run.matchJson);
    expect(audit.audit.raw.reasonsJson).toBe(
      source.run.reasonsJson,
    );
    expect(audit.audit.raw.rulesJson).toBe(source.run.rulesJson);
    expect(hasKey(audit, "fileData")).toBe(false);
    expect(JSON.stringify(audit)).not.toContain("fileData");
    expect(JSON.parse(JSON.stringify(audit))).toEqual(audit);
  });

  it("orders events by sequence", () => {
    const report = buildRunReport(makeLiveReportSource({}));
    const audit = toAuditExport(
      report,
      "2026-11-28T12:00:00.000Z",
    );
    const sequences = audit.events.map((event) => event.seq);

    expect(sequences).toEqual(
      [...sequences].sort((left, right) => left - right),
    );
    expect(sequences[0]).toBe(1);
  });

  it("exports the seeded legacy shape with provenance", () => {
    const report = buildRunReport(makeSeededReportSource());
    const audit = toAuditExport(
      report,
      "2026-11-28T12:00:00.000Z",
    );

    expect(audit.provenance).toBe("seeded");
    expect(audit.run.model).toBe("seed-fixture");
    expect(audit.run.promptVersion).toBe("seed-v1");
    expect(audit.run.rawText).toBeNull();
    expect(audit.decision?.rationaleSource).toBe("derived");
    expect(audit.events).toHaveLength(9);
    expect(audit.audit.raw.validationJson).toMatchObject({
      checks: expect.any(Array),
    });
    expect(hasKey(audit, "fileData")).toBe(false);
  });
});
