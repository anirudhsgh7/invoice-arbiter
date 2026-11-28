import { describe, expect, it } from "vitest";

import { DEFAULT_RULE_SETTINGS } from "../../lib/rules/defaults";
import { nextPolicyVersion } from "../../lib/rules/settings";
import type { RuleSettings } from "../../lib/rules/types";

function changed(
  overrides: Partial<RuleSettings>,
): RuleSettings {
  return { ...DEFAULT_RULE_SETTINGS, ...overrides };
}

describe("rule policy versioning", () => {
  it("keeps v1 when no row exists and values are unchanged", () => {
    expect(
      nextPolicyVersion(
        1,
        DEFAULT_RULE_SETTINGS,
        DEFAULT_RULE_SETTINGS,
      ),
    ).toEqual({ version: 1, changed: false });
  });

  it("moves from v1 defaults to v2 on the first change", () => {
    expect(
      nextPolicyVersion(
        1,
        DEFAULT_RULE_SETTINGS,
        changed({ poAmountTolerancePct: 0.03 }),
      ),
    ).toEqual({ version: 2, changed: true });
  });

  it("does not bump an existing row on a no-op", () => {
    const current = changed({ poAmountTolerancePct: 0.03 });

    expect(nextPolicyVersion(2, current, current)).toEqual({
      version: 2,
      changed: false,
    });
  });

  it("increments an existing row on a change", () => {
    const current = changed({ poAmountTolerancePct: 0.03 });

    expect(
      nextPolicyVersion(
        2,
        current,
        changed({ poAmountTolerancePct: 0.04 }),
      ),
    ).toEqual({ version: 3, changed: true });
  });

  it("treats reset-to-defaults as a new policy version", () => {
    const current = changed({ poAmountTolerancePct: 0.03 });

    expect(
      nextPolicyVersion(2, current, DEFAULT_RULE_SETTINGS),
    ).toEqual({ version: 3, changed: true });
  });
});
