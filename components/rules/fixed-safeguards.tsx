import { ShieldCheck } from "lucide-react";

import { RulesSection } from "./rules-section";

const SAFEGUARDS = [
  "A non-invoice document is rejected.",
  "A duplicate file hash or duplicate vendor + invoice number is rejected.",
  "A blocked vendor is rejected.",
  "A closed or canceled purchase order is rejected.",
  "Missing critical fields route to review.",
  "Unknown or pending vendors route to review.",
  "Vendor ambiguity, PO ambiguity, vendor/PO mismatch, PO overage, arithmetic mismatch, line variance, and quantity excess route to review.",
  "Any unexpected processing failure routes to review with PROCESSING_ERROR; it never auto-approves.",
  "Only auto-approved runs consume PO balance.",
];

export function FixedSafeguards() {
  return (
    <RulesSection
      id="fixed-safeguards"
      title="Fixed safeguards"
      description="These policies cannot be disabled from this page."
      icon={ShieldCheck}
    >
      <p className="text-small text-muted-foreground">
        Rules can tune thresholds; they cannot turn a reject or review
        into an approval when a safeguard applies.
      </p>
      <ul className="space-y-2">
        {SAFEGUARDS.map((safeguard) => (
          <li
            key={safeguard}
            className="flex items-start gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2 text-small text-foreground"
          >
            <span
              aria-hidden="true"
              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground"
            />
            {safeguard}
          </li>
        ))}
      </ul>
      <p className="text-micro text-muted-foreground">
        The upload cap remains 4 MB and is not editable here.
      </p>
    </RulesSection>
  );
}
