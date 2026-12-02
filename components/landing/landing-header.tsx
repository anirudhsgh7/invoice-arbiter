import { LandingCta } from "./landing-cta";
import { ZampLogo } from "./zamp-logo";

export function LandingHeader() {
  return (
    <header className="ia-header">
      <div className="ia-shell ia-header__inner">
        <div className="ia-brand">
          <ZampLogo />
          <span className="ia-brand__divider" aria-hidden="true" />
          <span className="ia-brand__product">Invoice Arbiter</span>
        </div>

        <div className="ia-header__actions">
          <nav className="ia-header__nav" aria-label="Landing sections">
            <a className="ia-header__link" href="#how-it-works">
              How it works
            </a>
            <a className="ia-header__link" href="#edge-cases">
              Edge cases
            </a>
          </nav>
          <LandingCta href="/dashboard" size="compact">
            Open Demo
          </LandingCta>
        </div>
      </div>
    </header>
  );
}
