import { LandingCta } from "./landing-cta";
import { landingEdgeCases } from "@/lib/landing/demo-cases";

const steps = [
  {
    number: "01",
    title: "Extract & Normalize",
    body: "Parses PDF text and line items into structured vendor, date, PO reference, and total fields.",
  },
  {
    number: "02",
    title: "Reconcile & Validate",
    body: "Cross-checks approved vendors, open PO balances, split-invoice cumulative spend, and arithmetic tolerances.",
  },
  {
    number: "03",
    title: "Decide & Explain",
    body: "Assigns Auto-approved, Needs review, or Rejected with human-readable rule flags and traceable reasoning.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="ia-section"
      aria-labelledby="ia-how-title"
    >
      <div className="ia-shell">
        <div className="ia-section__head">
          <h2 id="ia-how-title" className="ia-h2">
            How it works
          </h2>
        </div>

        <div className="ia-steps">
          <span className="ia-steps__rail" aria-hidden="true">
            <span className="ia-steps__fill" />
          </span>

          {steps.map((step) => (
            <article className="ia-step" key={step.number}>
              <span className="ia-step__number">{step.number}</span>
              <h3 className="ia-step__title">{step.title}</h3>
              <p className="ia-step__body">{step.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function EdgeCases() {
  return (
    <section
      id="edge-cases"
      className="ia-section"
      aria-labelledby="ia-edge-title"
    >
      <div className="ia-shell">
        <div className="ia-section__head">
          <h2 id="ia-edge-title" className="ia-h2">
            Handled edge cases
          </h2>
        </div>

        <div className="ia-cases">
          {landingEdgeCases.map((edgeCase) => (
            <article className="ia-case" key={edgeCase.title}>
              <div className="ia-case__statuses">
                {edgeCase.statuses.map((status) => (
                  <span
                    className={`ia-badge ia-badge--${status.tone}`}
                    key={status.label}
                  >
                    {status.label}
                  </span>
                ))}
              </div>
              <h3 className="ia-case__title">{edgeCase.title}</h3>
              <p className="ia-case__body">{edgeCase.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BottomCta() {
  return (
    <section className="ia-bottom" aria-labelledby="ia-bottom-title">
      <div className="ia-shell">
        <div className="ia-bottom__panel">
          <h2 id="ia-bottom-title" className="ia-bottom__title">
            Ready to inspect runs or test an edge-case PDF?
          </h2>
          <LandingCta href="/dashboard" variant="light">
            Launch Invoice Arbiter
          </LandingCta>
        </div>
      </div>
    </section>
  );
}
