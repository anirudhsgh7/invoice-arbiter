import { LandingCta } from "./landing-cta";
import { PipelineVisual } from "./pipeline-visual";

export function LandingHero() {
  return (
    <section className="ia-hero" aria-labelledby="ia-hero-title">
      <div className="ia-shell ia-hero__grid">
        <div className="ia-hero__copy">
          <h1 id="ia-hero-title" className="ia-h1">
            From messy invoice PDFs to auditable payment decisions.
          </h1>
          <p className="ia-lede">
            Extracts structured fields from native and scanned vendor invoices,
            validates them against open purchase orders and tolerance rules,
            and outputs an explainable decision with a full audit trail.
          </p>

          <div className="ia-hero__actions">
            <LandingCta href="/dashboard">Open Dashboard</LandingCta>
            <LandingCta href="/runs/new" variant="secondary">
              Test an Invoice
            </LandingCta>
          </div>
        </div>

        <div className="ia-hero__visual">
          <PipelineVisual />
        </div>
      </div>
    </section>
  );
}
