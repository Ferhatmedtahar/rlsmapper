# Security

## Reporting a problem in rlsmapper

Please report security problems in the scanner itself privately, through GitHub's private vulnerability reporting on this repository (Security tab, "Report a vulnerability"). Don't open a public issue.

Include the version, what you ran, and what happened. You'll get a reply within a week.

## A missed bug or a false alarm is not a security report

If rlsmapper missed a hole in your app, or flagged safe code, open a normal issue with a small code sample. Never paste real keys, connection strings or customer data.

## Found a hole in someone else's project with rlsmapper?

Report it privately to that project's maintainers (their SECURITY.md or GitHub private vulnerability reporting) and wait for a fix before mentioning it anywhere.

## What the tool does with your data

See [docs/security-review.md](docs/security-review.md). In short: it reads your files and, only for `pull`, your database catalogs in a read-only transaction. It sends nothing anywhere and never writes to your database.
