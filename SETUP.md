# Getting the CRM running

**No terminal. No Node. No connection strings to copy.** Sign up for one
service, click through four screens, and the app sets itself up.

There is one thing that cannot be done for you: creating the account. Signing
up needs your email and someone agreeing to their terms, and that has to be
you. Everything after it is clicking.

---

## 1. Sign up for Vercel — 2 minutes

Go to [vercel.com](https://vercel.com) → **Sign Up** → **Continue with GitHub**.

That is the only account you need. Vercel will create the database for you in
step 3, so you do **not** need to sign up for Supabase separately.

## 2. Import the project — 2 minutes

1. **Add New → Project**
2. Find this repository in the list and click **Import**
3. Open **Environment Variables** and add one:

   | Name | Value |
   | --- | --- |
   | `AUTH_SECRET` | a long random string (there is one ready for you in the chat) |

   This signs your login cookie. Keep it private. Changing it later just signs
   everyone out; it destroys nothing.

4. Click **Deploy** and wait for it to finish.

> **Which branch?** Vercel deploys your repository's default branch. If the CRM
> code is on a different branch, open **Settings → Git → Production Branch**
> and pick it, then redeploy.

## 3. Add the database — 2 minutes

In your new Vercel project:

1. Open the **Storage** tab
2. **Create Database** → choose **Supabase**
3. Accept the defaults and create it

Vercel creates the Supabase project and fills in the credentials for you.
Nothing to copy, nothing to paste.

Then **redeploy** so the app picks it up: **Deployments → ⋯ → Redeploy**.
Settings only reach the app on a fresh deployment.

## 4. Open it and finish — 2 minutes

Click your app's URL. It shows a **setup page** with three steps and tells you
exactly where you are:

1. **Database connected** — green tick if step 3 worked
2. **Tables created** — press **Create the tables**. The app builds its own
   database structure; it takes a few seconds
3. **Account created** — your name, email, and a password (10+ characters with
   a letter and a number)

Then sign in. That is it — you are live.

The setup page closes itself permanently once your account exists, so nobody
can walk in behind you.

---

## If something looks wrong

The setup page diagnoses itself. Whatever it shows is the actual problem:

| It says | What to do |
| --- | --- |
| **No database connected** | Step 3 was skipped, or you have not redeployed since. Add the Supabase database under Storage, then Deployments → ⋯ → Redeploy. |
| **Database connected, but empty** | Normal. Press **Create the tables**. |
| **Create your account** | Everything is ready. Fill it in. |

Other things that come up:

**"AUTH_SECRET is missing or too short"** — add it under Settings →
Environment Variables (40+ characters), then redeploy.

**Changed a setting and nothing happened** — Vercel only applies environment
variables on a new deployment. Deployments → ⋯ → Redeploy.

**Everyone got signed out** — `AUTH_SECRET` changed. Put the old one back, or
just sign in again.

---

## 5. Load your loans

Send your LendingPad export — any format, all columns — and it can be loaded
for you.

To do it yourself you will need Node and a terminal; this is the only step that
still does. Templates with the exact columns are in `data/`:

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

Everything else is optional — leave it blank and the field is empty in the app.

**Import clients before loans**, since loans link to borrowers by email or name.

### Names it understands

`stage` takes real names or shorthand: `CTC`, `Clear to Close`, `UW`,
`Underwriting`, `Conditions`, `Closed`, `Pre-Qual`. Same for `loan_type`
(`Refi`, `Cash Out`, `Purchase`, `HELOC`) and `loan_program` (`Conv`, `FHA`,
`VA`, `Jumbo`, `Non-QM`, `Bank Statement`).

Anything it cannot place goes to **Lead** and is listed at the end of the run —
nothing fails silently.

### What it does for you

Each loan gets its full closing checklist and document list generated from its
type and program, with **every step from already-passed stages marked
complete**. A loan imported at Underwriting arrives showing Lead through
Processing ticked off, so the progress bars mean something immediately.

Set `self_employed` to `yes` to add business returns, a P&L, and business bank
statements to that file.

### Re-running it

Safe. Clients match on email; loans match on `loan_number` if present,
otherwise borrower + loan type + property. Matches are **updated, not
duplicated**, and progress you have recorded is never overwritten.

---

## Day-to-day

| Task | How |
| --- | --- |
| Add a loan | **New Loan**, top right |
| Move a loan's stage | The dropdown on any pipeline card, or on the loan page |
| Tick off a step or document | Click its ✓/✗ icon |
| See what a loan is waiting on | **What's missing**, top of the loan page |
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

## Adding other people

Account creation is deliberately not on the web — the setup page only ever
creates the first one. To add a colleague, from a terminal with the repository
and a `.env` holding your `DATABASE_URL`:

```bash
npm run create-user
```

It asks for their email, name, and password. The same command resets a
forgotten password — run it again with the same email and confirm.
