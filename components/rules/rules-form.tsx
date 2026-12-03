"use client";

import Link from "next/link";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ChartColumn,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { Button } from "@/components/ui/button";
import { saveRulesAction } from "@/app/(app)/rules/actions";
import { DEFAULT_RULE_SETTINGS } from "@/lib/rules/defaults";
import { formatUtcDateTime } from "@/lib/report/format";
import { formatRuleMoney } from "@/lib/rules/format";
import {
  defaultRuleFormValues,
  ruleSettingsToFormValues,
} from "@/lib/rules/form";
import type {
  RuleFieldErrors,
  RuleFieldKey,
  RuleFormValues,
  RuleSnapshot,
  SaveRulesActionState,
} from "@/lib/rules/types";

import { FixedSafeguards } from "./fixed-safeguards";
import { RuleField } from "./rule-field";
import { RulesSection } from "./rules-section";

const INITIAL_STATE: SaveRulesActionState = { status: "idle" };
const DEFAULT_VALUES = defaultRuleFormValues();

type FieldDefinition = {
  key: RuleFieldKey;
  label: string;
  help: string;
  unit: "%" | "pp" | "INR" | "days";
  min: number;
  max: number;
  step: number;
  inputMode?: "decimal" | "numeric";
};

const TOLERANCE_FIELDS: FieldDefinition[] = [
  {
    key: "poAmountTolerancePct",
    label: "PO amount tolerance",
    help: "Allowed overage above the remaining PO balance. The effective tolerance is the greater of this percentage and the minimum below.",
    unit: "%",
    min: 0,
    max: 25,
    step: 0.1,
  },
  {
    key: "poAmountToleranceMinCents",
    label: "Minimum PO tolerance",
    help: "Floor applied when the percentage produces a smaller amount.",
    unit: "INR",
    min: 0,
    max: 100_000,
    step: 0.01,
  },
  {
    key: "linePriceTolerancePct",
    label: "Line price tolerance",
    help: "Maximum unit-price variance allowed on an invoice line matched to a PO line. Bundled line matching is unchanged.",
    unit: "%",
    min: 0,
    max: 25,
    step: 0.1,
  },
  {
    key: "arithmeticToleranceCents",
    label: "Arithmetic tolerance",
    help: "Maximum difference allowed when quantity × unit price is compared with the line amount, or when totals are compared with line sums.",
    unit: "INR",
    min: 0,
    max: 1,
    step: 0.01,
  },
];

const MATCHING_FIELDS: FieldDefinition[] = [
  {
    key: "vendorMatchMinScore",
    label: "Vendor match minimum",
    help: "Minimum fuzzy-match score for an extracted vendor. Exact names and aliases still score 100%.",
    unit: "%",
    min: 50,
    max: 100,
    step: 0.1,
  },
  {
    key: "vendorAmbiguityMargin",
    label: "Vendor ambiguity margin",
    help: "Required gap between the top two vendor candidates. A smaller gap routes to review.",
    unit: "pp",
    min: 0,
    max: 50,
    step: 0.1,
  },
  {
    key: "poInferenceMinScore",
    label: "PO inference minimum",
    help: "Minimum score for an inferred PO. Explicit PO references bypass this score but still run balance and vendor checks.",
    unit: "%",
    min: 50,
    max: 100,
    step: 0.1,
  },
  {
    key: "poInferenceMinMargin",
    label: "PO inference margin",
    help: "Required gap between the top two PO candidates. A smaller gap routes to review as ambiguous.",
    unit: "pp",
    min: 0,
    max: 50,
    step: 0.1,
  },
];

const DECISION_FIELDS: FieldDefinition[] = [
  {
    key: "autoApproveMinConfidence",
    label: "Auto-approve minimum confidence",
    help: "Minimum final confidence for auto-approval when no review or reject reason exists. Fixed safeguards still apply.",
    unit: "%",
    min: 50,
    max: 100,
    step: 0.1,
  },
  {
    key: "duplicateWindowDays",
    label: "Duplicate lookback window",
    help: "How far back duplicate checks look from the new run's creation time.",
    unit: "days",
    min: 1,
    max: 3_650,
    step: 1,
    inputMode: "numeric",
  },
];

function defaultDisplay(
  key: RuleFieldKey,
  unit: FieldDefinition["unit"],
): string {
  const value = DEFAULT_VALUES[key];

  switch (unit) {
    case "%":
      return `${value}%`;
    case "pp":
      return `${value} pp`;
    case "INR":
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
      }).format(Number(value));
    case "days":
      return `${value} days`;
  }
}

function FieldGrid({
  fields,
  values,
  errors,
  onChange,
  columns = 2,
}: {
  fields: FieldDefinition[];
  values: RuleFormValues;
  errors: RuleFieldErrors;
  onChange: (key: RuleFieldKey, value: string) => void;
  columns?: 1 | 2;
}) {
  return (
    <div
      className={
        columns === 2
          ? "grid gap-4 md:grid-cols-2"
          : "grid gap-4"
      }
    >
      {fields.map((field) => (
        <RuleField
          key={field.key}
          name={field.key}
          label={field.label}
          value={values[field.key]}
          onChange={(value) => onChange(field.key, value)}
          help={field.help}
          defaultValue={defaultDisplay(field.key, field.unit)}
          unit={field.unit}
          min={field.min}
          max={field.max}
          step={field.step}
          inputMode={field.inputMode}
          error={errors[field.key]}
        />
      ))}
    </div>
  );
}

function ActionMessage({
  state,
}: {
  state: SaveRulesActionState;
}) {
  if (state.status === "idle") {
    return null;
  }

  if (state.status === "saved") {
    return (
      <div
        role="status"
        className="rounded-lg border border-approved-border bg-approved-bg px-3 py-2 text-small text-foreground"
      >
        {state.message}
      </div>
    );
  }

  if (state.status === "unchanged") {
    return (
      <div
        role="status"
        className="rounded-lg border border-border bg-muted/20 px-3 py-2 text-small text-foreground"
      >
        {state.message}
      </div>
    );
  }

  if (state.status === "conflict") {
    return (
      <div
        role="alert"
        className="rounded-lg border border-review-border bg-review-bg px-3 py-2 text-small text-foreground"
      >
        <p>{state.message}</p>
        <Link
          href="/rules"
          className="mt-1 inline-block font-medium text-primary hover:underline"
        >
          Reload rules
        </Link>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="rounded-lg border border-rejected-border bg-rejected-bg px-3 py-2 text-small text-foreground"
    >
      {state.message}
    </div>
  );
}

export function RulesForm({
  active: initialActive,
}: {
  active: RuleSnapshot;
}) {
  const [values, setValues] = useState<RuleFormValues>(() =>
    ruleSettingsToFormValues(initialActive.settings),
  );
  const [state, formAction, pending] = useActionState(
    saveRulesAction,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.status !== "invalid") {
      return;
    }

    const form = formRef.current;

    if (!form) {
      return;
    }

    const firstInvalid = form.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );

    (firstInvalid ?? formErrorRef.current)?.focus();
  }, [state]);

  const active =
    state.status === "saved" || state.status === "unchanged"
      ? state.snapshot
      : initialActive;

  const errors: RuleFieldErrors =
    state.status === "invalid" ? state.errors : {};
  const sourceLabel =
    active.source === "settings"
      ? `Saved ${formatUtcDateTime(active.savedAt)}`
      : "Built-in defaults";

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            variant={
              active.source === "settings" ? "info" : "neutral"
            }
          >
            Rules v{active.version}
          </StatusBadge>
          <p className="text-small font-medium text-foreground">
            {sourceLabel}
          </p>
        </div>
        <p className="mt-2 max-w-[70ch] text-small text-muted-foreground">
          Changes apply to new runs only. Existing runs keep the
          rules version and snapshot they started with.
        </p>
        {active.source === "defaults" ? (
          <p className="mt-1 text-micro text-muted-foreground">
            No saved rules yet. The engine is using built-in
            defaults.
          </p>
        ) : null}
        <div className="mt-3">
          <ActionMessage state={state} />
        </div>
      </section>

      <form
        ref={formRef}
        action={formAction}
        className="space-y-6"
      >
        <input
          type="hidden"
          name="expectedVersion"
          value={active.version}
        />

        {errors.expectedVersion || errors.form ? (
          <div
            ref={formErrorRef}
            role="alert"
            tabIndex={-1}
            className="rounded-lg border border-rejected-border bg-rejected-bg px-3 py-2 text-small text-foreground outline-none"
          >
            {errors.expectedVersion ?? errors.form}
          </div>
        ) : null}

        <RulesSection
          id="tolerances"
          title="Tolerances"
          description="Amount and arithmetic limits used to decide whether an invoice is within policy."
          icon={SlidersHorizontal}
        >
          <FieldGrid
            fields={TOLERANCE_FIELDS}
            values={values}
            errors={errors}
            onChange={(key, value) =>
              setValues((current) => ({
                ...current,
                [key]: value,
              }))
            }
          />
          <p className="rounded-lg bg-surface-inset px-3 py-2 text-micro text-muted-foreground">
            The effective PO tolerance is the greater of the
            percentage of the PO total and the minimum amount.
            {` Built-in default: ${(DEFAULT_RULE_SETTINGS.poAmountTolerancePct * 100).toFixed(1)}% / ${formatRuleMoney(DEFAULT_RULE_SETTINGS.poAmountToleranceMinCents)}.`}
          </p>
        </RulesSection>

        <RulesSection
          id="matching-thresholds"
          title="Matching thresholds"
          description="Advanced scoring gates for vendor and PO inference. The defaults are tuned for the demo corpus."
          icon={Search}
        >
          <FieldGrid
            fields={MATCHING_FIELDS}
            values={values}
            errors={errors}
            onChange={(key, value) =>
              setValues((current) => ({
                ...current,
                [key]: value,
              }))
            }
          />
        </RulesSection>

        <RulesSection
          id="decision-policy"
          title="Decision policy"
          description="Confidence and duplicate behavior applied after validation and matching."
          icon={ChartColumn}
        >
          <FieldGrid
            fields={DECISION_FIELDS}
            values={values}
            errors={errors}
            onChange={(key, value) =>
              setValues((current) => ({
                ...current,
                [key]: value,
              }))
            }
          />
        </RulesSection>

        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-micro text-muted-foreground">
            Reset fills the form with v1 defaults. It does not change
            the active rules until you save.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setValues(DEFAULT_VALUES)}
              disabled={pending}
            >
              Reset to defaults
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={pending}
            >
              {pending ? "Saving…" : "Save rules"}
            </Button>
          </div>
        </div>
      </form>

      <FixedSafeguards />
    </div>
  );
}
