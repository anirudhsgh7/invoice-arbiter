import type { Metadata } from "next";

import { LandingHeader } from "@/components/landing/landing-header";
import { LandingHero } from "@/components/landing/landing-hero";
import {
  BottomCta,
  EdgeCases,
  HowItWorks,
} from "@/components/landing/landing-sections";
import "@/components/landing/landing.css";

export const metadata: Metadata = {
  title: {
    absolute: "Invoice Arbiter — From invoice PDF to auditable decision",
  },
  description:
    "Invoice Arbiter extracts invoice fields, reconciles open purchase orders and tolerance rules, and returns an explainable decision with a full audit trail.",
};

export default function LandingPage() {
  return (
    <div className="ia-landing">
      <a className="ia-skip" href="#ia-main">
        Skip to content
      </a>
      <LandingHeader />
      <main id="ia-main">
        <LandingHero />
        <HowItWorks />
        <EdgeCases />
        <BottomCta />
      </main>
    </div>
  );
}
