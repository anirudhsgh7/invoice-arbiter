# Invoice Arbiter

AI-assisted invoice processing with deterministic decisions and a visible audit trail.

Built for the Zamp AI Solutions Analyst case study — PS-1 (Finance / AP).

> **Status:** Phase 1 — application foundation and design system. Invoice intake, extraction, matching, and decisions are not connected yet.

## What it is

Invoice Arbiter is designed to take a vendor invoice PDF, extract its contents, match it against a purchase order, and produce a reasoned decision:

- `AUTO_APPROVED`
- `NEEDS_REVIEW`
- `REJECTED`

The governing principle is simple: **AI extracts, rules decide.** The extraction model never approves or rejects an invoice. Every check, reason, and stage will be visible.

## Stack

- Next.js 16 (App Router, TypeScript strict)
- Tailwind CSS 4 + shadcn/ui
- Lucide icons
- Recharts and Framer Motion (installed for upcoming phases)
- Planned: Neon Postgres, Drizzle ORM, Google Gemini via the Vercel AI SDK

## Getting started

Prerequisites:

- Node.js 22+
- npm

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No environment variables are required in Phase 1.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting |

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
  navigation.ts        Typed navigation configuration
  utils.ts             Class-name helper
```

## Design system

- Off-white canvas, navy sidebar, blue primary actions
- Status language: approved (green), review (amber), rejected (rose)
- Inter for UI, JetBrains Mono for run logs and audit data
- Light theme only

## Roadmap

1. Database, sample invoice corpus, and reference PO data
2. PDF intake and Gemini extraction
3. Validation, vendor/PO matching, and decision engine
4. Live run view, run report, and dashboard
5. Rules, deployment, and demo

## License

Private case-study project. Not for redistribution.
