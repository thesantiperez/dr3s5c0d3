# Getting the CRM running

Two paths. Pick one.

- **[Path A — hosted](#path-a--hosted-vercel--supabase)**: a real URL you can open
  from your phone or office. ~20 minutes, free tier is fine.
- **[Path B — your own computer](#path-b--your-own-computer)**: fastest to try,
  but only works on that machine while it is running.

Either way, the last two steps are the same: **create your login**, then
**import your loans**.

---

## Path A — hosted (Vercel + Supabase)

### 1. Create the database (Supabase)

1. Go to [supabase.com](https://supabase.com) → sign up → **New project**.
2. Give it a name, set a database password, pick a region near you.
   **Save that password** — you need it in a moment.
3. Wait for provisioning (~2 min).
4. Go to **Project Settings → Database → Connection string → URI**. You will
   copy two versions of this:
   - **Transaction pooler** (port `6543`) → this is your `DATABASE_URL`
   - **Session/direct** (port `5432`) → this is your `DIRECT_URL`

   Replace `[YOUR-PASSWORD]` in both with the password from step 2.

### 2. Deploy the app (Vercel)

1. Go to [vercel.com](https://vercel.com) → sign up with GitHub.
2. **Add New → Project** → import this repository.
3. Before clicking Deploy, open **Environment Variables** and add three:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the pooler URI (port 6543). Add `?pgbouncer=true` on the end |
   | `DIRECT_URL` | the direct URI (port 5432) |
   | `AUTH_SECRET` | a long random string — see below |

   Generate `AUTH_SECRET` by running `openssl rand -base64 32` in a terminal, or
   use any random 40+ character string. It signs your login cookie; keep it
   private, and note that changing it later signs everyone out.

4. Click **Deploy**.

### 3. Create the database tables

The app is deployed but the database is still empty. On your computer, with
[Node.js 20+](https://nodejs.org) installed:

```bash
git clone <this repository>
cd <repository>
npm install

cp .env.example .env
```

Open `.env` and paste in the same three values you gave Vercel. Then:

```bash
npx prisma migrate deploy
```

That creates every table. You only do this once (and again whenever the schema
changes).

Now skip to [Create your login](#create-your-login).

---

## Path B — your own computer

You need [Node.js 20+](https://nodejs.org) and PostgreSQL.

```bash
git clone <this repository>
cd <repository>
npm install

cp .env.example .env
```

Edit `.env`:

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/mortgage_crm?schema=public"
AUTH_SECRET="paste-a-long-random-string-here"
```

Then create the database and tables, and start it:

```bash
createdb mortgage_crm
npx prisma migrate deploy
npm run dev
```

It runs at <http://localhost:3000>.

> Don't want to install PostgreSQL? Create a free Supabase project (Path A,
> step 1) and use its connection string here instead. Everything else is the same.

---

## Create your login

There is no public sign-up — accounts are made deliberately, from the command
line:

```bash
npm run create-user
```

It asks for your email, name, and password (minimum 10 characters, with a letter
and a number). Run it again for each person at the brokerage who needs access.

You can now sign in. Every page requires a login; signed-out visitors are sent
to the sign-in screen.

To reset a forgotten password, run `npm run create-user` again with the same
email and confirm the reset prompt.

---

## Import your loans and clients

Two CSV files. Templates with the exact column names are in `data/`:

- `data/clients.template.csv`
- `data/loans.template.csv`

Copy them, fill in your data (Excel and Google Sheets both export CSV), and run:

```bash
npm run import -- --clients data/clients.csv --loans data/loans.csv
```

Add `--dry-run` first to see what it would do without writing anything.

### What actually matters

**Only these are required:**

- Clients: `first_name`, `last_name`
- Loans: `borrower_email` **or** `borrower_name` (must match a client you
  imported), plus `stage`

Everything else is optional — leave any column blank and the field is simply
empty in the app. You can fill it in later through the UI.

**Import clients before loans**, since loans link to borrowers by email or name.

### Stage names it understands

The `stage` column accepts the real names or common shorthand — `CTC`,
`Clear to Close`, and `clear-to-close` all work, as do `UW`/`Underwriting`,
`Conditions`/`Conditional Approval`, `Closed`/`Funded`, `Pre-Qual`/`Pre-Approval`.
Anything it cannot place lands in **Lead** and is listed in the summary at the
end of the run, so nothing fails silently.

Same for `loan_type` (`Refi`, `Cash Out`, `Purchase`, `HELOC`) and
`loan_program` (`Conv`, `FHA`, `VA`, `Jumbo`, `Non-QM`, `Bank Statement`).

### What the import does for you

For each loan it generates the full closing checklist and document list based on
the loan type and program, then **marks every step from earlier stages
complete** — so a file you import at Underwriting already shows its Lead through
Processing steps ticked off, and its progress bars are meaningful straight away.

Set `self_employed` to `yes` on a row to add business returns, a P&L, and
business bank statements to that file's document list.

### Re-running it

Safe. Clients match on email; loans match on `loan_number` if you supply one, or
otherwise on borrower + loan type + property address. Matches are **updated, not
duplicated**, and a loan's checklist progress is never overwritten — so you can
correct your spreadsheet and re-import without losing work.

---

## Day-to-day

| Task | How |
| --- | --- |
| Add a loan | **New Loan** button, top right |
| Move a loan's stage | The dropdown on any pipeline card, or on the loan page |
| Tick off a step or document | Checkbox / status dropdown on the loan page |
| Log a call or update | **Updates & notes** on the loan page |
| See what needs attention | Dashboard |
| Add a colleague | `npm run create-user` |
| Change your password | Account (initials, top right) |

---

## Troubleshooting

**"AUTH_SECRET is missing or too short"** — set `AUTH_SECRET` to 32+ characters
in `.env` (and in Vercel's environment variables), then restart.

**"Can't reach database server"** — check `DATABASE_URL`. On Supabase, confirm
you replaced `[YOUR-PASSWORD]` with the real password.

**Migrations fail on Supabase but the app works** — you are pointing migrations
at the pooler. Set `DIRECT_URL` to the port-5432 connection string; PgBouncer
cannot run the statements migrations need.

**Everyone got signed out** — `AUTH_SECRET` changed. Set it back, or have people
sign in again.

**Import says "no client matched"** — that borrower is not in the database yet.
Import your clients file first, and check the spelling matches (or use
`borrower_email`, which is matched exactly).
