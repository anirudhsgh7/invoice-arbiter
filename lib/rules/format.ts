import { DEFAULT_CURRENCY, formatCents } from "../run/format";

import type { RuleSource } from "./types";

export function formatRulePercent(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

export function formatRuleMargin(fraction: number): string {
  return `${(fraction * 100).toFixed(1)} pp`;
}

export function formatRuleMoney(cents: number): string {
  return formatCents(cents, DEFAULT_CURRENCY);
}

export function formatRuleDays(days: number): string {
  return `${days.toLocaleString("en-IN")} ${days === 1 ? "day" : "days"}`;
}

export function formatRuleSource(source: RuleSource): string {
  return source === "settings" ? "Saved settings" : "Built-in defaults";
}

export function formatRulesVersion(version: number): string {
  return `v${version}`;
}
