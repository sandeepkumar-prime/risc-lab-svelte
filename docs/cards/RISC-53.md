# RISC-53: Transactions, transaction explorer page

Port the reference's Transactions page (`/transactions`, `transaction-explorer.component.{ts,html}`) to `src/routes/(app)/transactions/+page.svelte`, today RISC-15's placeholder. Slice of RISC-1. Branch `card/RISC-53`.

## Assess, the card lead (ripley, lead-hardayal), 2026-12-21

### In one paragraph

Everything the page stands on is on main: `customer.transactions()` and the mock `GET /api/transactions` with totals (RISC-29, RISC-8), the list components, modal, toast, countries and `HIGH_RISK_COUNTRIES`. What is missing is the page itself: about 310 reference lines (175 component, 135 template). At the rate the customer list (227 to 367, 1.6x) and alert queue (271 to 442, 1.6x) ports grew, that is about 500 lines here, over the 400-line slice limit. I propose a split in two (below); the question is on the card.

Change readiness (`prime:change-readiness`, `--intent` with the page, the customer service and the page-spec config): **proceed with review**. Not "proceed" only because there is no codebase assessment, no measurable CI gate for a planned change and no canary; nothing points at a risk. Card: `~/.readiness/work/changes/Port-the-old-Transactions-explorer-p-2026-12-21.md` on the runner's machine; log `.prime/tmp/RISC-53/logs/change-readiness.log` in the programme folder.

### Where the application sits

- New app: `risc-lab-svelte`, repository root; worktree `.prime/tmp/RISC-53/work` in the programme folder, branch `card/RISC-53` from main `b1d8136` (GitHub's main head on 2026-12-21; pushed and linked from the card).
- Reference (read only): `risc-lab` at `cba2465`: `src/app/features/transactions/transaction-explorer.component.ts` (175), `.html` (135), `transactions.module.ts` (route `''`, title `Transactions · RiskGuard`).

### Baseline (before the change)

Main `b1d8136`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50728975040 (success): acceptance checks 115 of 115, build output 2 of 2, unit 1773 of 1773 in 107 files, e2e 115 (main config) + 41 (page specs) + 16 (onboarding) + 19 (alert detail) + 15 (profile), none failed. 2,096 of 2,096 pass. Log: `.prime/tmp/RISC-53/logs/main-ci.log` in the programme folder.

### Commands (the new app's own)

`npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (five Playwright configs; builds and previews on 4317 itself, or `BASE_URL`). Pipeline: `.github/workflows/ci.yml`, job `ci`. Written to `.prime/facts.md` ("Target build and test"), which had only the reference's line.

This machine (WSL) has no Linux npm, so local runs go in `mcr.microsoft.com/playwright:v1.65.2-noble` with the checkout mounted at `/w`, as RISC-14 and RISC-48 did.

### Change map

- Lands in:
  - `src/routes/(app)/transactions/+page.svelte` (placeholder now): page header with Export CSV; four stat cards (matching, inflow, outflow with net, flagged as a toggle button); toolbar (search, Direction, Monitoring flag, More filters, Clear (n)); Channel chips (`role=group` "Channels", `aria-pressed`); Quick date ranges (7, 30, 90 days, UTC dates from now); More filters panel (From, To, Min and Max amount, Counterparty country from `referenceData.countries()`; opens by itself when one of those is set); customer banner with "Show all customers"; error with retry, skeleton, empty state with "Clear filters"; table (date `MMM d` / `HH:mm`, id, customer link, channel chip, counterparty with flag, country name and " · high-risk", signed amount, Flagged badge), sortable on date, id, customerName, channel, counterparty, amount; pagination 25, 50, 100; row click or Enter opens the details modal (title "Transaction <id>", hero, details list, links Screen counterparty, All activity for customer, Related alerts when flagged).
  - A pure module beside it (`transaction-list.ts`, as `customer-list.ts` and `alert-list.ts`): defaults, `parse` from the query string, `update` to the query string with defaults dropped and page reset to 1, channel toggle, quick range, active filter count, net, CSV text (12 columns, every value quoted, `"` doubled) and the toast text ("<n> of <total> transactions exported", " (first 200)" when over 200).
  - `playwright.pages.config.ts`: this card's reference titles in a list of its own (as RISC-47 and RISC-48 did).
  - `e2e/transactions.spec.ts`: the reference's file copied byte-identical (not on the target yet).
- Uses, on main: `customer.transactions` (RISC-29, AC3 proves its request), `api` and `errorMessage` (RISC-11), PageHeader, StatCard, EmptyState, ErrorState, Skeleton, Pagination, SortHeader, Modal, Badge, `countryName`, `flag`, the date formatter, `toast`, `referenceData.countries()`, `HIGH_RISK_COUNTRIES`.
- Mock back end (on main, `src/lib/core/mock/mock-api.ts` line 616, reference specs in `mock-api.customers.spec.ts`): `GET /api/transactions` filters customerId, channel (list), direction, flagged, country, min and max amount, from, to, q; sorts; pages; and answers `totals` (inflow, outflow, flagged) over the whole filtered set. Nothing to add.
- Entry points: the sidebar link; the customer 360's "Transactions" shortcut (`?customerId=`); "All activity for customer" in the modal; a bookmark with any filter in the query. What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. On success the page reads only (no write to the mock database); Export makes a browser download `transactions-<UTC date>.csv` of up to 200 rows and toasts "Export ready". On failure the list shows the error state with Try again (RISC-11's `errorMessage`); a failed export only clears "Exporting…"; a rejected token sends the person to `/login?expired=1` (RISC-11).

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The reference's `e2e/transactions.spec.ts` (12 tests, copied unchanged into a scratch copy of main) and the `/transactions` rows of the smoke, keyboard and phone specs, run against the new app's main build (`b1d8136`, Playwright image, retries 0) with a scratch config (`.prime/tmp/RISC-53/sbs/sbs-risc53.config.ts`, not committed). The reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all pass.

| Spec | Reference `cba2465` | New app `b1d8136` |
|---|---|---|
| `transactions.spec.ts` "Transaction explorer" (12) | 12 pass | 12 fail |
| `resilience.spec.ts` Smoke `/transactions` | pass | fail |
| `resilience.spec.ts` "table rows open with Enter and dialogs close with Escape" | pass | fail |
| `mobile.spec.ts` "/transactions has no horizontal page scroll" | pass | fail |

Input count 15, differences 15, one group: the page is RISC-15's placeholder, with no level-one "Transactions" heading and no table, so each spec stops at its first look (for example the explorer's `beforeEach`: `getByRole('heading', { name: 'Transactions', level: 1 })` not found; the keyboard spec: no `table tbody tr`). Log: `.prime/tmp/RISC-53/logs/sbs-new.log` in the programme folder.

Not this card's to turn on: "details link to screening the counterparty" ends on `/screening` with a "Results for" heading, and "Customer 360 header shortcuts open screening and transactions" needs Screening too; `/screening` is a placeholder with no card (risk note posted). The page's own link address is provable here (`/screening?name=<counterparty>&country=<code>`).

### INVEST and slice (`prime:slicing`)

- Independent: yes, needs only what is on main.
- Negotiable, Estimable: yes; same shape as the customer list and alert queue.
- Valuable, Testable: yes; each spec is a flow a person can try.
- Small: no. About 500 lines by the 1.6x the two list ports grew (above), against about 400; roadmap of about five steps (rules module, list and stat cards, filters and URL, modal, export and pipeline wiring).

The first part that could merge by itself: the list without the More filters panel and the details modal. Proposed split:
- **Slice A, "Transactions: explorer list"** (this card, retitled): stat cards with the flagged toggle, search, Direction and Monitoring flag selects, Channel chips, Quick date ranges, customer banner, filters in the URL, sort, pagination, error, loading and empty states, Export CSV with its toast. Specs: totals, channel chips, selects, flagged card, quick ranges, sort, customer deep link, empty state, export (9), smoke and phone rows: 11. About 390 lines.
- **Slice B, "Transactions: more filters and transaction details"** (new card, after A): the More filters panel (From, To, amounts, country) and the row details modal with its three links. Specs: "advanced filters…", "clicking a row opens…", "table rows open with Enter…" (3); the screening-link spec waits for a Screening page. About 115 lines.

Until B, A would show rows that do not open and no More filters button (a known difference for the person to agree, as RISC-47's was).

### Question asked (Assess)

The split, one item, default: split as above; the other choice is one card of about 500 lines, as the alert queue went in at 442. A split is a person's act; the exit criterion "one slice, or a person agreed its slices" waits on it.

### Answer (RISC-Q101, sandeep.kumar, 2026-12-21)

Split as proposed (default accepted). This card is now slice A, retitled "Transactions: explorer list". The person created RISC-54 "Transactions: more filters and transaction details" (slice B) and linked it; I added `RISC-53 blocks RISC-54`, as the agreed order was B after A. The exit criterion "one slice, or a person agreed its slices" now holds. Baseline, branch and commands above stand (branch re-used from origin `d07af68`).

### Decisions I took (SA-3)

- Local runs in Playwright's image (no Linux npm on this machine); card branch pushed over HTTPS (SSH host key fails here).
- The side-by-side's spec file is a scratch copy of the reference's, written from the reference working copy (this session may not copy files out of it directly); committed byte-identical in Test design, checked against `risc-lab` then.
- The pure module beside the page, as RISC-16, RISC-29 and RISC-36 did.

### Decisions for Plan (each with my proposed default)

1. Criteria (slice A): the 9 explorer specs, smoke and phone rows pass unchanged in the page-spec run; the rules module's parse, update, CSV text and toast text equal the old component's (unit, from the old code); existing tests unchanged, check, build and pipeline green. Default: as listed.
2. Known differences: slice A only, rows do not open and no More filters until slice B. Default: intended, until slice B.
3. Consequence: contained (a read-only page over the in-browser mock back end; the export is a local download). Default: contained.

## Plan, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Standing answers read (`.prime/answers.yaml` SA-1 to SA-4; Relay: none). SA-2 covers the existing tests (unchanged, they pass). No standing answer covers the criteria, the known differences or the consequence mark, so they are one question (RISC-Q, three items), below.

### Known differences (slice A, proposed category for each)

1. Rows do not open: no row click, no Enter, no details modal and its three links (Screen counterparty, All activity for customer, Related alerts). Proposed: intended, until RISC-54.
2. No "More filters" button or panel (From, To, Min and Max amount, Counterparty country). A bookmark carrying `from`, `to`, `minAmount`, `maxAmount` or `country` still filters the list (the URL is parsed in full) but shows no control to change them, and they count in "Clear (n)". Proposed: intended, until RISC-54.
3. Not run here, and outside this card: "details link to screening the counterparty" and "Customer 360 › header shortcuts open screening and transactions" need a Screening page, which has no card (risk note on this card). Proposed: outside the agreed inputs.

The comparison leaves nothing else out: the CSV text and the toast text are compared whole; the file name carries today's UTC date in both apps.

### Proposed criteria (the default of the question)

- AC1 The old app's nine "Transaction explorer" end-to-end tests for this slice (`e2e/transactions.spec.ts`, copied byte-identical: shows totals for the full ledger and 25 rows per page; channel chips filter and combine; direction and monitoring-flag selects filter the ledger; the flagged KPI card toggles a flagged-only view; quick date ranges narrow the period; sorting by amount puts the largest transaction first; customer deep link scopes the ledger and can be cleared; searching for nonsense shows an empty state with a reset; exports the current view as CSV) pass on the new app; its other three stay deferred by title for RISC-54 or the Screening page.
- AC2 The old app's `/transactions` smoke row (`resilience.spec.ts`) and phone-layout test (`mobile.spec.ts`) pass unchanged.
- AC3 The page's rules (reading filters from the URL, writing them back with defaults dropped and the page reset to 1, the channel toggle, the quick ranges, the active filter count, the CSV text and the export toast text) give the same results as the old component's code for the same inputs, shown by unit tests written from the old code.
- AC4 Reference gates: `npm run check` (strict TypeScript, `tsconfig.json`, as the old app's `tsconfig.json`) and the component style budget (`tests/build/RISC-11-AC7-component-styles.test.mjs`, as `angular.json`) pass. Lint and coverage threshold: not carried over, the old app has none.
- AC5 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Consequence (proposed): contained, a read-only page over the in-browser mock back end; the export is a local download.

### Checkpoint

- Learned: Assess holds (baseline 2,096 of 2,096 on main `b1d8136`, change map, side-by-side 15 of 15 differ); split agreed (RISC-Q101), RISC-54 is slice B, `RISC-53 blocks RISC-54`.
- Open: the Plan question (criteria, known differences, consequence). The design and roadmap follow the answer.
- Next step: on the answer, write the `Consequence:` line, a short design and a roadmap of about four tasks (rules module with unit tests; list, stat cards and states; filters, chips, ranges and URL; export and the page-spec config), add the tasks to the card, have the design read fresh, then Test design.
- Waits on: no card.

### Answer (RISC-Q104, sandeep.kumar, 2026-12-21)

All three defaults accepted: the criteria AC1 to AC5 above are the person's, as written; the known differences 1 and 2 are intended until RISC-54 and 3 is outside the agreed inputs; the consequence mark is contained. Recorded here only; the card's description is the person's and is not edited.

Consequence: contained (a read-only page over the in-browser mock back end; the export is a local download)

### Design

The customer list's shape (RISC-29), which a reviewer already knows:

- `src/routes/(app)/transactions/transaction-list.ts`, pure, no Svelte: `TransactionFilters` and `DEFAULTS` (the old component's, incl. the More filters keys `from`, `to`, `minAmount`, `maxAmount`, `country`, so a bookmark still filters: known difference 2); `parse(params)`; `updateSearch(filters, patch)` (page back to 1, defaults dropped, Angular's query encoding, the same helper as `customer-list.ts`, copied rather than shared so RISC-29's file is unchanged); `toggleChannel`; `quickRange(days, now)` (UTC dates); `activeFilterCount`; `net(totals)`; `toCsv(rows)` (12 columns, every value quoted, `"` doubled); `exportToast(n, total)`. Each written from the old component's code, line by line.
- `+page.svelte`: `filters = $derived(parse(page.url.searchParams))`; one `$effect` loads `customers.transactions(filters)` on each query change or retry, and drops an answer a newer load has overtaken (a local `AbortController` checked on arrival, as the customer page; the service takes no signal and is left unchanged). Markup is the old template's on the shared components (PageHeader with Export CSV, four StatCard, toolbar, chips `role=group` with `aria-pressed`, quick ranges, customer banner, ErrorState, Skeleton, EmptyState, table with SortHeader, Pagination 25/50/100). No row click, no More filters (known differences 1 and 2).
- Export: `customers.transactions({ ...filters, page: 1, pageSize: 200 })`, `toCsv`, a Blob download `transactions-<UTC date>.csv`, `toast.success('Export ready', exportToast(...))`; on failure only "Exporting…" clears, as the old.
- `playwright.pages.config.ts`: a list `transactionListSpecs` (AC1's nine titles, the `/transactions` smoke and phone rows) and two projects of its own (desktop: `transactions.spec.ts`, `resilience.spec.ts`; phone: `ref-mobile.spec.ts`), each with that list as its grep, because RISC-16's AC1 pins the top-level grep and RISC-47's the case projects' (as RISC-48 did).
- `e2e/transactions.spec.ts`: the reference's, byte-identical (blob hash checked, as RISC-29's AC1 test does).

Size: module about 110, page about 280, config about 20 lines; about 410 with tests excluded, at the agreed slice.

### Roadmap (tasks, also on the card)

1. Test design: acceptance tests `tests/acceptance/RISC-53-AC1..AC5-*.test.mjs` (spec byte-identical, titles selected, deferred three not selected; the smoke and phone rows selected; the unit spec for the rules exists and names AC3; check and style test in the pipeline), `e2e/transactions.spec.ts` copied, config lists, `transaction-list.spec.ts` unit tests from the old code; committed and pushed failing; draft pull request.
2. Rules module `transaction-list.ts` until its unit tests pass.
3. Page: list, stat cards with the flagged toggle, states, sort and pagination.
4. Page: search, selects, channel chips, quick ranges, customer banner, Clear (n).
5. Export CSV with its toast; full pipeline green on the last commit; tick each task with its proof.

### Fresh read of the design

No specialists in this run's brief, so no fresh reader could be started; I read the design again myself against AC1 to AC5 in a later turn (findings below).

Findings (each resolved in the design or the roadmap):

1. The main run would pick up `e2e/transactions.spec.ts` on desktop, where its three deferred tests fail. Resolved: add `'**/transactions.spec.ts'` to the desktop `testIgnore` in `playwright.config.ts`, as RISC-47 did for `cases.spec.ts`; AC1's acceptance test checks "pages run yes, main run no", as RISC-29's does.
2. `playwright.config.ts`'s `deferredSpecs` keeps the `/transactions` phone row: RISC-15's acceptance test pins that list, and RISC-29 left its `/customers` rows there too. The row runs in this card's phone project instead (AC2). Not a change to the main run.
3. The new projects must not change what existing acceptance tests read: RISC-29's AC2 reads `pageSpecs`, RISC-16's the top-level grep, RISC-47's and RISC-48's their own lists. Resolved: a list and projects of this card's own, nothing added to the existing lists; Test design runs all of `tests/acceptance` after the config change to prove it.
4. AC4's style budget covers the new page with no change, because `RISC-11-AC7-component-styles.test.mjs` measures every `.svelte` under `src/`. AC4's acceptance test only checks that the check and style steps stay in the pipeline.
5. The keyboard spec's "table rows open with Enter…" shares `resilience.spec.ts` with the smoke row; the grep by full title keeps it out (it is RISC-54's).
6. Cancelling a stale load: `customers.transactions` takes no signal. Decision: drop a stale answer in the page rather than change RISC-29's service; no behaviour a person sees differs (the old switchMap also only discarded it).

### Checkpoint (Plan)

- Done: criteria agreed (RISC-Q104), consequence contained, design and roadmap above, tasks on the card, design re-read.
- Next: Test design, task 1.
- Waits on: no card.

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Main moved on (RISC-51 merged, `ead3dc0`); merged into this branch before the tests, and the RISC-51 case-list projects kept beside this card's.

| Criterion | Test | How it is shown |
|---|---|---|
| AC1 | `tests/acceptance/RISC-53-AC1-transaction-list-specs.test.mjs` (5): `e2e/transactions.spec.ts` blob `04db350e…` (risc-lab `cba2465`, checked against GitHub's own blob sha); `transactionListSpecs` selects the nine, none of the three deferred; project `transactions-desktop` only; no other list or run takes them; main run ignores the file | file checks pass; the nine e2e specs run in the pipeline's E2E step |
| AC2 | `tests/acceptance/RISC-53-AC2-smoke-and-phone-specs.test.mjs` (3): resilience and phone specs unchanged; exactly the `/transactions` smoke and phone rows; on desktop and phone | file checks pass; the two rows run in the E2E step |
| AC3 | `src/acceptance/risc-53/AC3-transaction-rules.spec.ts` (9, Vitest server): the port against the old component's own lines over 11 query strings x 13 patches, channels, 4 clocks x 3 ranges, CSV with quotes, commas, new lines and missing values, toast at 0 to 2,656 | Unit step |
| AC4 | `tests/acceptance/RISC-53-AC4-reference-gates.test.mjs` (3): strict `tsconfig.json`, `npm run check`, the 4 kB style test over `src/`, both pipeline steps | gate; holds before and after; the pipeline's Check and Build output steps are the proof |
| AC5 | `tests/acceptance/RISC-53-AC5-tests-unchanged.test.mjs` (2): no test file changed or removed against main's tip; card tests named `AC<n> ` | Acceptance step |

Can each pass (step 3): AC3 run against the rules module written to the design (kept in the scratch folder, removed before the commit): 9 of 9 pass; AC1, AC2, AC4, AC5 and every earlier card's acceptance test: 142 of 142 pass on the test commit; `npm run check` and `npm run typecheck:e2e` pass. The eleven e2e specs pass on the reference (RISC-6 baseline).

Red: pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50744661539 on `5130590`: Acceptance, Check, Type check e2e, Build, Build output pass; Unit fails with exactly the nine AC3 tests (2,230 others pass), each "transaction-list.ts is missing (RISC-53 is not built yet)". Gap: the pipeline stops there, so its E2E step is skipped; the eleven e2e specs were run locally on `5130590` (`playwright.pages.config.ts`, projects `transactions-desktop` and `transactions-phone`, retries 0): 11 of 11 fail, each because the level-one heading "Transactions" is not there (the placeholder page). An earlier run on `3dd07d8` (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50744596772) failed at Acceptance on an AC4 check for the unbuilt module, which would have hidden the unit and e2e steps; that check was dropped in `5130590` and the run kept on record.

Sensitivity check for Build: in a copy, (a) drop `page: 1` from `updateSearch` (AC3 "writing them back" must fail), (b) change `> EXPORT_LIMIT` to `>=` (AC3 toast must fail), (c) leave the flagged card without its toggle (AC1 "flagged KPI card" must fail).

Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/21, linked from the card.

Decision (SA-3): the run that made the test suite shallow (AC5's `git fetch --depth=1` in a full checkout) was undone with `git fetch --unshallow` before the merge; the test itself is RISC-48's, unchanged in behaviour.

### Checkpoint (Test design done)

- Learned: tests red for the missing page only; earlier cards' acceptance tests all pass with the new projects.
- Decisions: two pages-run projects of this card's own; `transactions.spec.ts` ignored by the main run.
- Open: tasks 2 to 5 (Build). The rules module written to the design is in the programme folder at `.prime/tmp/RISC-53/stash/transaction-list.ts` (passes AC3); a fresh lead may reuse or rewrite it.
- Next step: Build, task 2, then the page (`+page.svelte`, the customer list's shape), sensitivity check, pipeline green, mark the pull request ready.
- Stopped because the context passed half its budget at the end of Test design.
- Waits on: no card.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Commits: `7d1424a` (task 2, `transaction-list.ts`, the stash module from Test design unchanged), `ddf443a` (tasks 3 to 5, `+page.svelte`, and `HIGH_RISK_COUNTRIES` added to `src/lib/core/reference.ts`). 431 lines added, tests excluded, at the agreed slice. No acceptance or existing test changed.

Decision (SA-3): the page reaches `HIGH_RISK_COUNTRIES` through `core/reference.ts`, because importing `core/utils/risk-scoring.ts` directly makes `svelte-check` report that file's type imports, and RISC-8 pins its bytes (the door RISC-11 made for this). The design said the stale-load guard uses an `AbortController`; the page uses a plain `stale` flag in the effect's cleanup, the same behaviour (the service takes no signal). No departure from the known differences: rows do not open, no More filters.

### Local runs on `ddf443a` (macOS, native npm; logs in the programme folder's `.prime/tmp/RISC-53/`)

- Acceptance `node --test tests/acceptance/*.test.mjs`: 142 of 142 (`acceptance-build.log`).
- `npm run check`: 0 errors (`check-build.log`). `npm run build`: passes (`build.log`).
- Unit `npm run test:unit`: 2,239 of 2,239 in 112 files, AC3's 9 included (`unit-build.log`).
- E2E `playwright.pages.config.ts`, projects `transactions-desktop` and `transactions-phone`, retries 0: 11 of 11 pass (AC1's nine, AC2's two; `e2e-build.log`), against 11 of 11 failing on `5130590` before the build.

### Sensitivity check (scratch worktree `.prime/tmp/RISC-53/mut` at `ddf443a`, removed after)

| Mutant | Test that must fail | Result |
|---|---|---|
| (a) `updateSearch` without `page: 1` | AC3 "writing them back: page reset to 1…" | failed, 8 others pass (`mutant-a.log`) |
| (b) toast `> EXPORT_LIMIT` to `>=` | AC3 "the export toast text…" | failed, 8 others pass (`mutant-b.log`) |
| (c) flagged card without its `onclick` | AC1 "the flagged KPI card toggles a flagged-only view" | failed at `toHaveURL(/flagged=true/)`, 9 others pass (`mutant-c.log`) |

### Compared, not compared, known differences

- Compared: the old app's nine explorer e2e tests, the `/transactions` smoke and phone rows (11 flows, the same spec files byte-identical); the rules against the old component's own code (11 query strings x 13 patches, channels, 4 clocks x 3 ranges, CSV, toast 0 to 2,656).
- Not compared: "advanced filters…", "clicking a row opens…", "table rows open with Enter…" (RISC-54); "details link to screening…" and the Customer 360 screening shortcut (no Screening page).
- Known differences (RISC-Q104): rows do not open and there is no More filters button until RISC-54; a bookmark with `from`, `to`, `minAmount`, `maxAmount` or `country` still filters and counts in Clear (n).

### Pipeline

See the done comment for the run on the final commit.

## Verify, Verify (Tess), 2026-12-21

Verdict: **SEND BACK** to Ready to build. Every criterion's test passed in the pipeline on the latest commit, but the side-by-side run against the old app found one visible difference the person did not accept: the counterparty country line lost the space before its middle dot ("Iran· high-risk" where the old page shows "Iran · high-risk"). No test sees it.

Worked source-blind: from the card description and the person's two answered questions (the split; Plan: criteria AC1-AC5 as summarised in the question, known differences "rows do not open and no More filters until RISC-54; the two screening tests are outside this card", consequence contained), facts.md's "Target build and test" line, build files, tests and the built apps. The criteria themselves are in the card file's Plan section, which a verifier does not read; I judged against the question's summary of them. No `Note:` line was in my brief. No lessons file for Tess exists.

### Criteria (pipeline run 50746905579 on head 738246b, green)

Run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50746905579

| Criterion | Test | Result on 738246b | Red run |
|---|---|---|---|
| AC1 nine explorer e2e specs | `e2e/transactions.spec.ts` (reference bytes), project `transactions-desktop`, 9 tests; `tests/acceptance/RISC-53-AC1-*.test.mjs` | 9 passed; acceptance passed | Pipeline: E2E not reached on red commits. My run of the same 11 specs against main's build: 11 failed (`e2e-main.log` in my scratch) |
| AC2 /transactions smoke and phone rows | `resilience.spec.ts` smoke row (`transactions-desktop`), `ref-mobile.spec.ts` phone row (`transactions-phone`); `RISC-53-AC2-*.test.mjs` | 2 passed; acceptance passed | As AC1: both failed against main's build |
| AC3 page rules equal the old code | `src/acceptance/risc-53/AC3-transaction-rules.spec.ts`, 9 tests | 9 passed | Runs 50744661539 (5130590) and 50745221830 (dba74d0): 9 failed, rules module missing |
| AC4 check and style budget | `RISC-53-AC4-reference-gates.test.mjs`; pipeline steps Check and Build output | passed | Run 50744596772 (3dd07d8): AC4 failed (page missing) |
| AC5 existing tests unchanged, pipeline green | `RISC-53-AC5-tests-unchanged.test.mjs`; whole pipeline | passed; unit 2239/2239, e2e 115+60+16+19+15 passed | n/a (kept behaviour) |

### Side-by-side: old app (risc-lab cba2465, built in node:18) against head (738246b), same browser, en-US, UTC, fixed clock 2026-12-21T07:00Z

Harness: `RISC-53-verify/sbs.mjs` (Playwright; signs in, runs the same steps on both, records URL query, h1, title, range label, table header and every row's cells, pressed chips, select values, search box, the whole main region's text, a reload of the final URL, and for exports the CSV's name, SHA-256, size, line count and the toast). 125 scenarios: plain; each of 8 channel names alone and 3 combinations; direction and flag selects and combinations; the flagged card once, twice and with the select; 3 quick ranges once and twice; 6 sort columns x1, x2, x3; 15 search strings (case, spaces, unicode, quote, percent, nonsense) and clear; page sizes 25/50/100, next, prev, page 2 after sort and chip; 5 exports; 35 hand-made URLs (customerId valid, unknown, empty, lower case; flagged, sort, dir, page, size, from, to, direction, channels, q, min amount, country, each valid and malformed); 4 other personas; phone viewport; error (every call fails), Retry, loading at 400 ms, slow load.
Normalisation: whitespace collapsed in text. Masks applied only when grouping: N1 drops "More filters" and the advanced panel's contents (accepted: no More filters until RISC-54); N2 normalises the space before " · high-risk".

- Raw: 125 of 125 differ (`summary.txt`), all from N1 and N2.
- After N1 and N2: 106 of 121 list scenarios identical, 15 differ only by the old advanced panel opening (quick ranges, from/to/min/country URLs): inside accepted N1. The 4 state scenarios: identical apart from N1.
- All 5 CSV exports: identical bytes (SHA-256), file name and toast. Rows, counts, ranges, stat cards, URL params and reloads identical everywhere.

**Finding F1 (not accepted, caused by the change, user-visible):** the country line under the counterparty reads "🇮🇷 Iran· high-risk" in the new page, "🇮🇷 Iran · high-risk" in the old (every high-risk counterparty row, desktop and phone). DOM: old `Iran<span> · high-risk</span>`, new `Iran<span>· high-risk</span>`. Screenshots `RISC-53-verify/dot-old.png`, `dot-new.png`; probe `dot.mjs`. Direction: different; source: the change; reach: user-reachable. Repro: open /transactions?q=T000384 on both and read the counterparty cell. Category default: keep today's behaviour (restore the space). The green e2e specs could not see it: no test pins this line's text.

### Sensitivity

- Undo the change (main's placeholder page): all 11 AC1/AC2 specs fail. AC3 red runs above show the unit tests fail without the rules module.
- 25 mechanical operator mutants of `src/routes/(app)/transactions/transaction-list.ts` (made without reading it; `mutate.mjs`, `mutants-ac3.json`) against the AC3 unit tests: 23 killed. 2 survivors (line 18, `asc`/`desc` swapped) are type-only: `npm run check` fails on them, so the pipeline's Check step kills them. svelte-check's error text named type names in the page; nothing else from the source was read.
- F1 is itself a surviving difference: the head passes every test with it.

### Builder

Restore the space before the middle dot in the counterparty country line (to render "Iran · high-risk" as the old page does), and add a test that pins that line's text, named for the criterion it belongs to.

## Build again, after Verify's send-back (Ripley), 2026-12-21

Reply to Verify, F1: fixed in 910a5f1.

- Cause: Svelte 5 removes whitespace at the start of an element, so `<span> · high-risk</span>` rendered `<span>· high-risk</span>`. The span's text is now the expression `{' · high-risk'}`, which Svelte keeps; the DOM is again `Iran<span> · high-risk</span>`, as the old template's.
- Test: `src/acceptance/risc-53/AC1-counterparty-country.svelte.spec.ts` (client project, Chromium), two tests under AC1: a high-risk country reads `<flag> Iran · high-risk` with the span's text exactly ` · high-risk`, `text-danger` and not `muted`; another country reads `<flag> Germany`, muted, no span. The page gets a fixed answer from a stub of the customer service.
- Sensitivity: with the old markup put back, the first test fails (`Expected "🇮🇷 Iran · high-risk"`, `Received "🇮🇷 Iran· high-risk"`); with the fix both pass.
- No existing test changed (AC5's check runs `--diff-filter=MDRT`; the new file is an addition).
- Local: `npm run check` 0 errors, 0 warnings; transactions-desktop and transactions-phone e2e projects 11 passed.
- Pipeline on 910a5f1: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50754522676, success: acceptance checks, check, build, unit 2241 passed (2239 + the 2 new), e2e 115 + 60 + 16 + 19 + 15 passed.

## Build again, after the blind reviewer's send-back (Ripley), 2026-12-21

Reply to the reviewer: the three findings were missing tests, not wrong code; the page is unchanged. All three are now pinned by `src/acceptance/risc-53/AC1-page-states.svelte.spec.ts` (client project, Chromium; 5 tests under AC1, as the old component drove these states: risc-lab `cba2465`, `transaction-explorer.component.ts` lines 60-82 and 138-157, `.html` lines 2 and 67-75). The page gets every answer from a stub of the customer service that the test settles by hand; `page-url.svelte.ts` is a reactive stand-in for `$app/state`, so setting the URL runs a new load as a navigation does.

1. Error, Try again, overtaken answers: a failed load shows "Could not load data" with the failure's message and no table; Try again makes a second request, clears the error as it starts, and shows the rows. Two loads overtaken by newer ones (one succeeds late, one fails late) change nothing.
2. Export in flight and failed export: while the 200-row request runs the button reads "Exporting…" and is disabled; on success it reads Export CSV, enabled, with one "Export ready" toast; on failure it reads Export CSV, enabled, with no toast, no download and no list error.
3. Loading: the first load shows a 10-row Skeleton and no table; a later load keeps the table with `is-loading` and no Skeleton, and drops the class when it answers.

Sensitivity (`.prime/tmp/RISC-53/mutate-states.mjs`, log `mutants-states.log`, page restored after): 12 mutants of `+page.svelte`, 12 killed, each by the test named for it: stale guard removed on success (line 66) or failure (71), error not set (72), error not cleared on load (61), retry not reloading, loading not set (60), Skeleton on every load, `is-loading` dropped, `exporting` never set, failed export left "Exporting…", button not disabled while exporting, failed export toasting.

Local on `6969807`: `npm run check` 0 errors; unit 2,246 of 2,246 (2,241 + 5); acceptance 142 of 142. No existing test changed (additions only, AC5).

## Verify, Verify, 2026-12-21

Tess, verifier 1 of 1, source-blind. Read only the card's description and the person's answered questions (through the filter), `.prime/facts.md`, the build files, the reference's code and the tests; not this file, the builder's comments, commit bodies, the pull request text, the journal, the builder's folder or `docs/cards/RISC-53-verify/`. Earlier material found in my scratch folder was set aside unread; this run used fresh clones only (`run2/`). The brief carried no `Note:` line. Evidence: `docs/cards/RISC-53-verify-2/` (scripts, `summary.txt`, `mutants-result.json`).

Verdict: every criterion holds. Move to Offered and ask to accept.

### Criteria (as the person accepted them in Plan: AC1 to AC5)

| Criterion | Test | Run (head 0809056) | Result |
|---|---|---|---|
| AC1 the nine explorer e2e tests of this slice | `e2e/transactions.spec.ts` (byte-identical to the reference), project `transactions-desktop`; unit `src/acceptance/risc-53/AC1-*` | [run 50770037212](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50770037212) | 9/9 e2e pass, AC1 unit 7/7 pass |
| AC2 /transactions smoke and phone rows | `resilience.spec.ts` smoke `/transactions` (transactions-desktop), `ref-mobile.spec.ts` `/transactions` (transactions-phone) | same run | 2/2 pass |
| AC3 page rules equal the old code | `src/acceptance/risc-53/AC3-transaction-rules.spec.ts` (9 tests) | same run | 9/9 pass |
| AC4 check and style budget | `npm run check` (svelte-check 0 errors, 0 warnings), component style budget step, `tests/acceptance/RISC-53-AC4-*` | same run | pass |
| AC5 existing tests unchanged, pipeline green | `tests/acceptance/RISC-53-AC5-*`; PR changes no existing test file (only adds tests; modifies `playwright.config.ts` and `playwright.pages.config.ts`) | same run | pass: acceptance 142/142, build output 2/2, unit 2246/2246, e2e 115+60+16+19+15 all pass |

Red runs on the branch: [50744596772](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50744596772) (3dd07d8, AC4 gate red) and [50745221830](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50745221830) (dba74d0, all 9 AC3 tests red). The pipeline run checks out the merge of head into main ead3dc0 (current main).

### Side-by-side (reference risc-lab cba2465 against head; main ead3dc0 as the before)

- The reference's own specs, unfiltered (transactions 12, smoke, phone; 14 tests), run by me against three builds: reference 14/14 pass; head 11/14 pass, the three failing are "advanced filters", "clicking a row opens the transaction details" and "details link to screening", exactly the differences the person accepted (no More filters and rows do not open until RISC-54, screening outside); main 0/14 (placeholder page).
- My own sweep of `/transactions`, reference against head, Date frozen at 2026-12-21T10:00Z in both (the seed is generated relative to now): 87 inputs (64 URL queries: every param at, around and past its edges, malformed values, case, encoding, combinations; 23 interaction sequences: chips, quick ranges, sort headers, selects, search with spaces/quotes/ampersand, KPI toggle, Clear (n), Clear filters, Show all customers, next page, page size). Compared per input: URL after load and after each step, the four stat cards, the range label, Clear (n), select values, search value, chip pressed states, Export enabled and label, banner, empty state, alerts, page size, header sort state, every row's visible text, console errors, and for 7 inputs the exported CSV (file name with the date masked, raw bytes by SHA-256, toast).
- Environments: en-US/UTC, ar-EG/Pacific/Kiritimati (non-Latin digits, UTC+14), de-DE/America/Los_Angeles; plus a failure run (mock failure rate 1, 3 inputs). Result in each: every input equal, including every CSV byte for byte, except one group.
- The one group (5 inputs, every environment): the customer banner's DOM `textContent` has a space between the customer link and "Show all customers" in head and none in the reference. Rendered gap (10 px), `innerText` and a screenshot of the banner are identical byte for byte, so I set it aside as not user-visible. Masks: the CSV file name's date only. Nothing else masked or normalised.
- Not compared: the three RISC-54 behaviours above (accepted), mobile layout beyond the phone spec.

### Sensitivity (my own mutants, applied blind by token in a fresh clone)

Undo (main's page, rules file removed): all 16 card unit tests fail; main build fails all 14 reference specs. Single-fault mutants of the rules and page: export cap, CSV quote doubling, default sort direction, default page size, day length in quick ranges, local instead of UTC dates, page reset on filter change, channel list separator, "(first 200)" threshold, net sign, high-risk mark text, Exporting label, is-loading class, chip pressed attribute, KPI hint text, banner button label, empty-state title: 19 applied, 19 killed, none survived (two token guesses did not apply and were retried by another token). Detail: `docs/cards/RISC-53-verify-2/summary.txt`.

### Gaps

None inside a criterion. Outside the criteria: rows do not open and there is no More filters panel until RISC-54 (accepted); the screening link is outside this card (accepted).
