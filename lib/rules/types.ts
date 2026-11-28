export type RuleSource = "defaults" | "settings";

export type RuleSettings = {
  schemaVersion: 1;

  poAmountTolerancePct: number;
  poAmountToleranceMinCents: number;
  linePriceTolerancePct: number;
  arithmeticToleranceCents: number;

  vendorMatchMinScore: number;
  vendorAmbiguityMargin: number;
  poInferenceMinScore: number;
  poInferenceMinMargin: number;

  autoApproveMinConfidence: number;
  duplicateWindowDays: number;
};

export type RuleSnapshot = {
  version: number;
  source: RuleSource;
  savedAt: string | null;
  settings: RuleSettings;
};

export type RuleFieldKey = Exclude<
  keyof RuleSettings,
  "schemaVersion"
>;

export type RuleFormValues = Record<RuleFieldKey, string>;

export type RuleFieldErrors = Partial<
  Record<RuleFieldKey | "form" | "expectedVersion", string>
>;

export type SaveRulesResult =
  | { status: "saved"; snapshot: RuleSnapshot }
  | { status: "unchanged"; snapshot: RuleSnapshot }
  | { status: "conflict"; snapshot: RuleSnapshot };

export type SaveRulesActionState =
  | { status: "idle" }
  | {
      status: "saved";
      snapshot: RuleSnapshot;
      message: string;
    }
  | {
      status: "unchanged";
      snapshot: RuleSnapshot;
      message: string;
    }
  | {
      status: "invalid";
      errors: RuleFieldErrors;
      message: string;
    }
  | {
      status: "conflict";
      snapshot: RuleSnapshot;
      message: string;
    }
  | { status: "error"; message: string };

export type ParsedRulesSubmission =
  | {
      ok: true;
      expectedVersion: number;
      settings: RuleSettings;
    }
  | {
      ok: false;
      errors: RuleFieldErrors;
    };
