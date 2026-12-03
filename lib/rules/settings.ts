import { z } from "zod";

import { parseMoneyToCents } from "../pipeline/parse";

import { RULES_SETTINGS_SCHEMA_VERSION } from "./defaults";
import type {
  ParsedRulesSubmission,
  RuleFieldErrors,
  RuleFieldKey,
  RuleSettings,
} from "./types";

const RULE_FIELD_KEYS: RuleFieldKey[] = [
  "poAmountTolerancePct",
  "poAmountToleranceMinCents",
  "linePriceTolerancePct",
  "arithmeticToleranceCents",
  "vendorMatchMinScore",
  "vendorAmbiguityMargin",
  "poInferenceMinScore",
  "poInferenceMinMargin",
  "autoApproveMinConfidence",
  "duplicateWindowDays",
];

export const ruleSettingsSchema = z
  .object({
    schemaVersion: z.literal(RULES_SETTINGS_SCHEMA_VERSION),
    poAmountTolerancePct: z.number().min(0).max(0.25),
    poAmountToleranceMinCents: z.number().int().min(0).max(10_000_000),
    linePriceTolerancePct: z.number().min(0).max(0.25),
    arithmeticToleranceCents: z.number().int().min(0).max(100),
    vendorMatchMinScore: z.number().min(0.5).max(1),
    vendorAmbiguityMargin: z.number().min(0).max(0.5),
    poInferenceMinScore: z.number().min(0.5).max(1),
    poInferenceMinMargin: z.number().min(0).max(0.5),
    autoApproveMinConfidence: z.number().min(0.5).max(1),
    duplicateWindowDays: z.number().int().min(1).max(3_650),
  })
  .strict();

export function parseStoredRuleSettings(
  value: unknown,
): RuleSettings | null {
  const parsed = ruleSettingsSchema.safeParse(value);

  return parsed.success ? parsed.data : null;
}

export function settingsEqual(
  left: RuleSettings,
  right: RuleSettings,
): boolean {
  return (
    left.schemaVersion === right.schemaVersion &&
    RULE_FIELD_KEYS.every((key) => left[key] === right[key])
  );
}

export function nextPolicyVersion(
  currentVersion: number,
  currentSettings: RuleSettings,
  nextSettings: RuleSettings,
): { version: number; changed: boolean } {
  if (settingsEqual(currentSettings, nextSettings)) {
    return { version: currentVersion, changed: false };
  }

  return { version: currentVersion + 1, changed: true };
}

export function parseRulesSubmission(
  formData: FormData,
): ParsedRulesSubmission {
  const errors: RuleFieldErrors = {};
  const expectedVersion = parseExpectedVersion(formData, errors);
  const settings: RuleSettings = {
    schemaVersion: RULES_SETTINGS_SCHEMA_VERSION,
    poAmountTolerancePct: parsePercentField(
      formData,
      "poAmountTolerancePct",
      0,
      25,
      errors,
    ),
    poAmountToleranceMinCents: parseMoneyField(
      formData,
      "poAmountToleranceMinCents",
      0,
      10_000_000,
      errors,
    ),
    linePriceTolerancePct: parsePercentField(
      formData,
      "linePriceTolerancePct",
      0,
      25,
      errors,
    ),
    arithmeticToleranceCents: parseMoneyField(
      formData,
      "arithmeticToleranceCents",
      0,
      100,
      errors,
    ),
    vendorMatchMinScore: parsePercentField(
      formData,
      "vendorMatchMinScore",
      50,
      100,
      errors,
    ),
    vendorAmbiguityMargin: parsePercentField(
      formData,
      "vendorAmbiguityMargin",
      0,
      50,
      errors,
    ),
    poInferenceMinScore: parsePercentField(
      formData,
      "poInferenceMinScore",
      50,
      100,
      errors,
    ),
    poInferenceMinMargin: parsePercentField(
      formData,
      "poInferenceMinMargin",
      0,
      50,
      errors,
    ),
    autoApproveMinConfidence: parsePercentField(
      formData,
      "autoApproveMinConfidence",
      50,
      100,
      errors,
    ),
    duplicateWindowDays: parseDaysField(
      formData,
      "duplicateWindowDays",
      1,
      3_650,
      errors,
    ),
  };

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, expectedVersion, settings };
}

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value.trim() : "";
}

function parseExpectedVersion(
  formData: FormData,
  errors: RuleFieldErrors,
): number {
  const raw = formValue(formData, "expectedVersion");
  const value = Number(raw);

  if (
    raw.length === 0 ||
    !Number.isInteger(value) ||
    value < 1
  ) {
    errors.expectedVersion = "Expected version must be a positive integer.";

    return 1;
  }

  return value;
}

function parsePercentField(
  formData: FormData,
  key: RuleFieldKey,
  minPercent: number,
  maxPercent: number,
  errors: RuleFieldErrors,
): number {
  const raw = formValue(formData, key);

  if (raw.length === 0) {
    errors[key] = "Enter a percentage.";
    return 0;
  }

  const value = Number(raw);

  if (!Number.isFinite(value)) {
    errors[key] = "Enter a valid number.";
    return 0;
  }

  if (value < minPercent || value > maxPercent) {
    errors[key] = `Enter a value between ${minPercent} and ${maxPercent}.`;
    return 0;
  }

  return Math.round(value * 100) / 10_000;
}

function parseMoneyField(
  formData: FormData,
  key: RuleFieldKey,
  minCents: number,
  maxCents: number,
  errors: RuleFieldErrors,
): number {
  const raw = formValue(formData, key);

  if (raw.length === 0) {
    errors[key] = "Enter an amount.";
    return 0;
  }

  const value = parseMoneyToCents(raw);

  if (value === null) {
    errors[key] = "Enter a valid rupee amount.";
    return 0;
  }

  if (value < minCents || value > maxCents) {
    errors[key] = `Enter an amount between ${moneyValue(minCents)} and ${moneyValue(maxCents)}.`;
    return 0;
  }

  return value;
}

function parseDaysField(
  formData: FormData,
  key: RuleFieldKey,
  minDays: number,
  maxDays: number,
  errors: RuleFieldErrors,
): number {
  const raw = formValue(formData, key);

  if (raw.length === 0) {
    errors[key] = "Enter a number of days.";
    return 1;
  }

  const value = Number(raw);

  if (!Number.isInteger(value)) {
    errors[key] = "Enter a whole number of days.";
    return 1;
  }

  if (value < minDays || value > maxDays) {
    errors[key] = `Enter a value between ${minDays} and ${maxDays}.`;
    return 1;
  }

  return value;
}

function moneyValue(cents: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(cents / 100);
}

export {
  defaultRuleFormValues,
  ruleSettingsToFormValues,
} from "./form";
