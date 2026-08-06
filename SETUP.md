# Getting the CRM running

**You do not need a terminal, Node, or any developer tools.** The whole thing
can be done in a browser in about 20 minutes, across three free accounts:
GitHub (already have it), Supabase (the database), Vercel (the hosting).

Steps in order:

1. [Create the database](#1-create-the-database-supabase)
2. [Get your connection string](#2-get-your-connection-string) ← the bit people get stuck on
3. [Create the tables](#3-create-the-tables)
4. [Deploy the site](#4-deploy-the-site-vercel)
5. [Create your login](#5-create-your-login)
6. [Load your loans](#6-load-your-loans)

---

## 1. Create the database (Supabase)

1. Go to [supabase.com](https://supabase.com) → **Start your project** → sign in
   with GitHub.
2. **New project**.
3. Fill in:
   - **Name** — anything, e.g. `mortgage-crm`
   - **Database Password** — click Generate, then **copy it somewhere safe now**.
     You need it in the next step and Supabase will not show it again.
   - **Region** — whichever is closest to you.
4. **Create new project**, then wait ~2 minutes while it provisions.

---

## 2. Get your connection string

In your project, click the **Connect** button in the top bar. A panel opens
showing several connection strings. You want the ones under **Connection
string**, and specifically these two:

| Which one | Looks like | Use it for |
| --- | --- | --- |
| **Transaction pooler** | `...pooler.supabase.com:6543/postgres` | `DATABASE_URL` |
| **Session pooler** | `...pooler.supabase.com:5432/postgres` | `DIRECT_URL` |

Copy both. In each one, replace `[YOUR-PASSWORD]` with the database password
from step 1 — including deleting the square brackets.

So a finished `DATABASE_URL` looks something like:

```
postgresql://postgres.abcdefghijklm:MyRealPassword123@aws-0-us-west-1.pooler.supabase.com:6543/postgres
```

### Why those two and not the "Direct connection"

The panel also offers **Direct connection** (`db.<ref>.supabase.co:5432`). Do
not use it here — it is IPv6-only unless you buy the IPv4 add-on, and Vercel
cannot reach it. Both pooler options are IPv4 and work everywhere.

The two poolers do different jobs: the **transaction** pooler (6543) is built
for serverless apps that open and close connections constantly, which is exactly
how this app runs on Vercel. The **session** pooler (5432) holds a normal
long-lived connection, which is what database migrations need — the transaction
pooler cannot run them.

> **Tip:** if you only manage to get one, use the transaction pooler for
> `DATABASE_URL`. `DIRECT_URL` is optional and only matters if you later change
> the database structure.

---

## 3. Create the tables

Your database is empty. Fill it in without installing anything:

1. In Supabase, open **SQL Editor** in the left sidebar.
2. Open [`supabase-schema.sql`](supabase-schema.sql) from this repository and
   copy the whole file.
3. Paste it into the SQL Editor and press **Run**.

You should see a success message. Under **Table Editor** you will now have
`Loan`, `Client`, `LoanMilestone`, `LoanDocument`, `Task`, `Note`,
`ReferralPartner`, `Activity`, and `User`.

Run this once. Running it twice is harmless but will show errors about types
already existing — nothing is deleted either way.

---

## 4. Deploy the site (Vercel)

1. Go to [vercel.com](https://vercel.com) → sign up with GitHub.
2. **Add New → Project** → import this repository.
3. Expand **Environment Variables** and add three:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the transaction pooler string (port 6543) |
   | `DIRECT_URL` | the session pooler string (port 5432) |
   | `AUTH_SECRET` | a long random string — see below |

   For `AUTH_SECRET`, use any random 40+ characters. Mash the keyboard, or use
   a password generator. It signs your login cookie, so keep it private — and
   note that changing it later signs everyone out.

4. **Deploy**, and wait for it to finish.

---

## 5. Create your login

Open your new Vercel URL. Because no account exists yet, it takes you straight
to a **setup page**. Enter your name, email, and a password (at least 10
characters with a letter and a number).

That is your account. The setup page closes itself permanently the moment it is
used, so nobody else can walk in through it.

Every page requires signing in. To add a colleague later, see
[Adding more people](#adding-more-people).

**If the setup page says it cannot reach the database**, it will tell you which
of the two likely causes applies — usually the SQL from step 3 was not run, or
`[YOUR-PASSWORD]` was left in the connection string.

---

## 6. Load your loans

Send the export from your LOS and it can be loaded for you. To do it yourself,
you will need Node installed — this is the one step that still uses a terminal.

Templates with the exact columns are in `data/`:

- `data/clients.template.csv`
- `data/loans.template.csv`

Copy them, fill them in (Excel and Google Sheets both export CSV), and run:

```bash
npm install
npm run import -- --clients data/clients.csv --loans data/loans.csv --dry-run
npm run import -- --clients data/clients.csv --loans data/loans.csv
```

`--dry-run` shows what would happen without writing anything.

### What actually matters

**Only these are required:**

- Clients: `first_name`, `last_name`
- Loans: `borrower_email` **or** `borrower_name` (matching a client you
  imported), plus `stage`

Everything else is optional. Leave a column blank and the field is simply empty
in the app — fill it in later through the UI.

**Import clients before loans**, since loans link to borrowers by email or name.

### Names it understands

`stage` accepts real names or shorthand: `CTC`, `Clear to Close`, `UW`,
`Underwriting`, `Conditions`, `Closed`, `Pre-Qual`. Same for `loan_type`
(`Refi`, `Cash Out`, `Purchase`, `HELOC`) and `loan_program` (`Conv`, `FHA`,
`VA`, `Jumbo`, `Non-QM`, `Bank Statement`).

Anything it cannot place goes to **Lead** and is listed in a summary at the end
of the run — nothing fails silently.

### What it does for you

Each loan gets its full closing checklist and document list generated from its
type and program, with **every step from already-passed stages marked
complete**. A loan imported at Underwriting arrives showing Lead through
Processing ticked off, so the progress bars mean something immediately.

Set `self_employed` to `yes` on a row to add business returns, a P&L, and
business bank statements to that file.

### Re-running it

Safe. Clients match on email; loans match on `loan_number` if present, otherwise
borrower + loan type + property address. Matches are **updated, not
duplicated**, and checklist progress you have recorded is never overwritten — so
you can fix your spreadsheet and import again without losing work.

---

## Day-to-day

| Task | How |
| --- | --- |
| Add a loan | **New Loan**, top right |
| Move a loan's stage | The dropdown on any pipeline card, or on the loan page |
| Tick off a step or document | Click its ✓/✗ icon |
| See what a loan is waiting on | **What's missing**, at the top of the loan page |
| Log a call or update | **Updates & notes** on the loan page |
| See what needs attention | Dashboard |
| Change your password | Account (your initials, top right) |

### Reading the marks

| Mark | Meaning |
| --- | --- |
| Green ✓ | Done |
| Red ✗ | Missing |
| Amber ◷ | Waiting on someone else |
| Blue half-ring | In progress |
| Dashed grey ring | Not started |

---

## Adding more people

Account creation is deliberately not exposed on the web. To add someone, from a
terminal with the repository and a `.env` containing your `DATABASE_URL`:

```bash
npm run create-user
```

It asks for their email, name, and password. The same command resets a
forgotten password — run it again with the same email and confirm.

---

## Troubleshooting

**Setup page says it cannot reach the database** — either the SQL in step 3 was
not run, or `DATABASE_URL` is wrong. The page shows the underlying error.

**"AUTH_SECRET is missing or too short"** — set it to 40+ characters in Vercel's
environment variables and redeploy.

**Deployed fine but every page errors** — usually `[YOUR-PASSWORD]` was left
literally in the connection string. Fix it in Vercel → Settings → Environment
Variables, then redeploy.

**Changing environment variables does nothing** — Vercel only picks them up on a
new deployment. Go to Deployments → ⋯ → Redeploy.

**Everyone got signed out** — `AUTH_SECRET` changed. Put it back, or have people
sign in again.

**Import says "no client matched"** — that borrower is not in the database yet.
Import your clients file first, and check the spelling matches (or use
`borrower_email`, which is matched exactly).
