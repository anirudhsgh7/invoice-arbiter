import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import type { JsonValue } from "@/lib/db/json";
import { settings } from "@/lib/db/schema";

import {
  defaultRuleSnapshot,
  RULES_SETTING_KEY,
} from "./defaults";
import { RulesConfigurationError } from "./errors";
import {
  parseStoredRuleSettings,
  settingsEqual,
} from "./settings";
import type {
  RuleSettings,
  RuleSnapshot,
  SaveRulesResult,
} from "./types";

type RuleSettingRow = {
  valueJson: unknown;
  version: number;
  updatedAt: Date;
};

function snapshotFromRow(row: RuleSettingRow): RuleSnapshot {
  const parsed = parseStoredRuleSettings(row.valueJson);

  if (parsed === null) {
    throw new RulesConfigurationError(
      "invalid",
      "The stored rules are invalid.",
    );
  }

  return {
    version: row.version,
    source: "settings",
    savedAt: row.updatedAt.toISOString(),
    settings: parsed,
  };
}

function settingValue(settingsValue: RuleSettings): JsonValue {
  return settingsValue as unknown as JsonValue;
}

async function loadRuleRow(
  db: ReturnType<typeof getDb>,
): Promise<RuleSettingRow | null> {
  const [row] = await db
    .select({
      valueJson: settings.valueJson,
      version: settings.version,
      updatedAt: settings.updatedAt,
    })
    .from(settings)
    .where(eq(settings.key, RULES_SETTING_KEY))
    .limit(1);

  return row ?? null;
}

export async function loadActiveRules(): Promise<RuleSnapshot> {
  try {
    const row = await loadRuleRow(getDb());

    return row === null ? defaultRuleSnapshot() : snapshotFromRow(row);
  } catch (error) {
    if (error instanceof RulesConfigurationError) {
      throw error;
    }

    throw new RulesConfigurationError(
      "unavailable",
      "The active rules could not be loaded.",
      { cause: error },
    );
  }
}

export type SaveRulesInput = {
  expectedVersion: number;
  settings: RuleSettings;
};

export async function saveActiveRules(
  input: SaveRulesInput,
): Promise<SaveRulesResult> {
  const nextSettings = parseStoredRuleSettings(input.settings);

  if (nextSettings === null) {
    throw new RulesConfigurationError(
      "invalid",
      "The submitted rules are invalid.",
    );
  }

  try {
    return await getDb().transaction(async (tx) => {
      const [row] = await tx
        .select({
          valueJson: settings.valueJson,
          version: settings.version,
          updatedAt: settings.updatedAt,
        })
        .from(settings)
        .where(eq(settings.key, RULES_SETTING_KEY))
        .limit(1);
      const current = row
        ? snapshotFromRow(row)
        : defaultRuleSnapshot();

      if (current.version !== input.expectedVersion) {
        return { status: "conflict", snapshot: current };
      }

      if (settingsEqual(current.settings, nextSettings)) {
        return { status: "unchanged", snapshot: current };
      }

      const nextVersion = current.version + 1;
      const updatedAt = new Date();

      if (row) {
        const [updated] = await tx
          .update(settings)
          .set({
            valueJson: settingValue(nextSettings),
            version: nextVersion,
            description: "Active invoice rules",
            updatedAt,
          })
          .where(
            and(
              eq(settings.key, RULES_SETTING_KEY),
              eq(settings.version, current.version),
            ),
          )
          .returning({
            valueJson: settings.valueJson,
            version: settings.version,
            updatedAt: settings.updatedAt,
          });

        if (updated) {
          return {
            status: "saved",
            snapshot: snapshotFromRow(updated),
          };
        }

        const [latest] = await tx
          .select({
            valueJson: settings.valueJson,
            version: settings.version,
            updatedAt: settings.updatedAt,
          })
          .from(settings)
          .where(eq(settings.key, RULES_SETTING_KEY))
          .limit(1);

        if (latest) {
          return {
            status: "conflict",
            snapshot: snapshotFromRow(latest),
          };
        }

        throw new RulesConfigurationError(
          "unavailable",
          "The rules row disappeared during save.",
        );
      }

      const [inserted] = await tx
        .insert(settings)
        .values({
          key: RULES_SETTING_KEY,
          valueJson: settingValue(nextSettings),
          version: nextVersion,
          description: "Active invoice rules",
          updatedAt,
        })
        .onConflictDoNothing()
        .returning({
          valueJson: settings.valueJson,
          version: settings.version,
          updatedAt: settings.updatedAt,
        });

      if (inserted) {
        return {
          status: "saved",
          snapshot: snapshotFromRow(inserted),
        };
      }

      const [latest] = await tx
        .select({
          valueJson: settings.valueJson,
          version: settings.version,
          updatedAt: settings.updatedAt,
        })
        .from(settings)
        .where(eq(settings.key, RULES_SETTING_KEY))
        .limit(1);

      if (latest) {
        return {
          status: "conflict",
          snapshot: snapshotFromRow(latest),
        };
      }

      throw new RulesConfigurationError(
        "unavailable",
        "The rules row could not be created.",
      );
    });
  } catch (error) {
    if (error instanceof RulesConfigurationError) {
      throw error;
    }

    throw new RulesConfigurationError(
      "unavailable",
      "The active rules could not be saved.",
      { cause: error },
    );
  }
}
