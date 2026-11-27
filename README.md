# Invoice Arbiter

AI-assisted invoice processing with deterministic decisions and a visible audit trail.

Built for the Zamp AI Solutions Analyst case study — PS-1 (Finance / AP).

> **Status:** Phase 2 — database and domain model. The application shell and schema are ready; invoice intake, extraction, matching, and decisions are not connected yet.

## What it is

Invoice Arbiter is designed to take a vendor invoice PDF, extract its contents, match it against a purchase order, and produce a reasoned decision:

- `AUTO_APPROVED`
- `NEEDS_REVIEW`
- `REJECTED`

The governing principle is simple: **AI extracts, rules decide.** The extraction model never approves or rejects an invoice. Every check, reason, and stage will be visible.

## Stack

- Next.js 16 (App Router, TypeScript strict)
- Tailwind CSS 4 + shadcn/ui
- Neon Postgres + Drizzle ORM
- Lucide icons
- Recharts and Framer Motion (installed for upcoming phases)
- Planned: Google Gemini via the Vercel AI SDK

## Getting started

Prerequisites:

- Node.js 22+
- npm
- A Neon account and Postgres project

```bash
npm install
cp .env.example .env.local
# Fill in the pooled and direct Neon connection strings
npm run db:migrate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled Neon connection used by the Next.js server runtime |
| `DATABASE_URL_UNPOOLED` | Direct Neon connection used by migrations, reset, and verification |
| `DB_LOG_QUERIES` | Optional: set to `true` to log SQL in local development |

Both database URLs must include `sslmode=require`. The pooled host contains `-pooler`; the direct host does not.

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
npm run db:verify     # run transactional CRUD/constraint checks and roll back
```

Do not use `drizzle-kit push` against a shared or production database. Never edit an applied migration; add a new one.

### Reset

```bash
npm run db:reset            # interactive; type RESET to confirm
npm run db:reset -- --force # non-interactive local reset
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

- Money is stored as integer cents in `bigint` columns.
- Invoice/PO dates use `date`; timestamps use `timestamptz`.
- The original PDF is stored as base64 text in Postgres for the demo (4 MB cap). This is a deliberate demo tradeoff, not a production file-storage recommendation.
- Duplicate detection uses `file_hash` and `(vendor_id, normalized_invoice_number)`; duplicate submissions create a new run linked to the original.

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
| `npm run db:reset` | Drop, recreate, and migrate the database |
| `npm run db:studio` | Open Drizzle Studio |

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Dashboard shell |
| `/runs/new` | New run shell |
| `/runs/[id]` | Run detail stub |
| `/purchase-orders` | Purchase orders shell |
| `/vendors` | Vendor directory shell |
| `/rules` | Rules shell |

## Project structure

```text
app/
  (app)/              Application shell, pages, and routes
  globals.css          Design tokens and Tailwind setup
  icon.svg             Favicon mark
  layout.tsx           Root layout, fonts, metadata
  not-found.tsx        Branded 404
components/
  common/              Page header, empty state, status badge, KPI card
  layout/              Sidebar, topbar, breadcrumbs, mobile navigation
  ui/                  shadcn/ui primitives
lib/
  db/
    schema/            Enums, tables, relations, and inferred types
    client.ts          Server-only pooled DB client
    index.ts           Server-side DB exports
    json.ts            JSON value types
  navigation.ts        Typed navigation configuration
  utils.ts             Class-name helper
drizzle/               Generated migrations and metadata
scripts/
  db-check.ts          Schema presence check
  db-verify.ts         Transactional verification
  db-reset.ts          Guarded destructive reset
```

## Design system

- Off-white canvas, navy sidebar, blue primary actions
- Status language: approved (green), review (amber), rejected (rose)
- Inter for UI, JetBrains Mono for run logs and audit data
- Light theme only

## Roadmap

1. ~~Database and domain model~~ (Phase 2)
2. Sample invoice corpus and reference PO data
3. PDF intake and Gemini extraction
4. Validation, vendor/PO matching, and decision engine
5. Live run view, run report, and dashboard
6. Rules, deployment, and demo

## License

Private case-study project. Not for redistribution.
