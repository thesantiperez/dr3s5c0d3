# Import files

Copy a template, fill it in, and import:

```bash
cp clients.template.csv clients.csv
cp loans.template.csv loans.csv
# fill them in, then from the project root:
npm run import -- --clients data/clients.csv --loans data/loans.csv --dry-run
npm run import -- --clients data/clients.csv --loans data/loans.csv
```

Import clients before loans — loans link to a borrower by `borrower_email` or
`borrower_name`.

Only `first_name` and `last_name` (clients) and a borrower reference plus `stage`
(loans) are required. Leave any other column blank and the field is simply empty
in the app.

See [../SETUP.md](../SETUP.md) for the accepted stage names, what the import
generates, and how re-running behaves.

## A note on what lives here

Everything in this folder **except the `*.template.csv` files is gitignored**,
because your filled-in files contain real borrower data — names, income, credit
scores, the last four of an SSN. Keep it that way: do not force-add them, and do
not email these files around.
