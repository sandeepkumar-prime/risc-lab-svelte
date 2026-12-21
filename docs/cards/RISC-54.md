# RISC-54: Transactions, more filters and transaction details

Slice B of the transaction explorer (split agreed in RISC-Q101 on RISC-53): the More filters panel and the row details modal, ported from the reference's `transaction-explorer.component.{ts,html}` into `src/routes/(app)/transactions/+page.svelte`, which RISC-53 built without them. Branch `card/RISC-54`, from main `8907ffd` (RISC-53 merged). `RISC-53 blocks RISC-54`: RISC-53 is Done, so nothing waits.

## Assess, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

### In one paragraph

Everything the slice stands on is on main: the page, its rules module (`transaction-list.ts` already parses and writes `from`, `to`, `minAmount`, `maxAmount`, `country`, and counts them in Clear (n)), the mock back end's filters, `Modal`, `Badge`, `referenceData.countries()`, `countryName`, `flag`, `HIGH_RISK_COUNTRIES`, and the `/alerts` and `/customers/<id>` routes the modal links to. What is missing is about 40 template lines and one flag in the old component; at the 1.6x the list ports grew, about 120 lines here. One slice.

Change readiness (`prime:change-readiness`, `--intent` with the page and the page-spec config): **proceed with review**. Not "proceed" because there is no codebase assessment, the change is not made yet (no base/head comparison, no canary). Nothing points at a risk. Card: `~/.readiness/work/changes/Port-the-old-Transactions-More-filte-2026-12-21.md` on the runner's machine; log `.prime/tmp/RISC-54/change-readiness.log` in the programme folder.

### Where the application sits

- New app: `risc-lab-svelte`, repository root. Worktree `.prime/tmp/RISC-54/work` in the programme folder.
- Reference (read only): `risc-lab` at `cba2465`, `src/app/features/transactions/transaction-explorer.component.ts` (`showAdvanced`, `ADVANCED`, `selected`, `isHighRisk`) and `.html` (the `*ngIf="showAdvanced"` panel and the `<app-modal>`).

### Baseline (before the change)

Main `8907ffd`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50780433846 (success): acceptance 142 of 142, build output 2 of 2, unit 2,246 of 2,246 in 114 files, e2e 115 (main config) + 60 (page specs) + 16 (onboarding) + 19 (alert detail) + 15 (profile). **2,615 of 2,615 pass**, none failed. Log: `.prime/tmp/RISC-54/main-ci.log` in the programme folder.

### Commands (the new app's own)

As `.prime/facts.md` "Target build and test" (already there): `node --test tests/acceptance/*.test.mjs`, `npm ci`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e` (five Playwright configs). Pipeline `.github/workflows/ci.yml`, job `ci`. This machine (macOS) runs them natively: `npm ci` passed in the worktree.

### Change map

- Lands in:
  - `src/routes/(app)/transactions/+page.svelte`: a "More filters" ghost button in the toolbar (`aria-expanded`, chevron up/down) toggling a `filter-panel--grid` with From, To (`type=date`), Min and Max amount (USD) (`type=number`, min 0, step 100, placeholders "0" and "No limit"), Counterparty country (select, "Any country" then `<flag> <name>` from `referenceData.countries()`); each writes on `change` through `updateSearch`. The panel opens by itself when the URL carries one of `country`, `minAmount`, `maxAmount`, `from`, `to`, and stays open after (`showAdvanced = showAdvanced || ...`; quick ranges therefore open it too). Rows get `tabindex=0`, click and Enter set `selected`; the customer link stops propagation. A `Modal` titled "Transaction <id>": hero (direction icon, signed amount, "Received from" / "Sent to" counterparty, "Flagged by monitoring" badge), details list (date `EEEE, MMM d, y, HH:mm`, channel upper case, description, customer link with id, account mono, counterparty, country with " (FATF high-risk / sanctioned)" in `text-danger`), footer links Screen counterparty (`/screening?name=&country=`), All activity for customer (`/transactions?customerId=`), Related alerts when flagged (`/alerts?q=<customerName>&status=all`); each link closes the modal.
  - `transaction-list.ts`: likely an `ADVANCED` list and a small `hasAdvanced(filters)` helper, testable from the old line.
  - `playwright.pages.config.ts`: this card's titles in `transactionListSpecs` or a list of its own (Plan decides; RISC-53's AC1 test pins that list's contents, so a list of its own is the likely answer).
- Uses, on main: `Modal.svelte` (Escape closes, dialog role named by title), `Badge`, `countryName`, `flag`, the date formatter, `customers.transactions`.
- Mock back end: `GET /api/transactions` already filters `country`, `minAmount`, `maxAmount`, `from`, `to`. Nothing to add.
- Entry points: the sidebar link and any bookmark to `/transactions`; a bookmark with an advanced filter opens the panel. What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. On success the page only reads (no write to the mock database); the modal's links navigate in the app. On failure the list shows the error state with Try again (unchanged); the modal only shows a row already loaded, so it makes no request and cannot fail on its own.
- Other repositories: the programme's only other one is the reference, read only. Nothing shared to break.

### Side-by-side

The reference's tests that RISC-53 left out, run against main's build (`8907ffd`, native Chromium, retries 0) with a scratch config (`.prime/tmp/RISC-54/sbs.config.ts`, not committed). Reference side: RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), all pass.

| Test | Reference `cba2465` | New app `8907ffd` | Fails at |
|---|---|---|---|
| `transactions.spec.ts` advanced filters: amount range and counterparty country | pass | fail | no "More filters" button |
| `transactions.spec.ts` clicking a row opens the transaction details | pass | fail | no dialog "Transaction T000466" |
| `resilience.spec.ts` table rows open with Enter and dialogs close with Escape | pass | fail | no dialog `/^Transaction T\d+/` |
| `transactions.spec.ts` details link to screening the counterparty | pass | fail | no dialog; after this card it would still fail at its last line, the `/screening` "Results for" heading |
| `customers.spec.ts` Customer 360 header shortcuts open screening and transactions | pass | fail | `/screening` has no "Results for" heading (not this card's page) |

Input count 5, differences 5, two groups: (1) the panel and the modal are not on the page (4 tests, this card); (2) the Screening page is RISC-15's placeholder (the last step of one of those 4, and all of the Customer 360 test). No card exists for Screening on the board (RISC-53's risk note stands). Log: `.prime/tmp/RISC-54/sbs-main.log` in the programme folder.

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### INVEST and slice (`prime:slicing`)

Independent (needs only main), negotiable, valuable (rows open, every filter has a control: a person can try both), estimable (RISC-53's shape), small (about 120 lines of page plus a few of config; roadmap of about three steps), testable (three reference tests whole, one up to its screening step). One card; no separate card proposed. The Screening page is outside this card and outside this repository's board today; it is named again for Plan.

Budget: RISC-53 (about 430 lines, two send-backs) cost $26.61; this card is about a third of it. Estimate $12 to $25, inside the $40 budget.

### Decisions I took (SA-3)

- Local runs natively on macOS (native npm, Playwright's Chromium), as RISC-53's Build did.
- The scratch side-by-side config reaches the worktree's `node_modules` through a symlink in the scratch folder.

### Decisions for Plan (each with my proposed default)

1. Criteria. Default: AC1 the reference's "advanced filters…", "clicking a row opens the transaction details" and "table rows open with Enter and dialogs close with Escape" pass unchanged in the page-spec run; AC2 "details link to screening the counterparty" passes up to the URL `/screening?name=…` (its last step waits for a Screening page), shown by a test of this card's own; AC3 the panel's opening rule and the modal's text (hero, details list, the three links and when Related alerts shows) equal the old template's, by unit tests written from the old code; AC4 reference gates (check, style budget) pass; AC5 existing tests unchanged and the pipeline green on the final commit.
2. Known differences: none intended for this slice; the Screening page's heading is outside the agreed inputs. Default: as stated.
3. Consequence: contained (read-only page over the in-browser mock back end). Default: contained.

### Checkpoint (Assess done)

- Learned: baseline 2,615 of 2,615 on main `8907ffd`; 5 of 5 left-out tests differ, 4 for this card, the Screening page for the rest; one slice.
- Next step: Plan, ask the question above (criteria, known differences, consequence) in one batch.
- Waits on: no card.

## Plan, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Standing answers read (`.prime/answers.yaml` SA-1 to SA-4; Relay: none). SA-2 covers the existing tests; nothing covers the criteria, known differences or consequence, so they went to the person as one question (criteria, three items, the defaults above). Card parked in Plan, claim released by the question.

### Checkpoint (Plan, waiting on the answer)

- Next step: on the answer, write the `Consequence:` line, the design (page additions, an `ADVANCED` helper in `transaction-list.ts`, a list of this card's own in `playwright.pages.config.ts`, desktop `testIgnore` unchanged) and a roadmap of about three tasks (Test design; panel; modal), have the design read fresh, then Test design.
- Waits on: the person's answer; no card.
