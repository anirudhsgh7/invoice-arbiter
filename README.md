<div align="center">

<img src="public/icons/icon-192.png" width="88" height="88" alt="Invoice Arbiter folded-invoice mark with Money Green checkmark" />

# Invoice Arbiter

**Indian B2B invoice reconciliation and arbitration — from messy PDF to auditable decision.**

[![Live demo](https://img.shields.io/badge/Live_Demo-invoice--arbiter.vercel.app-3FA66B?style=flat-square)](https://invoice-arbiter.vercel.app)
[![No auth](https://img.shields.io/badge/Demo-No_Auth-6B7280?style=flat-square)](#why-the-demo-is-no-auth)
[![INR](https://img.shields.io/badge/Currency-INR_%E2%82%B9-12372A?style=flat-square)](#currency-and-indian-tax)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Neon](https://img.shields.io/badge/Neon-Postgres-00E599?style=flat-square&logo=postgresql&logoColor=black)](https://neon.tech)
[![Gemini](https://img.shields.io/badge/Google_Gemini-3.5_Flash_Lite-4285F4?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev)
[![Vitest](https://img.shields.io/badge/Tests-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev)

[Live workspace](https://invoice-arbiter.vercel.app/dashboard) · [Test an invoice](https://invoice-arbiter.vercel.app/runs/new) · [Rules](https://invoice-arbiter.vercel.app/rules)

**Jump to:** [Product](#product-overview) · [Demo batch](#the-10-invoice-demo-batch) · [Screenshots](#website-ui-and-screenshots) · [Architecture](#architecture) · [Setup](#getting-started) · [Deployment](#deployment) · [Limitations](#limitations)

</div>

> [!IMPORTANT]
> **AI extracts. Deterministic rules decide. Humans review exceptions. The app never executes payment.**
>
> The extraction model cannot approve, reject, or pay anything. It produces structured fields with confidence and evidence; the rule engine produces the decision and audit trail.

Invoice Arbiter is a working demo for an Indian accounts-payable workflow. It accepts a vendor invoice PDF, extracts the fields, reconciles them against purchase orders, and produces one of three outcomes: **auto-approved**, **needs review**, or **rejected**.

The demo is deliberately **no-auth and public** so a reviewer can open the URL and run a real invoice without creating an account. It is a showcase, not production finance software.

---

## Why the demo is no-auth

A live interview is not the time for signup friction. The public workspace lets an interviewer:

- open `/dashboard` and inspect seeded history,
- open `/runs/new` and run a sample or upload a PDF,
- inspect the stage-by-stage pipeline, decision, report, PDF, and audit JSON,
- see the exact failure mode for a duplicate, missing PO, closed PO, GST mismatch, or line variance.

> [!WARNING]
> The demo is unauthenticated. Anyone with the URL can use the Gemini key and edit rules. Keep the URL unlisted; do not upload real invoices, PII, or confidential documents.

---

## Brand palette and mark

| Token | Swatch | Hex | Used for |
|---|---|---|---|
| **Deep Green** | ![Deep Green](https://img.shields.io/badge/%2312372A-12372A?style=for-the-badge) | `#12372A` | Primary text, primary actions, sidebar, brand mark background |
| **Money Green** | ![Money Green](https://img.shields.io/badge/%233FA66B-3FA66B?style=for-the-badge) | `#3FA66B` | Approved states, positive accents, checkmark, chart series |

The mark is a **folded invoice with a cutout checkmark** on a Deep Green rounded square. The same geometry is used in:

- `app/icon.svg` — favicon,
- `app/apple-icon.png` — Apple touch icon,
- `app/manifest.ts` + `public/icons/*` — install icons.

<p align="center">
  <img src="public/icons/icon-512.png" width="140" alt="Invoice Arbiter app icon" />
  <br />
  <sub>Invoice Arbiter mark · folded invoice + cutout checkmark</sub>
</p>

Use the semantic tokens in `app/globals.css`; do not hard-code brand hex values in components. Status is never communicated by colour alone.

---

## Product overview

```text
Vendor PDF
    │
    ▼
┌─────────┐   ┌────────┐   ┌────────────┐   ┌──────────┐   ┌────────┐   ┌────────┐   ┌────────┐
│ Intake  │──▶│  Read  │──▶│ AI Extract │──▶│ Validate │──▶│ Match  │──▶│ Decide │──▶│ Record │
└─────────┘   └────────┘   └────────────┘   └──────────┘   └────────┘   └────────┘   └────────┘
   hash          text or       Gemini          dates,         vendor,       rules,        events,
   PDF,          vision        fields +        arithmetic,    PO, lines,    confidence,   result,
   4 MB cap      path          evidence        GST/tax        duplicates    reasons       audit JSON
```

The API returns versioned NDJSON. The client renders each stage as it executes, then shows the decision, reasons, next action, and a link to the full report.

### The seven stages

| Stage | What happens | What leaves the stage |
|---|---|---|
| **Intake** | Validates the PDF type, size, and `%PDF-` signature; computes SHA-256; stores the original. | `IntakeResult`, `run` row in `processing` |
| **Read** | Uses `unpdf` to read the text layer. Scans route to Gemini vision. | Text/vision classification and page metadata |
| **AI Extract** | Gemini returns a Zod-validated extraction with per-field confidence and evidence. | Structured invoice fields |
| **Validate** | Normalizes values; checks required fields, dates, tax mode, line/subtotal/total arithmetic. | Check ledger and issues |
| **Match** | Resolves vendor and PO; checks remaining balance, tolerance, line price/quantity, and duplicates. | Vendor/PO match, candidates, line matches |
| **Decide** | Applies deterministic reject/review/approve policy and computes confidence. | Status, reasons, rationale, next action |
| **Record** | Persists the result and terminal events atomically; the stream closes. | Full audit trail |

Every event is written to `run_events` with a contiguous `seq`. The terminal `result` and the run finalization are committed together.

---

## Currency and Indian tax

- **INR end to end.** Display amounts use `₹` and `en-IN` grouping (`₹36,35,000`); dashboard KPIs use compact Indian notation (`₹36.35L`). Stored amounts remain integer cents in `bigint`.
- **GST is one combined amount.** The existing `tax` field carries CGST + SGST or IGST; there are no separate tax-ledger fields. Tax-inclusive, tax-separated, and exempt invoices are handled by `taxMode`.
- **GSTINs are demo identifiers.** Vendors store format-plausible Indian GSTIN-style tax IDs with country `IN`; the app does not validate GSTIN checksums.
- **PDFs print `INR`.** Generated sample and historical PDFs use `INR 4,72,000.00` because `pdf-lib` standard fonts cannot encode `₹`. The web UI still uses `₹`.
- **No FX conversion.** The seed uses fictional INR amounts; it is not a currency conversion from another currency.

---

## Reconciliation logic

| Area | Behaviour |
|---|---|
| **Vendor matching** | Normalized names, aliases, and deterministic fuzzy scoring. Approved, pending, and blocked vendors have different outcomes. |
| **PO matching** | Explicit PO references are resolved directly. With no reference, open POs are scored by amount, date, and line similarity. Near-ties route to review as ambiguous. |
| **PO balance** | Remaining = PO total − prior **auto-approved** invoices. Default tolerance is the greater of **2%** or **₹10,000**. |
| **Line items** | Single-line or bundled matching (up to 3 PO lines). Price variance over 5% and quantity excess are review reasons. |
| **Tax / GST** | One combined tax amount. CGST+SGST or IGST are combined into the existing `tax` field; tax-inclusive, separated, and exempt invoices are handled. |
| **Arithmetic** | Line, subtotal, and total checks in integer cents with a **₹0.05** tolerance. |
| **Duplicates** | File hash, or vendor + normalized invoice number, against completed prior runs only. The current run is excluded. |
| **PO state** | Missing, ambiguous, over-remaining, canceled, and closed POs each produce distinct reasons. |
| **Fail closed** | A post-intake failure becomes `completed` + `needs_review` with `PROCESSING_ERROR` and confidence `0.000`. A failure never auto-approves. |

### Decision outcomes

| Outcome | Meaning | Examples |
|---|---|---|
| **Auto-approved** | Every deterministic check passed and confidence meets the threshold. | Clean vendor, explicit PO, matching lines, reconciling totals |
| **Needs review** | A human must resolve an exception. | Missing invoice number/date, GST mismatch, price variance, quantity excess, ambiguous PO, over-remaining PO |
| **Rejected** | Objective policy failure from the reject allowlist. | Duplicate invoice, blocked vendor, closed/canceled PO, non-invoice document |

Only **auto-approved** invoices consume PO balance. Needs-review and rejected invoices are never billed.

---

## The 10-invoice demo batch

Ten committed PDFs live in `public/samples/`. They cover clean extraction, vision, duplicate detection, PO overrun, ambiguity, line price/quantity variance, GST arithmetic, missing PO, and closed PO.

| # | Sample | Scenario | Amount | Expected |
|---|---|---|---|---|
| 01 | `01-sundara-clean.pdf` | Clean digital invoice, explicit PO-1042 | ₹4,72,000 | Auto-approved |
| 02 | `02-meghdoot-scan-missing-number.pdf` | Image-only scan, missing invoice number | ₹3,54,000 | Needs review · `MISSING_INVOICE_NUMBER` |
| 03 | `03-brightline-duplicate.pdf` | Duplicate of seeded `BL-8841` | ₹1,24,000 | Rejected · `DUPLICATE_INVOICE_NUMBER` |
| 04 | `04-cascade-split-overrun.pdf` | Second invoice on a partially billed PO-3011 | ₹6,30,000 | Needs review · `PO_OVER_REMAINING` |
| 05 | `05-meridian-ambiguous-po.pdf` | No PO reference; two near-tied open POs | ₹8,41,000 | Needs review · `PO_AMBIGUOUS` |
| 06 | `06-cascade-price-variance.pdf` | PO line priced 8.3% below the ordered price | ₹5,50,000 | Needs review · `LINE_PRICE_VARIANCE` |
| 07 | `07-meghdoot-quantity-mismatch.pdf` | 11,000 units billed against a 10,000-unit line | ₹3,20,000 | Needs review · `LINE_QTY_EXCEEDED` |
| 08 | `08-meghdoot-gst-mismatch.pdf` | GST added correctly, printed total is ₹4,000 high | ₹2,40,000 | Needs review · `ARITHMETIC_MISMATCH` |
| 09 | `09-sundara-missing-po.pdf` | Explicit `PO-9999` that does not exist | ₹1,18,000 | Needs review · `PO_NOT_FOUND` |
| 10 | `10-sahyadri-closed-po.pdf` | Invoice references closed `PO-6004` | ₹1,48,000 | Rejected · `PO_CANCELED` |

The happy path and scan are **multi-line** against two-line POs. Most edge cases are intentionally single-line so the failure isolates one policy reason. The matching engine supports up to 50 invoice lines and bundled line matching (up to 3 PO lines); the bundle path is covered by unit tests.

The generated PDFs print `INR 4,72,000.00` rather than `₹` because the PDF library’s standard fonts cannot encode the rupee glyph. The web UI uses `₹` and Indian digit grouping throughout.

### Seeded demo baseline

| Metric | Value |
|---|---|
| Vendors / POs | 10 / 11 |
| Historical runs / events | 12 / 108 |
| Auto-approved | 7 (58.3%) |
| Needs review | 3 |
| Rejected | 2 |
| Value processed | ₹36,35,000 |
| Approved value | ₹24,52,000 |
| Exceptions | 5 |

The vendor master is fictional and Indian: Sundara Industrial Supplies, Meghdoot Print & Mail, Brightline Office Solutions, Cascade Facility Services, Meridian Industrial Supply, Sahyadri Components, Redwood Logistics India, Bluepeak IT Services, Verdant Packaging, and Apex Global Traders. GSTINs are format-plausible demo identifiers and are not checksum-validated.

The duplicate original (`BL-8841`), split prior (`CF-2201`), and closed-PO history are seeded deliberately so every edge case works without running earlier invoices live.

---

## Website UI and screenshots

### Landing

![Invoice Arbiter landing page with INR pipeline examples](public/readme/landing.png)

*Product landing: the invoice-to-decision promise, INR seeded records, and the illustrative pipeline.*

### Dashboard and live intake

| Dashboard | New run |
|---|---|
| ![Dashboard with INR KPIs, trend, exceptions, and runs](public/readme/dashboard.png) | ![New run page with upload dropzone and ten-sample AP inbox](public/readme/runs-new.png) |
| **`/dashboard`** — 12 seeded decisions, 58.3% auto-approved, ₹36.35L processed, 5 exceptions | **`/runs/new`** — PDF dropzone, ten prepared vendor emails, seven-stage live pipeline |

### Decision report and PO ledger

| Run report | PO ledger |
|---|---|
| ![Run report showing a needs-review decision, reasons, and audit metadata](public/readme/report.png) | ![PO-3011 ledger with approved spend, remaining balance, and line items](public/readme/po-ledger.png) |
| **`/runs/[id]`** — persisted decision, reasons, evidence, checks, and audit download | **`/purchase-orders/[id]`** — approved spend, remaining balance, tolerance, and line items |

> **Refresh the screenshots** at 1440 × 900 with full-tab captures. Save over the same files under `public/readme/`; hide browser bookmarks and notifications, and never show `.env` files or API keys. Local reference captures may exist under `Docs/screenshots/`, but `Docs/` is gitignored — only current captures should be committed.

---

## Architecture

```text
┌─────────────────────────────────────────────────────────────────────┐
│ Browser                                                             │
│  / landing (static, DB-free)                                        │
│  /dashboard, /purchase-orders, /vendors, /rules                     │
│  /runs/new  ── POST /api/runs ── NDJSON stream ── live stage UI     │
│  /runs/[id] ── report, PDF, audit JSON                              │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Next.js App Router · Server components · API route                  │
│                                                                     │
│  POST /api/runs                                                     │
│    Intake ─▶ Read ─▶ AI Extract ─▶ Validate ─▶ Match ─▶ Decide     │
│                                                       └▶ Record     │
│                                                                     │
│  Events persisted before enqueue · one terminal result/error        │
│  Run completion + result commit in one transaction                  │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Neon Postgres                                                       │
│  vendors · purchase_orders · po_line_items · runs · run_events      │
│  settings (versioned rules; no row = built-in v1 defaults)          │
│                                                                     │
│  Money: integer cents (bigint) · PDF bytes: base64 (4 MB cap)       │
└─────────────────────────────────────────────────────────────────────┘
```

**Trust boundaries**

- `/` is static and never touches the database.
- Server-only DB code lives in `lib/db/client.ts`; it never enters client components.
- The client inbox projection contains display fields only. Sample `expected` and `invoice` fixtures stay server-side.
- The report shows the persisted decision; it does not re-infer one from checks.

### Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.4.6 App Router, React 19, Cache Components + partial prefetching |
| Language | TypeScript strict |
| UI | Tailwind CSS v4, shadcn/ui (`radix-nova`), Lucide, Recharts |
| AI | Google Gemini via Vercel AI SDK 7 (`@ai-sdk/google`), Zod structured extraction |
| PDFs | `unpdf` for reading; `pdf-lib` + `sharp` for committed sample generation |
| Database | Neon Postgres + Drizzle ORM |
| Testing | Vitest — deterministic, database-free and LLM-free |
| Deployment | Vercel (Node 24.x) + Neon production branch |

---

## Getting started

### Prerequisites

- Node.js 22+ (Vercel runs 24.x)
- A Neon Postgres project
- A Google Gemini API key for live extraction

### 1. Install and configure

```bash
npm install
cp .env.example .env.local
```

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Pooled Neon URL used by the server runtime |
| `DATABASE_URL_UNPOOLED` | Direct Neon URL for migrations, seeds, resets, verification, and scripts |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Server-side Gemini key; never prefix with `NEXT_PUBLIC_` |
| `GEMINI_MODEL` | Optional override; defaults to `gemini-3.5-flash-lite` |
| `DB_LOG_QUERIES` | Optional local SQL logging |

Both database URLs should use `sslmode=require` or stricter. Local development uses the Neon `dev` branch; production uses `main`.

### 2. Migrate and seed the local demo

```bash
npm run db:migrate
npm run demo:reset     # destructive to local dev only: drops data, restores v1 rules, seeds 12 runs
npm run dev            # http://localhost:3000
```

> [!WARNING]
> `demo:reset` and `db:reset` are for the local `dev` database. Never run them against Neon `main` or a production URL.

### 3. Run the sample batch

Open [http://localhost:3000/runs/new](http://localhost:3000/runs/new), or use the production demo:

- **Live:** [https://invoice-arbiter.vercel.app/runs/new](https://invoice-arbiter.vercel.app/runs/new)
- Click any of the ten sample cards. Each card runs the real pipeline; the asset PDFs are in `public/samples/`.

Verify the committed corpus:

```bash
npm run samples:verify
```

Real-model verification (slow, uses Gemini; no DB writes):

```bash
npm run extract:samples                  # 10 samples: extract + match + decide
npm run extract:samples -- --sample happy
npm run extract:samples -- --json        # sanitized outcome JSON
npm run eval:invoices                    # 15 extraction cases: 10 samples + 5 probes
```

Both real-model commands expect the seeded `dev` dataset. Reset `dev` first if live runs exist.

### 4. Run the full gate

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

`npm test` is pure: no Neon, no Gemini, no network. Keep it that way.

To keep the dev server running while checking a production build, build an isolated copy:

```bash
# macOS APFS clone; do not share .next with the dev server
rsync -a --exclude .next --exclude node_modules --exclude .git ./ /tmp/invoice-arbiter-build/
cp -cR node_modules /tmp/invoice-arbiter-build/
cd /tmp/invoice-arbiter-build
npm run build
DATABASE_URL= DATABASE_URL_UNPOOLED= GOOGLE_GENERATIVE_AI_API_KEY= npm run build
```

The second command is the database-free build. It keeps `/` static and verifies that DB-backed pages do not need a live database at build time.

---

## Deployment

The live demo runs on Vercel against the Neon `main` branch.

| Setting | Value |
|---|---|
| Vercel project | `invoice-arbiter` |
| Production URL | [https://invoice-arbiter.vercel.app](https://invoice-arbiter.vercel.app) |
| Node | 24.x |
| Framework | Next.js |
| Database | Neon `main`, database `neondb` |
| Production env | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `GOOGLE_GENERATIVE_AI_API_KEY`, optional `GEMINI_MODEL` |

Important deployment details:

- `next.config.ts` includes `outputFileTracingIncludes` for `public/samples/**/*.pdf`. Without it, sample intake fails on Vercel’s serverless filesystem.
- Vercel Production variables are **Secrets** and cannot be read back. After changing one, redeploy.
- Git integration is connected to `origin/main`; pushes to `main` are the normal deployment path. CLI fallback: `vercel deploy --prod`.
- Vercel Authentication is disabled for the public demo.
- Production functions run in `bom1`; Neon is in `us-east-1`. Page TTFB is acceptable; extraction dominates run time.
- To restore the production demo baseline, use `db:seed -- --force` with the production URLs. Never use `db:reset` on `main`.

---

## Repository guardrails

- Never commit `.env.local`, `.env.production.local`, API keys, real PII, or planning files (`plan.md`, `PRDs/`, `Docs/`, `AGENTS.md`).
- Keep fake data fictional and use `.example` domains.
- `lib/samples/catalog.ts` is the single source for sample metadata, fixtures, expected outcomes, and source email. Do not duplicate amounts or reason codes.
- `next-env.d.ts` can be rewritten by `next dev`; restore it before committing.
- Migrations under `drizzle/` are append-only. Never edit an applied migration; add a new one.
- The pipeline must actually execute. No mock runs, fake metrics, hardcoded decisions, or controls that only look functional.
- Preserve the audit trail: every event persisted, contiguous `seq`, one terminal result/error, atomic finalization.
- Do not add reviewer overrides or post-decision PO mutations without a PRD and a full decision/ledger/audit test matrix.

---

## Limitations

This is a demo, deliberately scoped:

- No authentication, rate limiting, or tenant isolation.
- No payment execution, ERP integration, or email ingestion.
- Single currency (INR); no FX conversion or multi-currency totals.
- Single combined GST field; no GSTIN checksum validation or separate CGST/SGST/IGST ledgers.
- Public demo URL; do not upload real invoices or confidential data.
- PDFs are stored as base64 in Postgres for the demo, not a production file-storage design.

The core principle still holds: **AI extracts, deterministic rules decide, humans review exceptions, and every decision is auditable.**
