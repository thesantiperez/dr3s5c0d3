# Mortgage CRM

A CRM for a mortgage brokerage: track every loan from lead to funded, with the
steps and documents each file needs to close, plus notes, tasks, clients, and
referral partners.

Built with Next.js 15 (App Router, server actions), TypeScript, Prisma 7, and
PostgreSQL.

**→ [SETUP.md](SETUP.md) gets it running in about ten minutes with no terminal:
deploy to Vercel, add a Supabase database from the Storage tab, then the app
creates its own tables and first account from a setup page in the browser.**

---

## What it does

**Loan files are the centre of the app.** Each loan carries the borrower and
co-borrower, subject property, full terms (amount, rate, APR, LTV, points,
closing costs, rate lock and expiry), lender and third-party contacts, and every
key date. Open a loan and you get four things side by side:

- **Steps to close** — a checklist grouped by pipeline stage, seeded
  automatically from the loan type and program. A VA purchase gets "Obtain
  Certificate of Eligibility"; a cash-out refi gets "Order payoff statement" and
  "Document use of proceeds". Tick steps off, set them in-progress or blocked,
  add per-step notes, or add your own steps.
- **Documents needed** — a checklist grouped by category (income, assets,
  identity, property, title, disclosures), also seeded from the loan type and
  program, with a self-employed option that adds business returns and a P&L.
  Each document tracks who it is owed by, its status from Needed through
  Approved, a due date, a note, and a link to wherever the file lives.
- **Updates & notes** — a dated, pinnable trail of what happened on the file.
- **History** — an automatic audit log of stage moves, status changes, completed
  steps, and document status changes.

**Everything else supports that.** A dashboard surfaces what needs attention
today (overdue tasks, files closing within 30 days with their outstanding
document counts, rate locks about to expire). A drag-free pipeline board shows
all nine stages with volume per stage and a stage picker on every card. Clients
carry contact details, employment, income, credit score, computed DTI, and their
full loan history. Referral partners track who sends you business and how much
of it actually funds.

### Pipeline stages

`Lead → Pre-Approval → Application → Processing → Underwriting → Conditional
Approval → Clear to Close → Closing → Funded`

Moving a loan to Funded closes it out and marks the borrower a past client.

### Reading status at a glance

The interface is dark with a rose-tinted background and a pink accent, and it is
built so state never has to be decoded:

| Mark | Meaning |
| --- | --- |
| Solid green ✓ | Done — step complete, document received or approved |
| Solid red ✗ | Missing — document not received, step blocked, task overdue |
| Amber ◷ | Waiting on someone else — document requested, not back yet |
| Blue half-ring | In progress |
| Dashed grey ring | Not started |

Every status pairs a **distinct shape with a distinct colour**, so nothing
depends on colour alone. Rows carry a coloured left edge in the same language,
section headers summarise as `✓ All in` or `✗ 3 missing`, and the stage rail
fills green behind the loan with the current stage marked in pink.

Each loan page opens with a **What's missing** panel — one list of every
outstanding document, blocked step, unstarted step at the current stage, overdue
task, and an imminent rate-lock expiry — so nothing has to be hunted for across
three checklists.

Pink is reserved for interactive things (buttons, links, current stage) so it
never competes with the red used for "missing". Animation respects
`prefers-reduced-motion`.

### Access

Every route requires a login. Sessions are a signed JWT in an httpOnly,
SameSite=Lax cookie, checked in middleware on the edge so no page renders for a
signed-out visitor. Passwords are hashed with scrypt (Node built-in — nothing
native to compile). There is no public sign-up: accounts are created with
`npm run create-user` — or, on a brand-new deployment with no accounts yet,
the browser walks you through creating the first one at `/setup`, which then
closes itself permanently.

---

## Getting started

### 1. Install

```bash
npm install
```

### 2. Point it at a database

```bash
cp .env.example .env
```

Then set `DATABASE_URL` in `.env`.

**Supabase** — from Project Settings → Database → Connection string → URI. Use
the pooled URL for the app and the direct URL for migrations:

```
DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
```

`DIRECT_URL` is optional and only used by the Prisma CLI — PgBouncer in
transaction mode cannot run the DDL that migrations need.

**Local Postgres**:

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/mortgage_crm?schema=public"
```

### 3. Create the schema

```bash
npx prisma migrate deploy   # apply existing migrations
npm run db:seed             # optional: demo data
```

Use `npm run db:migrate` instead of `migrate deploy` when changing the schema.

No terminal? Paste [`supabase-schema.sql`](supabase-schema.sql) into the
Supabase SQL Editor instead — it creates everything and records the migrations
as applied, so the CLI stays in sync if you use it later.

### 4. Run it

```bash
npm run dev     # http://localhost:3000
```

For production: `npm run build && npm run start`.

---

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Generate the Prisma client, then build |
| `npm run start` | Serve the production build |
| `npm run db:migrate` | Create and apply a migration from schema changes |
| `npm run db:push` | Push the schema without creating a migration |
| `npm run db:seed` | Load demo data (clears existing rows first) |
| `npm run db:studio` | Prisma Studio, a GUI over the data |
| `npm run create-user` | Create or reset a login account |
| `npm run import` | Bulk import clients and loans from CSV — see [SETUP.md](SETUP.md) |

---

## Layout

```
data/                  CSV templates for bulk import
prisma/
  schema.prisma        Data model
  migrations/          Generated SQL migrations
  seed.ts              Demo data
prisma.config.ts       Prisma 7 CLI config — holds the migration connection URL
scripts/
  create-user.ts       Create or reset a login account
  import.ts            CSV import for clients and loans
src/
  middleware.ts        Requires a session on every route but /login
  app/
    globals.css        Dark palette and component classes — theme lives here
    …                  Routes: dashboard, pipeline, loans, clients, tasks, partners
  components/
    icons.tsx          Status icon shapes (✓ ✗ ◷ …)
    status.tsx         Maps every status to one icon + colour + row tint
    blockers.tsx       The "What's missing" panel
    …                  Forms and inline status pickers
  lib/
    db.ts              Prisma client, via the pg driver adapter
    auth.ts            Server-side session lookup
    session.ts         JWT sign/verify (edge-safe — no Node or Prisma imports)
    password.ts        scrypt hashing
    templates.ts       Step and document checklist templates per loan type/program
    constants.ts       Stage/status labels and colours
    format.ts          Currency, dates, LTV, monthly payment
    validation.ts      Zod schemas for form input
    actions/           Server actions (all mutations)
```

### Customising the checklists

The step and document templates live in `src/lib/templates.ts`. `BASE_MILESTONES`
and `BASE_DOCUMENTS` apply to every file; `MILESTONES_BY_LOAN_TYPE`,
`MILESTONES_BY_PROGRAM`, `DOCUMENTS_BY_LOAN_TYPE`, and `DOCUMENTS_BY_PROGRAM` add
to them. Edit these to match how your brokerage actually works — they are the
part of the app most worth tailoring.

Changing a template does not touch existing loans. To pull new template items
into a loan already in flight, use **Sync from template** on the loan page; it
adds anything missing and leaves completed work alone.

The defaults ship with 30+ base steps and ~16 base documents, plus extras per
loan type (purchase contract, payoff statement, draw schedule…) and per program
(VA COE, FHA case number, USDA income limits, Non-QM bank statements). If your
brokerage follows a different list, replace these arrays and every new loan
picks it up.

### Changing the colours

The whole palette is the `@theme` block at the top of `src/app/globals.css`.
`--color-base-*` are the surfaces, `--color-accent-*` the pink, and
`--color-go/stop/wait-*` the green/red/amber status colours. Change them there
and the entire app follows.

---

## Notes on the data model

- Money is stored as `Decimal`, not float, so cents do not drift.
- LTV and monthly P&I are computed on read (`src/lib/format.ts`) rather than
  stored, so they cannot go stale. LTV uses the lesser of appraised value and
  purchase price, as lenders do. An explicitly entered monthly payment overrides
  the computed one.
- Deleting a client cascades to their loans and everything on them. The
  confirmation dialog says how many loans will go.
- `ssnLast4` holds only the last four digits — full SSNs are deliberately not
  stored.

## Handling real borrower data

Login is required on every route, passwords are hashed, and only the last four
digits of an SSN are ever stored. Beyond that, mortgage files carry non-public
personal information with real regulatory obligations, so:

- Keep `AUTH_SECRET` and `DATABASE_URL` out of version control (`.env` is
  gitignored) and rotate them if either leaks.
- Give each person their own account rather than sharing one.
- Make sure your database provider has backups on — Supabase does by default.
- There is no audit trail of who *viewed* what, only of what changed. If your
  compliance requirements need read auditing, that has to be added.
