# Mortgage CRM

A CRM for a mortgage brokerage: track every loan from lead to funded, with the
steps and documents each file needs to close, plus notes, tasks, clients, and
referral partners.

Built with Next.js 15 (App Router, server actions), TypeScript, Prisma 7, and
PostgreSQL.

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

Use `npm run db:migrate` instead of `migrate deploy` when you are changing the
schema and want a new migration generated.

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

---

## Layout

```
prisma/
  schema.prisma        Data model
  migrations/          Generated SQL migrations
  seed.ts              Demo data
prisma.config.ts       Prisma 7 CLI config — holds the migration connection URL
src/
  app/                 Routes: dashboard, pipeline, loans, clients, tasks, partners
  components/          UI and client components (forms, inline status pickers)
  lib/
    db.ts              Prisma client, via the pg driver adapter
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

## Before putting real client data in this

This app has **no authentication** — anyone who can reach the URL can read and
edit everything. It is built to run privately (locally, or behind whatever access
control your host provides). Add an auth layer before exposing it publicly or
putting real borrower information in it, and note that mortgage files carry
non-public personal information with real regulatory obligations around how it
is stored and who can see it.
