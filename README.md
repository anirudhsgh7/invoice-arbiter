# Invoice Arbiter

AI-assisted invoice processing with deterministic decisions and a visible audit trail.

Built for the Zamp AI Solutions Analyst case study — PS-1 (Finance / AP).

> **Status:** Phases 1–14 and the 14a–14k UI, data, and localization work are implemented and verified. Phase 14d applies a coordinated design-system and cross-route refinement; Phase 14e moves the workspace dashboard to `/dashboard`; Phase 14f replaces the ZAMP-only cover with a product-focused landing page for Invoice Arbiter; Phase 14g refines the hero pipeline spacing and motion; Phase 14h trims the landing copy and finishes the decision-card proportion; Phase 14k localizes the demo to Indian vendors and INR. Upload validation, fail-closed provider errors, accessibility, the full scenario matrix, and the 15-case extraction eval remain complete. Deployment and the demo package are next.

## What it is

Invoice Arbiter is designed to take a vendor invoice PDF, extract its contents, match it against a purchase order, and produce a reasoned decision:

- `AUTO_APPROVED`
- `NEEDS_REVIEW`
- `REJECTED`

The governing principle is simple: **AI extracts, rules decide.** The extraction model never approves or rejects an invoice. Every check, reason, and stage will be visible.

## Stack

- Next.js 16 (App Router, TypeScript strict)
- Tailwind CSS 4 + shadcn/ui
- `radix-nova` shadcn preset and the `@efferd` registry; dashboard presentation adapted from the `@efferd/dashboard-3` block
- Neon Postgres + Drizzle ORM
- Lucide icons
- Recharts for the dashboard trend chart; Framer Motion installed for upcoming phases
- Google Gemini via the Vercel AI SDK 7 and `@ai-sdk/google`
- Fixtures: `pdf-lib` + `sharp`; PDF reading and extraction verification: `unpdf`
- Tests: Vitest for deterministic validation, matching, decision, stream-contract, run-state, upload, retry, report-normalization, formatting, audit-export, dashboard-metric, procurement-ledger, and rule-settings tests

## Getting started

Prerequisites:

- Node.js 22+
- npm
- A Neon account and Postgres project
- A Google Gemini API key for extraction

```bash
npm install
cp .env.example .env.local
# Fill in the pooled and direct Neon connection strings
# Add a Google Gemini API key for extraction
npm run db:migrate
npm run demo:reset
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled Neon connection used by the Next.js server runtime |
| `DATABASE_URL_UNPOOLED` | Direct Neon connection used by migrations, reset, and verification |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Server-side Google Gemini key used for invoice extraction |
| `GEMINI_MODEL` | Optional model override; defaults to `gemini-3.5-flash-lite` |
| `DB_LOG_QUERIES` | Optional: set to `true` to log SQL in local development |

Both database URLs must include `sslmode=require` (or a stricter mode). The pooled host contains `-pooler`; the direct host does not.

## Database

Recommended Neon setup:

- One project.
- A `dev` branch for local development.
- A `main` branch reserved for the deployed demo.
- PostgreSQL 16+ (Neon's current default is preferred).

Migrations are generated from `lib/db/schema/index.ts` and committed under `drizzle/`.

### Migration workflow

```bash
npm run db:generate   # generate SQL from schema changes
# review the generated migration
npm run db:migrate    # apply pending migrations
npm run db:check      # confirm tables and enums exist
npm run db:verify     # transactional CRUD/constraint checks, always rolled back
```

Do not use `drizzle-kit push` against a shared or production database. Never edit an applied migration; add a new one.

### Reset and seed

```bash
npm run db:reset            # interactive; type RESET to confirm
npm run db:reset -- --force # non-interactive local reset
npm run db:seed             # seed only an empty database
npm run db:seed -- --force  # replace domain data
npm run demo:reset          # full local reset + seed
```

Reset drops the `public` and `drizzle` schemas, recreates them, and re-applies all migrations. It refuses to run in production unless `ALLOW_PROD_RESET=1` is set. **This deletes all data.**

### Domain schema

| Table | Purpose |
| --- | --- |
| `vendors` | Vendor identities, aliases, and approval status |
| `purchase_orders` | PO header, vendor, amount, and status |
| `po_line_items` | PO line items and quantities |
| `runs` | One invoice submission, extraction, matching, decision, and audit metadata |
| `run_events` | Ordered pipeline events for the live run view and audit trail |
| `settings` | Versioned rule and tolerance values |

Conventions:

- Money is stored as integer cents in `bigint` columns; the demo corpus is INR and the purchase-order currency defaults to `INR`.
- Invoice/PO dates use `date`; timestamps use `timestamptz`.
- The original PDF is stored as base64 text in Postgres for the demo (4 MB cap). This is a deliberate demo tradeoff, not a production file-storage recommendation.
- Duplicate detection uses `file_hash` and `(vendor_id, normalized_invoice_number)`; duplicate submissions create a new run linked to the original.

## Currency and locale

- All demo data is INR. The UI uses `₹` and Indian digit grouping (`en-IN`, e.g. `₹36,35,000`).
- Dashboard KPI values use compact Indian notation (`₹36.35L`, `₹24.52L`); tables, ledgers, reports, and landing cards use full grouping.
- Generated sample and historical PDFs print `INR 4,72,000.00` rather than `₹`, because `pdf-lib`'s standard fonts cannot encode the rupee glyph. No font asset or new dependency is used.
- Money stays integer cents through parsing, validation, matching, decisions, ledgers, and storage. Formatting is display-only; there is no FX conversion.

## Sample corpus

Ten committed PDFs live in `public/samples/`:

| Sample | Scenario | Expected |
| --- | --- | --- |
| `01-sundara-clean.pdf` | Clean digital invoice, explicit PO-1042, ₹4,72,000 | Auto-approved |
| `02-meghdoot-scan-missing-number.pdf` | Image-only scan, missing invoice number, ₹3,54,000 | Needs review |
| `03-brightline-duplicate.pdf` | Duplicate of seeded `BL-8841`, ₹1,24,000 | Rejected |
| `04-cascade-split-overrun.pdf` | Split invoice over PO-3011 remaining, ₹6,30,000 | Needs review |
| `05-meridian-ambiguous-po.pdf` | Implied PO with near-tied candidates, ₹8,41,000 | Needs review |
| `06-cascade-price-variance.pdf` | PO line 8.3% below the ordered price, ₹5,50,000 | Needs review |
| `07-meghdoot-quantity-mismatch.pdf` | 11,000 units against a 10,000-unit PO line, ₹3,20,000 | Needs review |
| `08-meghdoot-gst-mismatch.pdf` | GST added correctly but printed total is ₹4,000 high | Needs review |
| `09-sundara-missing-po.pdf` | Explicit `PO-9999` that does not exist, ₹1,18,000 | Needs review |
| `10-sahyadri-closed-po.pdf` | Invoice against closed `PO-6004`, ₹1,48,000 | Rejected |

```bash
npm run samples:generate   # regenerate committed PDFs
npm run samples:verify     # validate size, text layer, hashes, and catalog
```

The seeded dataset contains 10 Indian vendors, 11 purchase orders, 12 historical runs, and 108 run events. The duplicate original, split-invoice prior, and closed-PO history are seeded deliberately so the demo scenarios work without running earlier invoices live. Vendors store GSTIN-style tax IDs and country `IN`; the schema is unchanged.

Sample metadata and expected outcomes live in `lib/samples/`. The catalog is shared by future UI and tests and does not import server-only code.

## Extraction

`POST /api/runs` accepts one PDF upload or one committed sample ID and returns an NDJSON event stream:

```bash
curl -N -X POST http://localhost:3000/api/runs -F "sampleId=happy"
curl -N -X POST http://localhost:3000/api/runs -F "file=@invoice.pdf;type=application/pdf"
```

Intake validates the PDF, computes its SHA-256, and stores the original bytes. The run row is created as `processing` before extraction. `unpdf` reads the text layer; digital invoices use the Gemini text path, while image-only scans send the PDF to Gemini's vision path. The model returns a schema-constrained extraction with per-field confidence and evidence. The same request then validates, matches, decides, records the terminal state, and closes the stream.

```bash
npm run extract:samples              # verify extraction + matching + decision for all ten samples
npm run extract:samples -- --sample missing-number-scan
npm run extract:samples -- --json    # print sanitized extraction, matching, and decision JSON
```

The extraction prompt (`extract-v2`) expects Indian tax invoices: `₹`, `INR`, or `Rs.` map to currency `INR`, CGST + SGST or IGST are returned as the combined tax amount, and GSTIN/PAN remain identifier text rather than new extraction fields. The extraction CLI never writes to the database. It asserts the catalog's exact vendor, invoice number, PO reference, dates, line amounts, and totals, loads the seeded matching dataset to assert vendor/PO matches, balances, and candidates, and runs the deterministic decision engine to assert final outcomes. The Meghdoot scan must use vision and return no invoice number; the Meridian invoice must return no PO reference and must not be forced onto a PO.

## Validation

Phase 5 normalizes the extraction and checks it before matching:

- Vendor names, invoice numbers, PO references, currencies, quantities, and dates are canonicalized.
- Required fields and the document type are checked.
- Line, subtotal, and invoice-total arithmetic are checked in integer cents with a 5-cent tolerance.
- Tax modes (`separated`, `included`, `exempt`, `unknown`) and date sanity are checked.
- Coverage, evidence, model confidence, and extraction quality are scored.
- The result is persisted in `runs.validation_json` with a check ledger and issue list.
- `runs.normalized_invoice_number` is populated for duplicate detection; no decision is made in Phase 5.

Validation is deterministic and never calls an LLM. Unit tests:

```bash
npm run test:validation
```

The Meghdoot scan validates as `MISSING_INVOICE_NUMBER` and requires review; the GST-mismatch sample validates as `ARITHMETIC_MISMATCH`; the clean, duplicate, split, ambiguous, price-variance, quantity, missing-PO, and closed-PO samples validate without unrelated issues.

## Matching

Phase 6 resolves the validated invoice to a vendor and purchase order:

- Vendor names match through normalized names, aliases, and deterministic fuzzy scoring, with approved/pending/blocked status.
- Explicit PO references are looked up and checked for vendor, currency, and PO status.
- When no PO is referenced, open POs are scored by remaining amount, date, and line similarity.
- Ambiguous matches are ranked and refused rather than guessed.
- Prior approved spend is aggregated to compute remaining balance, tolerance, cumulative overage, and over-tolerance amount.
- Invoice lines match PO lines one-to-one or through a bundled-line fallback; price and quantity variance are recorded.
- `runs.vendor_id`, `runs.po_id`, and `runs.match_json` are persisted; no decision is made in Phase 6.

The split sample reports a ₹30,000 cumulative overage on PO-3011 (₹24,000 tolerance, ₹6,000 beyond tolerance). The ambiguous sample returns PO-5018 and PO-5021 as near-tied candidates without assigning a PO; the price-variance sample flags `LINE_PRICE_VARIANCE` without an over-balance reason.

```bash
npm run test:matching
```

## Decisions

Phase 7 turns matching into a deterministic decision:

- Duplicate detection by file hash and vendor + normalized invoice number, with original-run linking.
- Fail-closed priority: only a non-invoice document, duplicate, blocked vendor, or closed/canceled PO can reject.
- Missing fields, low confidence, vendor uncertainty, PO uncertainty, over-balance, arithmetic, and line variances require review.
- Final confidence uses extraction quality, vendor match, PO match, and arithmetic consistency.
- Every decision carries ordered reasons, a plain-English rationale, and a next action.
- Completed runs persist `decision`, `confidence`, `reasons_json`, `next_action`, `duplicate_of_run_id`, and `completed_at`.

```bash
npm test
```

The Meghdoot scan requires review for its missing invoice number; the duplicate sample is rejected and linked to the seeded `BL-8841` original; the split, ambiguous, GST-mismatch, missing-PO, price-variance, and quantity samples require review; the closed-PO sample is rejected.

## Run streaming

Phase 8 makes one request the unit of execution and audit:

- Intake creates a `processing` run before any model call.
- The endpoint returns `application/x-ndjson` immediately and streams `run_created`, started/completed or failed events for `intake → read → extract → validate → match → decide → record`, and one terminal `result`.
- Every event is persisted to `run_events` before it is enqueued, with a contiguous 1-based `seq`.
- Stage durations live in `run_events.duration_ms`; model, prompt version, rules version, and token usage are recorded on the run and extract events.
- Gemini attempt logs expose retries and rate-limit waits. The two-attempt, 30/45-second policy is unchanged.
- Post-intake read, extraction, validation, matching, or decision failures persist `completed` + `needs_review` with `PROCESSING_ERROR`; they can never become approvals.
- Duplicate detection excludes the current run and only considers completed prior runs, so a run cannot match itself.
- `result` and `error` are mutually exclusive terminal events. The record stage and result event are finalized atomically with the run row.

`X-Run-Id`, `Cache-Control: no-store, no-transform`, and `X-Accel-Buffering: no` are sent with the stream. The terminal `result` or `error` event is authoritative after the `200` status.

## Live run UI

Phase 9 connects `/runs/new` to the real stream:

- The upload dropzone accepts one PDF up to 4 MB and validates type and size before sending.
- The simulated AP inbox shows the ten prepared samples with scenario, sender, subject, received time, and file metadata. The catalog's `sourceEmail` fields are surfaced; expected outcomes and invoice fixtures stay server-side.
- One request consumes NDJSON incrementally. The client validates the content type, envelope, run ID, sequence, terminal event, and chunk boundaries.
- The vertical stepper shows Intake, Read, AI Extract, Validate, Match, Decide, and Record with live status, real durations, skipped stages, and expandable summaries.
- The event log auto-scrolls while the user is at the bottom and offers “Jump to latest” after scrolling up.
- The decision card shows the real status, confidence, amount, vendor, PO, reasons, next action, duplicate link, model/prompt/rules metadata, and a link to `/runs/[id]`.
- Invalid files, HTTP errors, network failures, malformed streams, incomplete streams, timeouts, and terminal errors render explicit error states with retry and start-over actions.
- Retry creates a new run; duplicate rules still apply. There is no fake client-side cancellation.
- The layout is keyboard operable and responsive at 1440, 1280, 1024, 768, and 390 px.

`View full report` links to the full report. Live UI logic is covered by pure stream-decoder, reducer, and upload/format tests, with browser verification for the visible flow.

## Run report

Phase 10 turns `/runs/[id]` into the explainability surface:

- A decision banner shows the stored status, confidence, rationale, reasons, next action, invoice, vendor, PO, total, and provenance. The report never infers a decision from checks or reasons.
- The check ledger shows every recorded validation check with pass/warning/fail/skipped, message, evidence, and selected details.
- Extracted fields show per-field value, confidence, evidence, and whether the value came from the extraction or the run record.
- Invoice lines appear with totals and an invoice-to-PO line match table. Single, bundled, unmatched, and not-recorded cases are explicit.
- The invoice-vs-PO panel shows the decision-time billed, remaining, tolerance, and overage when recorded, or the current PO position when the historical run did not store it.
- A duplicate decision links to the original run. A pipeline timeline and an audit card expose the model, prompt, rules version, file hash, and event trail.
- The original PDF is served inline by `GET /api/runs/[id]/file`; `?download=1` returns an attachment.
- `GET /api/runs/[id]/audit` downloads the structured audit JSON, including the raw persisted JSON and event data. The PDF bytes are excluded.
- Seeded historical runs use a reduced fixture shape. The report labels them “Seeded demo history”, maps the legacy checks, marks missing evidence as “Not recorded”, and never fabricates line matches or decision-time balances.
- Malformed JSON, processing runs, failed runs, missing records, and invalid IDs render safe states; the segment error boundary shows a generic recovery card without leaking database details.
- No migration, pipeline change, prompt change, sample PDF change, or new dependency was needed.

## Dashboard

Phase 11 made `/` the operations view; Phase 14a redesigned it using shadcn and the visual patterns of the Efferd `dashboard-3` block:

- Four KPI cards show invoices processed, auto-approved rate, INR value processed (with approved value), and exceptions, with semantic accent bars and the review/rejected split. All values come from completed decisions in the database.
- The decision trend is a 160px stacked 14-day chart anchored to the latest completed decision. Its header carries an inline Approved / Review / Rejected totals legend, and its compact hover tooltip shows the date and exact counts. The Y-axis is integer-only and capped at the highest daily total; columns are 20px wide with rounded crowns in the green/amber/red chart palette. Zero-count days remain in a visually hidden daily-counts table for assistive technology. It does not animate.
- The runs table shows invoice, vendor, PO, amount, status, and date, newest first. Rows are fully clickable and link to `/runs/[id]`; the PDF filename is available on hover. At compact widths it becomes simplified run cards.
- Status filters and literal search are URL-driven (`?status=approved&q=sundara`) and update immediately, with a short debounce on search. They affect the runs table only. The KPIs, trend, exceptions queue, and PO summary stay global.
- The exceptions queue shows the four newest exceptions with humanized reason labels, compact amounts, short dates, full report links, and a “View all” filter.
- The PO utilization panel shows the four highest-utilization open POs with compact approved-spend/total values and a Pale Mint track. Bars at 97%+ are amber; lower bars use Money Green. Closed/canceled POs are excluded here; Phase 12 owns the full PO pages.
- Empty, filtered-empty, loading, and database-error states are explicit. The loading skeleton mirrors the redesigned composition; the workspace error boundary hides SQL and stack details.
- The Efferd block’s customer-support demo data, fake deltas, remote avatars, widgets, and app-shell components are not used. The applied pieces are the card/chart/table composition and shadcn primitives (`chart`, `table`, `input`, `skeleton`) bound to Invoice Arbiter’s real dashboard view model.
- Seed expectations: 12 processed, 7 approved (58.3%), ₹36,35,000 processed, ₹24,52,000 approved, 5 exceptions, trend 7/3/2 over Nov 9–22, 2026. The KPI card uses compact `₹36.35L` / `₹24.52L`.
- No migration, pipeline change, prompt change, sample change, or new runtime dependency; Recharts remains at its existing version.

## Purchase orders and vendors

Phase 12 makes procurement context visible:

- `/purchase-orders` lists every PO with its vendor, status, total, approved billed, in-review amount, remaining balance, utilization bar, and issue date. The summary strip and per-PO ledgers use the PO currency; the summary is INR-labelled.
- `/purchase-orders/[id]` shows the PO ledger, line items, vendor identity, and linked runs. Approved runs consume balance; review and rejected runs are separate and clearly labelled. The split-invoice projection is derived “if approved” and never mutates the stored decision or PO.
- `/vendors` lists approved, pending, and blocked vendors in a 1/2/3-column card grid. A single summary bar shows status counts and INR approved spend. Each fully clickable card combines the vendor name and status, one country/tax/alias line (`IN · GSTIN · aka`), and a three-column strip for approved spend, open/total POs, and run count with an amber exception count only when nonzero. `/vendors/[id]` adds the status policy callout, summary, POs, and runs.
- Links are bidirectional: dashboard PO rows → PO detail, PO detail → vendor and runs, run reports → vendor and PO, vendor detail → POs and runs.
- E3 is legible on PO-3011: ₹6,00,000 approved plus CF-2274’s ₹6,30,000 in review projects to ₹12,30,000, ₹30,000 over remaining and ₹6,000 beyond the ₹24,000 tolerance.
- Empty, missing, invalid-ID, closed-PO, pending-vendor, and blocked-vendor states are explicit. No migration, pipeline change, prompt change, sample change, or new dependency was needed.

## Rules and settings

Phase 13 makes the deterministic policy visible and editable:

- `/rules` shows the active policy version with its source (“Built-in defaults” or a saved timestamp), grouped tolerance, matching, and decision fields, and a read-only fixed-safeguards card.
- The ten editable values are PO amount tolerance and minimum, line price tolerance, arithmetic tolerance, vendor match minimum and margin, PO inference minimum and margin, auto-approve confidence, and duplicate lookback window.
- Saves are validated server-side, reject stale tabs with a version conflict, and only increment the version when a value actually changes.
- New runs resolve the active rules once, use them in validation, matching, duplicate detection, and decision, and store `rules_version` plus the exact `rules_json` snapshot. In-flight and historical runs are unaffected by later edits.
- Run reports show “Rules in effect”; seeded runs state that their exact snapshot was not recorded. The audit JSON includes the snapshot.
- PO and vendor ledgers use the active PO amount tolerance. At the default 2.0%, E3 is ₹6,000 beyond PO-3011’s ₹24,000 tolerance; at 3.0% it has ₹36,000 tolerance and auto-approves; at 1.0% it has ₹12,000 tolerance and is ₹18,000 beyond. The minimum PO tolerance is ₹10,000; arithmetic tolerance is ₹0.05.
- `demo:reset` drops saved rules and returns to built-in v1 defaults.

## Application redesign (Phase 14d)

Phase 14d brings every route into one restrained finance-operations system without changing the pipeline or its data:

- One application frame: Off White canvas, white content surfaces with 1 px borders and 12 px cards, no decorative header medallions or stacked card-within-card composition. The Off White sidebar keeps its Pale Mint active state and 76 px collapsed rail.
- Tighter type and data rhythm: 26 px page titles, compact 12–14 px supporting text, tabular numerals for money and counts, and JetBrains Mono only for identifiers, live event data, and audit detail.
- The dashboard opens with a single four-metric band, then a five-row exception queue with a visible count, a 180 px decision trend with a readable zero baseline, and a compact runs toolbar and table. Approved-only PO utilization stays visually separate from decision value.
- Live intake is one source panel (PDF drop target and AP inbox) beside one live panel with the real stage timeline, event log, and decision card.
- Run reports use a tinted decision header, one evidence column, a compact check ledger, definition-style summaries, and a right rail for PO context, rules, audit metadata, duplicates, and the PDF.
- PO and vendor directories use summary bands and dense tables above `xl`, readable cards below it. Vendor detail now uses PO rows rather than nested cards. Rules keeps its ten editable fields, version/conflict behavior, first-invalid focus, and fixed safeguards.
- Empty, loading, not-found, and error surfaces share the same visual language. No database migration, API, pipeline, decision, sample, seed, or runtime dependency changed. HAPPY still auto-approves; E1, E3, and E4 go to review; E2 is rejected and linked to its original.

## Product landing (Phase 14f)

`/` is a standalone Invoice Arbiter product landing page outside the app shell. The workspace dashboard remains canonical at `/dashboard`.

- The top header is 64 px on the Off White canvas. A replaceable `<ZampLogo />` wordmark slot in cobalt sits left, separated by a hairline from `Invoice Arbiter`; the right side holds section anchors and `Open Demo` → `/dashboard`.
- The hero uses the finance palette and a two-column composition. The left column carries the product promise and the two CTAs (`Open Dashboard` → `/dashboard`, `Test an Invoice` → `/runs/new`). The right column is an animated three-column reconciliation diagram over a faint radial-masked ledger grid.
- Three fictional seeded records illustrate actual outcomes: `BP-1184 · ₹25,000` → Needs review / Arithmetic mismatch; `RL-3328 · ₹1,95,000` → Auto-approved; `SC-7710 · ₹3,90,000` → Rejected / Duplicate invoice. The diagram is labelled as seeded illustration with representative checks, not an execution trace, and never creates a run. Its display projection is checked against `scripts/lib/seed-data.ts`.
- The pipeline motion uses SVG `stroke-dashoffset` pulses and opacity only (Phase 14g removed the invoice float). The outcome card cycles every 3.0 s; the workflow rail draws once in a loop. `prefers-reduced-motion` stops pulses and cycling, shows all three outcomes statically, and keeps the complete diagram readable.
- Three ordered steps (`Extract & Normalize`, `Reconcile & Validate`, `Decide & Explain`) summarize the seven-stage pipeline. Six representative edge-case tiles cover clean match, arithmetic mismatch, missing date, split-PO overrun, duplicate invoice, and blocked/pending vendor outcomes with text-visible status labels; tests confirm that the sample inbox also covers missing invoice number and ambiguous PO.
- The page ends in a Deep Green action strip with a white `Launch Invoice Arbiter` CTA. No footer, extra navigation, fake metrics, customer logos, or invented claims were added.
- `/dashboard`, `/purchase-orders`, `/vendors`, `/rules`, `/runs/new`, and `/runs/[id]` are unchanged. The ZAMP slot is intentionally isolated for an official SVG/PNG swap later.

### Hero pipeline refinement (Phase 14g)

The `/` hero pipeline was tightened without changing its data, copy, or routes:

- The three zones use a 13% left gutter (59.7 px at 1024, 67.1 px at 1440) and a 12.333% right gutter (56.7 px at 1024, 63.6 px at 1440). Invoice cards are 20%, stage nodes 32%, and the decision card 22.667% of the diagram width.
- The three invoice cards feed a horizontal collector spine at `x=166`. The spine runs bottom-to-top into a curved arch that enters stage 01 at top-center; stages 01 → 02 → 03 are chained vertically at `x=294`; stage 03 exits right into a curved sweep to the decision card's bottom-center.
- Ten border port dots and three junction dots sit on the exact card and spine coordinates. The decision card is a `136 × 105.8` landscape rectangle (23% height) centered at `y=230`, so its bottom-center outputs at `(532, 282.9)`. Eight staggered pulses follow the feeders, spine, arch, stage chain, and output.
- Pulses run at 2.3–3.6 s (about 33% faster), the seeded-state cycle is 3.0 s, and the decision card swaps with a 240 ms opacity-only transition. The invoice float was removed so the ports stay aligned; the active invoice uses an opacity ring.
- Only `transform`, `opacity`, and `stroke-dashoffset` animate in the diagram. `pathLength="100"` keeps the 9/91 dash pattern normalized across the new curve lengths. CLS is 0 during state swaps, reduced motion is fully static with all three outcomes visible and fitting inside the stack, and forced colors preserves wires, dots, borders, and statuses.

### Decision card and copy trim (Phase 14h)

- The decision card is a `136 × 105.8` rectangle (`1.29:1`) with 6 px horizontal padding. `Arithmetic mismatch` stays on one line at 1024 and 1440; all three cards fit both axes.
- The hero metadata row (`3-part overview`, `6 representative cases`, `Full audit JSON`), the How It Works note, and the Edge Cases note are removed. Both section heads are heading-only; no replacement copy was added.
- The right gutter is 74 units (`56.7 px` at 1024, `63.6 px` at 1440); the left gutter remains 78 units.

## Hardening and QA

Phase 14 makes the failure behavior explicit:

- Client upload validation now matches the server’s MIME/extension rules and checks the first five `%PDF-` bytes before a request. Renamed text, empty, oversized, and known non-PDF files never reach the API.
- Server intake remains authoritative; pre-stream failures create no run, while corrupt PDFs that pass intake become `completed` + `needs_review` with confidence `0.000` and `PROCESSING_ERROR`/`PDF_PARSE_ERROR`.
- Post-intake processor failures show a “Processing issue” card with timeout, rate-limit, auth, schema, empty, or PDF-specific guidance. Retryable failures offer a new run.
- Completed processing-error reports show a “Processing detail” block; failed runs still show their failure reason.
- Fail-closed tests cover read, extraction, matching, decision, database, and rules failures; no error path emits `ALL_CHECKS_PASSED` or auto-approves.
- HAPPY and E1–E4 pass in the UI; client-side and server-side upload failures were verified separately.
- Accessibility: no serious/critical axe violations, visible focus rings on table regions and disclosures, first-invalid-field focus on the Rules form, keyboard and 200%-zoom checks.
- `npm run eval:invoices` evaluates ten committed samples plus five generated probes with real Gemini calls; `npm run extract:samples` remains the ten-scenario decision regression.
- The client inbox projection is covered by a test that proves expected outcomes and invoice fixtures are not sent to the browser.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting |
| `npm run db:generate` | Generate a Drizzle migration |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:check` | Verify required tables and enums |
| `npm run db:verify` | Verify CRUD, indexes, and foreign keys in a rolled-back transaction |
| `npm run db:seed` | Seed or replace demo domain data |
| `npm run db:reset` | Drop, recreate, and migrate the database |
| `npm run db:studio` | Open Drizzle Studio |
| `npm run samples:generate` | Regenerate the committed sample PDFs |
| `npm run samples:verify` | Verify the sample corpus and catalog |
| `npm run extract:samples` | Verify extraction + matching + decision for all ten samples |
| `npm run eval:invoices` | Run the 15-case real-Gemini extraction eval (10 samples + 5 probes) |
| `npm run test:validation` | Run deterministic normalization and validation unit tests |
| `npm run test:matching` | Run deterministic vendor/PO/line matching unit tests |
| `npm test` | Run all validation, matching, decision, pipeline, run-view, report, dashboard, procurement, rules, intake, read, and error-copy tests |
| `npm run demo:reset` | Reset the database and reseed the demo |

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Invoice Arbiter product landing with ZAMP logo slot and working demo links |
| `/dashboard` | Dashboard with KPIs, trend, runs, exceptions, and PO utilization |
| `/runs/new` | Upload, simulated AP inbox, and live run view |
| `/runs/[id]` | Full read-only decision report |
| `/purchase-orders` | Purchase order directory with ledgers and utilization |
| `/purchase-orders/[id]` | PO ledger, projection, line items, vendor, and linked runs |
| `/vendors` | Vendor directory with approval status and spend |
| `/vendors/[id]` | Vendor policy, identity, POs, and linked runs |
| `/rules` | Versioned tolerances, thresholds, and fixed safeguards |
| `POST /api/runs` | Multipart intake and live NDJSON pipeline stream |
| `GET /api/runs/[id]/file` | Original PDF, inline or as a download |
| `GET /api/runs/[id]/audit` | Structured audit JSON attachment |

## Project structure

```text
app/
  (landing)/page.tsx   Product landing page at /
  (app)/               Application shell, workspace pages, and routes
  (app)/dashboard/     Workspace dashboard at /dashboard
  api/runs/route.ts    Multipart intake and NDJSON pipeline endpoint
  api/runs/[id]/file/  Original PDF preview and download
  api/runs/[id]/audit/ Structured audit JSON export
  (app)/runs/new/      Upload, AP inbox, and live run page
  (app)/runs/[id]/     Full run report and error boundary
  (app)/purchase-orders/  PO list and detail
  (app)/vendors/       Vendor list and detail
  (app)/rules/         Rules page and save action
  globals.css          Design tokens and Tailwind setup
  icon.svg             Favicon mark
  layout.tsx           Root layout, fonts, metadata
  not-found.tsx        Branded 404
components/
  common/              Page header, empty state, status badge
  landing/             Product landing, ZAMP logo slot, pipeline, sections
  run/                 Upload, sample inbox, live panel, stepper, log, decision
  report/              Decision banner, ledger, fields, lines, PO, rules, PDF, audit
  dashboard/           KPIs, trend chart, filters, runs table, queue, PO summary
  procurement/         PO ledger, line items, vendor identity, linked runs
  rules/               Rule form, fields, status, safeguards, skeleton
  layout/              Sidebar, topbar, breadcrumbs, mobile navigation
  ui/                  shadcn/ui primitives
lib/
  landing/
    demo-cases.ts      Public-safe seeded cases for the landing diagram
    pipeline-geometry.ts  Fixed hero pipeline zones, wires, ports, and cadence
  ai/
    gemini.ts          Lazy Gemini provider, retries, timeouts, attempt observer
    retry.ts           Retry-After parsing and backoff
    prompt.ts          extract-v2 prompt builders
    schema.ts          Zod extraction schema
  db/
    schema/            Enums, tables, relations, and inferred types
    client.ts          Server-only pooled DB client
    index.ts           Server-side DB exports
    json.ts            JSON value types
  pipeline/
    intake.ts          Form parsing, validation, hashing
    limits.ts          Shared PDF and multipart size limits
    read.ts            unpdf text extraction and classification
    extract.ts         Read/extract stage composition
    orchestrator.ts    Stage execution, events, timings, fail-closed handling
    events.ts          NDJSON event contract and sequence helpers
    event-store.ts     Durable run-event writer
    parse.ts           Deterministic money/date/currency parsing
    run-store.ts       Run creation, atomic finalization, failure persistence
    errors.ts          Structured pipeline errors
    types.ts           Shared pipeline types
  run/
    stream.ts          Client NDJSON decoder, envelope and result validation
    state.ts           Pure run-view reducer for stages, events, and terminal state
    error-copy.ts      Safe titles, guidance, next actions, and retry policy by error code
    format.ts          Cents, confidence, duration, timestamp, and inbox formatting
    upload.ts          Client PDF MIME/size/signature validation against the shared limit
    types.ts           Client-safe sample, event, stage, result, and error types
  samples/
    inbox.ts           Display-only sample projection with no expected fixtures
  report/
    types.ts           Report view-model types
    build.ts           Defensive live/legacy normalizer
    repository.ts      Server-only report queries with explicit columns
    load.ts            React.cache loader for page and metadata
    format.ts          UTC dates, signed money, percent, quantity, and label helpers
    audit.ts           Audit JSON export builder
    http.ts            UUID, file-name, and content-disposition helpers
  dashboard/
    types.ts           Dashboard view-model types
    filters.ts         Status/query parsing, labels, and URL building
    metrics.ts         Pure summary, trend, exceptions, and PO builders
    repository.ts      Server-only bounded dashboard queries
    format.ts          Trend labels, status mapping, confidence parsing
  procurement/
    types.ts           PO/vendor view models and ledger types
    ledger.ts          Pure billing, tolerance, utilization, and projection math
    format.ts          Status labels, policy copy, and detail link helpers
    repository.ts      Server-only PO/vendor queries and ledgers
    load.ts            React.cache detail loaders
  rules/
    types.ts           Rule settings, snapshots, and save-state types
    defaults.ts        Built-in v1 defaults and snapshot factory
    settings.ts        Strict schema, form parsing, versioning helpers
    form.ts            Client-safe form value conversion
    options.ts         Mapping to validation/matching/decision options
    format.ts          Percent, money, margin, source, and version labels
    repository.ts      Server-only settings read/write and optimistic versions
    load.ts            React.cache active-rules loader
  ids.ts               Shared UUID validation
  validation/
    normalize.ts       Vendor/reference/currency/quantity normalization
    dates.ts           Date parsing and sanity checks
    arithmetic.ts      Cent-based arithmetic checks
    validate.ts        Check ledger, issues, coverage, quality
    codes.ts           Issue and check definitions
    types.ts           Validation result types
  matching/
    repository.ts      Vendors, POs, lines, and approved spend
    similarity.ts      Text/token/bigram/numeric scoring
    vendors.ts         Vendor exact/alias/fuzzy matching
    lines.ts           Single and bundled line matching
    purchase-orders.ts Explicit/implied PO matching and balances
    match.ts           Matching orchestration
    codes.ts           Matching issue definitions
    types.ts           Matching result types
  decision/
    repository.ts      Completed prior-run loading for duplicate checks
    duplicate.ts       File/invoice duplicate detection and linking
    failure.ts         Fail-closed PROCESSING_ERROR decision builder
    confidence.ts      Final confidence formula
    rationale.ts       Rationale and next-action templates
    decision.ts        Fail-closed rule priority
    codes.ts           Reason definitions, ordering, rules version
    types.ts           Decision result types
  samples/             Sample catalog, fixtures, expected outcomes, and inbox projection
  navigation.ts        Typed navigation configuration
  utils.ts             Class-name helper
drizzle/               Generated migrations and metadata
public/samples/        Ten committed invoice PDFs
scripts/
  generate-samples.ts  PDF generation
  verify-samples.ts    Corpus verification
  extract-samples.ts   Real-model ten-scenario decision verification
  eval-invoices.ts     15-case real-model extraction eval
  eval-probes.ts       Five runtime-generated extraction probes
  db-seed.ts           Demo data seeding
  db-check.ts          Schema presence check
  db-verify.ts         Transactional verification
  db-reset.ts          Guarded destructive reset
  lib/                 PDF and seed-data helpers
tests/
  fixtures/            Catalog-, seed-, run-event, and report fixtures
  ai/                  Provider classification and retry tests
  validation/          Deterministic validation unit tests
  matching/            Deterministic vendor/PO/line matching tests
  decision/            Scenario, duplicate, confidence, and reason tests
  pipeline/            Intake, read, event, and fail-closed decision tests
  run/                 Stream, state, upload, error-copy, and formatting tests
  report/              Live/legacy normalization, formatting, and audit export tests
  dashboard/           Filters, metrics, trend, exceptions, and PO utilization tests
  procurement/         Ledger, tolerance, projection, and formatting tests
  rules/               Defaults, schema, form conversion, options, and version tests
  samples/             Display-only inbox projection tests
```

## Design system

- Off White `#FAFBF7` collapsible sidebar with Deep Green navigation, primary actions, links, focus rings, and high-contrast text
- The desktop sidebar collapses to a 76 px icon rail and remembers the choice; mobile navigation remains a full drawer
- Off White `#FAFBF7` canvas with white cards; Pale Mint `#E8F7EF` for quiet supporting surfaces
- 1 px Neutral Gray-derived borders, 12 px cards, 8 px controls, and one shared page/section rhythm; decorative icon medallions and nested card chrome are not part of the system
- Money Green `#3FA66B` for restrained financial/approved accents; Neutral Gray `#66736D` for secondary text and quiet borders
- 80/20 hierarchy: most surfaces stay quiet; color is reserved for navigation, action, focus, and meaningful status
- Status language remains semantic: approved (green), review (amber), rejected (rose), processing/info and neutral (gray-green)
- Money Green is not used as small text on pale surfaces; contrast-safe derived tones handle text and small status dots
- Inter for UI, JetBrains Mono for run logs and audit data
- Light theme only

## Roadmap

1. ~~Database and domain model~~ (Phase 2)
2. ~~Sample invoice corpus and reference dataset~~ (Phase 3)
3. ~~PDF intake and Gemini extraction~~ (Phase 4)
4. ~~Normalization and deterministic validation~~ (Phase 5)
5. ~~Vendor and PO matching~~ (Phase 6)
6. ~~Duplicate detection and decision engine~~ (Phase 7)
7. ~~Run orchestration and live NDJSON streaming~~ (Phase 8)
8. ~~Live upload, sample inbox, stepper, event log, and decision card~~ (Phase 9)
9. ~~Run report and explainability~~ (Phase 10)
10. ~~Dashboard and history~~ (Phase 11)
11. ~~Purchase orders and vendors~~ (Phase 12)
12. ~~Rules and settings~~ (Phase 13)
13. ~~Hardening and QA~~ (Phase 14)
14. ~~Dashboard UI redesign with Efferd Dashboard 3~~ (Phase 14a)
15. ~~Green finance color system~~ (Phase 14b)
16. ~~Decision trend and vendor refinement~~ (Phase 14c)
17. ~~Full application redesign across every route~~ (Phase 14d)
18. ~~ZAMP entry page and dashboard route split~~ (Phase 14e)
19. ~~Product-focused landing page~~ (Phase 14f)
20. ~~Hero pipeline spacing and motion refinement~~ (Phase 14g)
21. ~~Decision card proportion and landing copy trim~~ (Phase 14h)
22. Deployment, demo package, and submission

## License

Private case-study project. Not for redistribution.
