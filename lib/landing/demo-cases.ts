export type LandingDecision =
  | "auto_approved"
  | "needs_review"
  | "rejected";

export type LandingStatusTone = "approved" | "review" | "rejected";

export type LandingPipelineCase = {
  invoiceNumber: string;
  amountCents: number;
  decision: LandingDecision;
  reasonCode:
    | "ALL_CHECKS_PASSED"
    | "ARITHMETIC_MISMATCH"
    | "DUPLICATE_INVOICE_NUMBER";
  reasonLabel: string;
};

/**
 * Public-safe landing projection for the three illustrative records.
 *
 * These are fictional demo records, not live runs. Keep the values aligned
 * with scripts/lib/seed-data.ts; tests/landing/content.test.ts fails if the
 * showing data drifts from the seeded source of truth. This module must stay
 * free of server-only imports so the pipeline graphic can render on the client.
 */
export const landingPipelineCases: LandingPipelineCase[] = [
  {
    invoiceNumber: "BP-1184",
    amountCents: 2_500_000,
    decision: "needs_review",
    reasonCode: "ARITHMETIC_MISMATCH",
    reasonLabel: "Arithmetic mismatch",
  },
  {
    invoiceNumber: "RL-3328",
    amountCents: 19_500_000,
    decision: "auto_approved",
    reasonCode: "ALL_CHECKS_PASSED",
    reasonLabel: "All checks passed",
  },
  {
    invoiceNumber: "SC-7710",
    amountCents: 39_000_000,
    decision: "rejected",
    reasonCode: "DUPLICATE_INVOICE_NUMBER",
    reasonLabel: "Duplicate invoice",
  },
];

export type LandingEdgeStatus = {
  label: string;
  tone: LandingStatusTone;
};

export type LandingEdgeCase = {
  title: string;
  statuses: LandingEdgeStatus[];
  description: string;
};

export const landingEdgeCases: LandingEdgeCase[] = [
  {
    title: "Clean PO Match",
    statuses: [{ label: "Auto-approved", tone: "approved" }],
    description:
      "Vendor, PO, total, and line items all reconcile within policy.",
  },
  {
    title: "Arithmetic Mismatch",
    statuses: [{ label: "Needs review", tone: "review" }],
    description:
      "The extracted total does not reconcile with the line-item subtotal.",
  },
  {
    title: "Missing Invoice Date",
    statuses: [{ label: "Needs review", tone: "review" }],
    description:
      "A required field is absent, so the run cannot auto-approve.",
  },
  {
    title: "Split PO Overrun",
    statuses: [{ label: "Needs review", tone: "review" }],
    description:
      "Cumulative invoices exceed the remaining PO balance plus tolerance.",
  },
  {
    title: "Duplicate Invoice",
    statuses: [{ label: "Rejected", tone: "rejected" }],
    description:
      "The normalized invoice number matches a previously approved run.",
  },
  {
    title: "Blocked / Pending Vendor",
    statuses: [
      { label: "Blocked → Rejected", tone: "rejected" },
      { label: "Pending → Needs review", tone: "review" },
    ],
    description:
      "Blocked vendors are rejected; pending vendors route to review.",
  },
];
