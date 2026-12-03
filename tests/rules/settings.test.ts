import { describe, expect, it } from "vitest";

import {
  DEFAULT_RULE_SETTINGS,
  DEFAULT_RULES_VERSION,
} from "../../lib/rules/defaults";
import { formatRuleDays, formatRulePercent } from "../../lib/rules/format";
import {
  defaultRuleFormValues,
  parseRulesSubmission,
  parseStoredRuleSettings,
  ruleSettingsSchema,
  ruleSettingsToFormValues,
  settingsEqual,
} from "../../lib/rules/settings";

function formWith(
  overrides: Record<string, string> = {},
): FormData {
  const form = new FormData();
  const values = defaultRuleFormValues();

  for (const [key, value] of Object.entries({
    ...values,
    expectedVersion: "1",
    ...overrides,
  })) {
    form.set(key, value);
  }

  return form;
}

describe("rule settings defaults", () => {
  it("matches the documented version and thresholds", () => {
    expect(DEFAULT_RULES_VERSION).toBe(1);
    expect(DEFAULT_RULE_SETTINGS).toMatchObject({
      schemaVersion: 1,
      poAmountTolerancePct: 0.02,
      poAmountToleranceMinCents: 1_000_000,
      linePriceTolerancePct: 0.05,
      arithmeticToleranceCents: 5,
      vendorMatchMinScore: 0.82,
      vendorAmbiguityMargin: 0.08,
      poInferenceMinScore: 0.88,
      poInferenceMinMargin: 0.08,
      autoApproveMinConfidence: 0.85,
      duplicateWindowDays: 365,
    });
  });

  it("formats canonical values for UI display", () => {
    expect(formatRulePercent(0.03)).toBe("3.0%");
    expect(formatRuleDays(365)).toBe("365 days");
    expect(formatRuleDays(1)).toBe("1 day");
  });
});

describe("stored rule settings", () => {
  it("accepts a valid canonical object", () => {
    expect(parseStoredRuleSettings(DEFAULT_RULE_SETTINGS)).toEqual(
      DEFAULT_RULE_SETTINGS,
    );
  });

  it("rejects missing, unknown, and out-of-range values", () => {
    expect(
      parseStoredRuleSettings({
        ...DEFAULT_RULE_SETTINGS,
        extra: 1,
      }),
    ).toBeNull();
    expect(
      parseStoredRuleSettings({
        ...DEFAULT_RULE_SETTINGS,
        poAmountTolerancePct: 0.99,
      }),
    ).toBeNull();
    expect(
      parseStoredRuleSettings({
        ...DEFAULT_RULE_SETTINGS,
        duplicateWindowDays: 0,
      }),
    ).toBeNull();
    expect(
      parseStoredRuleSettings({
        ...DEFAULT_RULE_SETTINGS,
        schemaVersion: 2,
      }),
    ).toBeNull();

    const { schemaVersion, ...missing } = DEFAULT_RULE_SETTINGS;
    expect(schemaVersion).toBe(1);
    expect(parseStoredRuleSettings(missing)).toBeNull();
  });

  it("keeps the strict schema aligned with the settings type", () => {
    expect(ruleSettingsSchema.safeParse(DEFAULT_RULE_SETTINGS).success).toBe(
      true,
    );
  });
});

describe("rule form parsing", () => {
  it("converts percentages, margins, and money to canonical values", () => {
    const result = parseRulesSubmission(
      formWith({
        poAmountTolerancePct: "3.0",
        poAmountToleranceMinCents: "250.00",
        linePriceTolerancePct: "4.5",
        arithmeticToleranceCents: "0.25",
        vendorMatchMinScore: "90.0",
        vendorAmbiguityMargin: "10.0",
        poInferenceMinScore: "95.0",
        poInferenceMinMargin: "7.5",
        autoApproveMinConfidence: "90.0",
        duplicateWindowDays: "30",
        expectedVersion: "4",
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.expectedVersion).toBe(4);
    expect(result.settings).toMatchObject({
      poAmountTolerancePct: 0.03,
      poAmountToleranceMinCents: 25_000,
      linePriceTolerancePct: 0.045,
      arithmeticToleranceCents: 25,
      vendorMatchMinScore: 0.9,
      vendorAmbiguityMargin: 0.1,
      poInferenceMinScore: 0.95,
      poInferenceMinMargin: 0.075,
      autoApproveMinConfidence: 0.9,
      duplicateWindowDays: 30,
    });
  });

  it("rejects empty, malformed, and out-of-range fields", () => {
    const result = parseRulesSubmission(
      formWith({
        poAmountTolerancePct: "99",
        poAmountToleranceMinCents: "-1",
        arithmeticToleranceCents: "abc",
        duplicateWindowDays: "1.5",
        expectedVersion: "0",
      }),
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.errors.poAmountTolerancePct).toBeDefined();
    expect(result.errors.poAmountToleranceMinCents).toBeDefined();
    expect(result.errors.arithmeticToleranceCents).toBeDefined();
    expect(result.errors.duplicateWindowDays).toBeDefined();
    expect(result.errors.expectedVersion).toBeDefined();
  });

  it("accepts boundary values", () => {
    const result = parseRulesSubmission(
      formWith({
        poAmountTolerancePct: "25.0",
        poAmountToleranceMinCents: "100000.00",
        linePriceTolerancePct: "0",
        arithmeticToleranceCents: "1.00",
        vendorMatchMinScore: "50.0",
        vendorAmbiguityMargin: "50.0",
        poInferenceMinScore: "100.0",
        poInferenceMinMargin: "0",
        autoApproveMinConfidence: "100.0",
        duplicateWindowDays: "3650",
        expectedVersion: "1",
      }),
    );

    expect(result.ok).toBe(true);
  });
});

describe("rule form values", () => {
  it("round-trips the default settings", () => {
    const values = ruleSettingsToFormValues(DEFAULT_RULE_SETTINGS);
    const result = parseRulesSubmission(formWith(values));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(settingsEqual(result.settings, DEFAULT_RULE_SETTINGS)).toBe(true);
  });

  it("shows one decimal for percentages and two for money", () => {
    const values = ruleSettingsToFormValues(DEFAULT_RULE_SETTINGS);

    expect(values.poAmountTolerancePct).toBe("2.0");
    expect(values.poAmountToleranceMinCents).toBe("10000.00");
    expect(values.arithmeticToleranceCents).toBe("0.05");
    expect(values.duplicateWindowDays).toBe("365");
  });
});
