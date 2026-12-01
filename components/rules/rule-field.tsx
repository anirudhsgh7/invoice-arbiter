"use client";

import { useId } from "react";

type RuleFieldProps = {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  help: string;
  defaultValue: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  inputMode?: "decimal" | "numeric";
  error?: string;
};

export function RuleField({
  name,
  label,
  value,
  onChange,
  help,
  defaultValue,
  unit,
  min,
  max,
  step,
  inputMode = "decimal",
  error,
}: RuleFieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;

  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <label
          htmlFor={id}
          className="text-small font-medium text-foreground"
        >
          {label}
        </label>
        <span className="text-micro text-muted-foreground">
          Default: {defaultValue}
        </span>
      </div>

      <div className="relative">
        <input
          id={id}
          name={name}
          type="number"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          min={min}
          max={max}
          step={step}
          inputMode={inputMode}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${helpId}${error ? ` ${errorId}` : ""}`}
          className="h-9 w-full rounded-md border border-border bg-background px-3 pr-16 font-mono text-[13px] tabular-nums text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
        />
        <span
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-micro text-muted-foreground"
          aria-hidden="true"
        >
          {unit}
        </span>
      </div>

      <p
        id={helpId}
        className="text-micro text-muted-foreground"
      >
        {help}
      </p>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-micro text-rejected"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
