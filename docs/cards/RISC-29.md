# RISC-29: Customers, slice 1: customer list with the customer service

Port the reference's customer list page (`/customers`) and its customer service to the new app, keeping every filter, sort, page and state the old page has. Slice 1 of the customers split (RISC-Q26 on RISC-13, answered 2026-12-14). Slice 2 is RISC-30 (customer 360 profile), slice 3 is RISC-13 (onboarding wizard). Slice of RISC-1. Branch `card/RISC-29`.

## Assess, the card lead, 2026-12-14

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (SvelteKit on Svelte 5, Node 24 from `.nvmrc`).
- Branch `card/RISC-29` made from `origin/main` `19bd306` (the person's local `main` was behind at `1f38791`; the branch was pointed at `origin/main` before any work).
- Its own commands, as `.github/workflows/ci.yml` runs them (also in `.prime/facts.md`, "Target build and test"): `npm ci`, `node --test tests/acceptance/*.test.mjs`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e`.
- Trap met: port 4317 was held by another process on this machine, so `npm run test:e2e` refused to start (as designed). The e2e run used this worktree's own build served by `npx vite preview --port 4329` and `BASE_URL=http://localhost:4329`. Script: `.prime/tmp/RISC-29/e2e.sh` in the programme folder.
- Reference (read only): `risc-lab` at `cba2465`, the person's working copy.

### Baseline (before the change), on `19bd306`

Local run, Node 24.22.3, scripts `.prime/tmp/RISC-29/baseline.sh` and `e2e.sh`, logs in `.prime/tmp/RISC-29/logs/`:

| Step | Result |
|---|---|
| acceptance (`node --test tests/acceptance/*.test.mjs`) | 45 of 45 pass |
| `npm run check` | pass |
| `npm run typecheck:e2e` | pass |
| `npm run build` | pass |
| build output (`node --test tests/build/*.test.mjs`) | 2 of 2 pass |
| unit (`npm run test:unit`, Vitest, 56 files) | 970 of 970 pass |
| e2e (Playwright, desktop and mobile, 8 reference specs deferred by title) | 33 of 33 pass |

1,050 of 1,050 pass. Pipeline: run 49244019776 on `19bd306` (main), success.

### Change map

| Reference file | Lines | Uses | Target (proposed) |
|---|---|---|---|
| `features/customers/customer-list.component.ts` | 136 | query-string filters (q, riskLevel, kycStatus, type, segment, flags, reviewDue, sort, dir, page, pageSize; defaults dropped from the URL), switchMap list load with retry, `errorMessage`, review-due rule (< now + 30 days) | `src/routes/(app)/customers/+page.svelte` (+ a small module for parse/update if the logic wants unit tests) |
| `features/customers/customer-list.component.html` | 91 | page header, icon, error state, skeleton, empty state, avatar, risk score, sort header, pagination (all on main, RISC-19); badge and `countryName` (RISC-28); `statusLabel` (RISC-27); `flag` (main, `src/lib/format.ts`); Angular `date: 'MMM d, y'` (no port yet) | same page |
| `core/services/customer.service.ts` | 42 | 7 calls: list, profile, onboard, completeReview, overrideRisk, setAccountStatus, transactions; `toParams` (main, `src/lib/core/services/http-params.ts`) | `src/lib/core/services/customer.ts`, on the `api` request layer (RISC-11) |
| `features/customers/customers.module.ts` (list route) | part of 42 | route `''`, title `Customers · RiskGuard` | replaces RISC-15's placeholder `src/routes/(app)/customers/+page.svelte` |
| Angular `DatePipe` (`'MMM d, y'`, en-US, UTC) | (framework) | used in about 40 places in 15 files, with 11 patterns, across the old app | `src/lib/format.ts` (see decisions) |

About 280 reference lines, plus a date formatter. Under the 400-line limit.

Entry points: `/customers` and its query string; the dashboard's "High-risk customers" link (`?riskLevel=high,critical`, dashboard card) and the sidebar link (RISC-15) land here. Mock back end: `GET /api/customers` and the other customer endpoints are ported and tested (`src/lib/core/mock/mock-api.customers.spec.ts`, RISC-8).

### Proof available (black box, reference specs)

- `e2e/customers.spec.ts`, describe "Customer list": 6 tests (140 customers riskiest first; risk chips; flag chips; KYC, type and segment selects; search; empty state). The file also holds "Customer 360" (RISC-30); copy it byte-identical and keep the 360 tests deferred by title in `playwright.config.ts`, the mechanism RISC-11 and RISC-15 use.
- `e2e/mobile.spec.ts`: "Mobile layout /customers has no horizontal page scroll" (deferred on RISC-15's branch, to be undeferred here).
- `e2e/resilience.spec.ts`: the `/customers` row of "Smoke: every route renders without errors" (heading and title `Customers · RiskGuard`) and "stored data from an older seed version is replaced" (goes to `/customers`). The file is not on the target yet; the rest of it stays deferred.
- Not this card: the dashboard KPI drill-down (dashboard page), "Top bar global search ... navigates" (needs the profile, RISC-30), shell navigation heading checks (every page).

### Dependencies

- RISC-15 Layout and shell (Build): `app.login()` waits for the shell, and the `customers` placeholder route this card replaces. Not merged.
- RISC-27 Charts (Review): brings `statusLabel` into `src/lib/format.ts` (moved there by RISC-Q46). The list does not use charts. Not merged.
- RISC-28 Badge and country name (Ready to build, waits for RISC-27). Not merged.
- RISC-11, RISC-12, RISC-19, RISC-24: merged.

### Change readiness

`change.py --intent ... --files` (planned change, existing touched files only): **proceed with review**. It could not compare base and head or run a canary because nothing is built yet, and no codebase assessment exists. My judgement agrees: the six reference specs are black box and would notice a broken list once they can run.

### Side-by-side

Not runnable in Assess: the new page does not exist and the e2e specs need RISC-15's shell. Planned for Test design and Verify: (1) the reference's black-box specs above against both builds with `BASE_URL`; (2) for the date formatter, the old `formatDate` (Angular `@angular/common`, en-US) against the new function over every seeded date and each pattern, recorded as a golden file, as RISC-12 and RISC-24 did.

### Is it one slice? (INVEST, `prime:slicing`)

- Independent: no. Build needs RISC-15, RISC-27 and RISC-28 merged. Plan and Test design can go ahead now.
- Negotiable, Valuable (a person can open `/customers`, filter, sort and page), Estimable: yes.
- Small: yes, about 280 reference lines plus the formatter.
- Testable: yes, the six "Customer list" specs plus the mobile and smoke rows.

One slice. The split was agreed by the person in RISC-Q26.

### Decisions a person will need in Plan (proposed defaults)

1. Customer service scope. Default: port all seven calls now (42 lines), so RISC-30 and RISC-13 reuse it, each call proved by a unit test of the request it sends. Otherwise: only `list`, the rest added by the cards that use them.
2. Date formatting. Default: one `formatDate(value, pattern)` in `src/lib/format.ts` covering the 11 patterns the old app uses (en-US, UTC), proved side by side against Angular's own `formatDate`, so later pages reuse it. Otherwise: only `'MMM d, y'` here.
3. Order. Default: Plan and Test design go ahead now; Build starts when RISC-15, RISC-27 and RISC-28 are merged, and merges `main` first.
4. Criteria (for Plan's question): the six "Customer list" specs, the mobile `/customers` row and the two resilience rows pass unchanged; the customer service's requests; the date formatter's side-by-side; existing tests unchanged and passing (SA-2); the reference gates of `.prime/facts.md` (strict type checking via `npm run check`, no lint, no coverage threshold, component style budget).
5. Consequence: contained (a read-only list page over the mock back end; no data, security or money change).

### Gaps

- The 6-test count and reference behaviour rest on RISC-6's green run at `cba2465`; the reference was not re-run here.
- No side-by-side in Assess (see above).

## Plan, the card lead, 2026-12-14

### Criteria proposed to the person (the Plan question; not agreed until answered)

- AC1 The old app's six "Customer list" end-to-end tests (`e2e/customers.spec.ts`, copied byte-identical) pass on the new app; its "Customer 360" tests stay deferred by title for RISC-30.
- AC2 The old app's phone-layout test for `/customers` (`mobile.spec.ts`) and its `/customers` smoke row and "stored data from an older seed version is replaced" test (`resilience.spec.ts`, copied byte-identical, the rest deferred) pass unchanged.
- AC3 The customer service sends the same request as the old one (method, path, query string, body) for each of its seven calls, shown by unit tests.
- AC4 Dates read as in the old app: the shared date formatter gives the same text as Angular's `formatDate` (en-US, UTC) for every seeded date in each of the 11 patterns the old app uses, shown by a side-by-side golden file.
- AC5 Reference gates: `npm run check` (strict TypeScript, `tsconfig.json`, as the old app's `tsconfig.json`) and the component style budget (`tests/build/RISC-11-AC7-component-styles.test.mjs`, as `angular.json`) pass. Lint and coverage threshold: not carried over, the old app has none.
- AC6 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Consequence proposed: contained (a read-only list page over the mock back end; no data, security, money or other teams' code).

### Design (under the proposed defaults)

- `src/lib/core/services/customer.ts`: `customers = { list, profile, onboard, completeReview, overrideRisk, setAccountStatus, transactions }`, each one `api` call with `toQuery` (the shape of RISC-24's `dashboard.ts`). `TransactionPage` type beside it.
- `src/lib/format.ts`: `formatDate(value, pattern)` for the 11 old patterns (`medium`, `y`, `HH:mm`, `MMM y`, `MMM d`, `MMM d, y`, `MMM d, HH:mm`, `MMM d, y HH:mm`, `MMM d, y, HH:mm`, `MMM d, y, h:mm a`, `EEEE, MMM d, y, HH:mm`), en-US, UTC, the old pipe's null/invalid handling. Built from `Intl.DateTimeFormat` parts, not a dependency.
- `src/routes/(app)/customers/customer-list.ts`: the old component's pure logic (`DEFAULTS`, `parse`, `toQuery` for `update` dropping defaults, `toggleList`, `activeFilterCount`, `isReviewDue`), unit-testable.
- `src/routes/(app)/customers/+page.svelte`: replaces RISC-15's placeholder; reads `page.url.searchParams`, `goto('?…', { keepFocus, noScroll })` for updates, loads with an `AbortController` so a newer query cancels the older (the old `switchMap`), retry re-runs the load; markup copied from the old template with RISC-19/27/28 components. Title `Customers · RiskGuard`.
- `playwright.config.ts`: drop the `/customers` deferral lines; add deferral lines for "Customer 360" and the resilience rows of other pages.

### Roadmap

1. Merge `main` (after RISC-15, RISC-27, RISC-28 merge). Copy `customers.spec.ts` and `resilience.spec.ts`; update deferrals (Test design, tests first).
2. Customer service and its request tests.
3. `formatDate` and its golden side-by-side against Angular's `formatDate`.
4. List logic module and the page.
5. Full pipeline; sensitivity checks on filter parsing, the review-due rule and the date formatter.

### Decisions taken myself

- Build waits for RISC-15, RISC-27 and RISC-28; Plan and Test design go ahead now (machinery, not asked).
- Fresh reader: no specialist is listed in my brief; I re-read the design against the proposed criteria after writing it. Finding: "Top bar global search ... navigates to them" stays deferred (needs RISC-30's profile); RISC-15's deferral comments name RISC-13 for `/customers` rows, which this card now owns.

### Checkpoint

Parked on the Plan question. Next: adjust the design to any changed item, commit, then Test design. (Corrected 2026-12-15: the criteria are not copied onto the card's description, which is the person's; the answer is their record.)

## Plan (resumed after the answer), the card lead, 2026-12-15

### The person's answer

Question RISC-Q49, answered by sandeep.kumar on 2026-12-15 with "accept all defaults". So:

- Criteria AC1 to AC6 are agreed as written above under "Criteria proposed to the person". They are the criteria of this card from now on.
- Scope: all seven customer-service calls and one shared date formatter for the 11 old patterns.
- Consequence: contained, agreed.

Consequence: contained (a read-only list page over the mock back end; no data, security, money or other teams' code)

### Fresh reader

No specialist is listed in this run's brief, so no other agent could be started. This run is a new card lead with no memory of the first Plan turn: it read the design cold against AC1 to AC6 and against `origin/main` `9946ffe` (RISC-15 and RISC-27 now merged) and RISC-28's branch `ba6eda3`. Findings, each resolved:

1. **The reference's phone spec is `e2e/ref-mobile.spec.ts` on `main`** (RISC-15 renamed it beside RISC-7's own `e2e/mobile.spec.ts`). AC2's "`mobile.spec.ts`" means that file. Resolved: Test design deletes only the `/customers` line from `deferredSpecs` in `playwright.config.ts`; the `/customers/C10001` and `/customers/onboard` lines stay, their comments renamed to RISC-30 and RISC-13.
2. **RISC-28 adds `dateTime()` to `src/lib/format.ts`** ('MMM d, y, HH:mm', the browser's time zone). The design said the new `formatDate` is "en-US, UTC"; that would differ from the old pipe for anyone not in UTC if the old app sets no time zone. Resolved: `formatDate` follows the old app's date-pipe settings exactly (Test design reads them from the reference's app config: `LOCALE_ID`, `DATE_PIPE_DEFAULT_OPTIONS`; with none, the browser's time zone). The AC4 golden side-by-side runs in two time zones (UTC and `Asia/Kolkata`, a half-hour offset) so a zone mistake shows. `dateTime` stays as RISC-28 wrote it; the AC4 test also checks `dateTime(v) === formatDate(v, 'MMM d, y, HH:mm')` for every seeded date, so the two cannot drift.
3. **RISC-15's "feature addresses without a page yet show a placeholder" e2e test visits `/customers`.** It checks the account menu, a non-empty `main#main` and no "Page not found", which the real list page also meets. Resolved: no change; it is an existing test and must stay green (AC6), and Build checks it explicitly.
4. **RISC-28 brings `withLoadState`** (promise, no cancellation). The old list used `switchMap` (a newer query cancels the older). Resolved: keep the design's `AbortController` load; do not use `withLoadState` here, so a slow old response can never overwrite a newer one.
5. **Order.** RISC-28 (badge, `countryName`) is in Build, not merged; both it and this card append to `src/lib/format.ts`. Resolved: Test design goes ahead now on `main`; Build merges `main` after RISC-28 merges (an append conflict at most).
6. **The global search test** ("Top bar global search ... navigates to them") stays deferred: it opens `/customers/C10001` (RISC-30). Its comment is renamed from RISC-13 to RISC-30.

No finding changes a criterion or what the delivered program does, so nothing goes back to the person.

### Plan exit criteria

- Numbered criteria written by a person: AC1 to AC6, agreed in RISC-Q49 (above).
- Design and roadmap committed on `card/RISC-29`: the "Design" and "Roadmap" sections above, with this section's corrections.
- Fresh reader: no fresh agent available (no specialists in the brief); a fresh card lead re-read it; six findings, all resolved above.

## Test design, the card lead, 2026-12-15

Branch merged with `main` `9946ffe` (RISC-15 and RISC-27) first. Tests committed on their own in `bca0cc4`, before any build. Draft pull request #13 (https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/13), linked on the card.

### One test per criterion

| Criterion | Test | Kind |
|---|---|---|
| AC1 | `e2e/customers.spec.ts` (old spec, byte-identical, blob `3c3c847`), its six "Customer list" tests; `tests/acceptance/RISC-29-AC1-customer-list-specs.test.mjs` checks the copy, that exactly the six are selected and "Customer 360" is not | e2e + file check |
| AC2 | `e2e/ref-mobile.spec.ts` "/customers has no horizontal page scroll"; `e2e/resilience.spec.ts` (byte-identical, blob `8936da6`) "Smoke ... /customers" and "stored data from an older seed version is replaced"; `tests/acceptance/RISC-29-AC2-phone-and-smoke-specs.test.mjs` checks the copies and that only these three rows are selected | e2e + file check |
| AC3 | `src/acceptance/risc-29/AC3-customer-requests.svelte.spec.ts`: 8 tests, one per call (two for `list`), method, path, query in order, body as JSON text; reads also compared with the mock's answer | Vitest, Chromium |
| AC4 | `src/acceptance/risc-29/AC4-format-date.spec.ts`: 28 tests; golden `docs/cards/RISC-29-sbs/golden-dates.json` made by `characterise-dates.mjs` from the reference's own seed at a fixed clock (5,265 distinct dates, 237 of them calendar dates) through Angular 15.2.10 `formatDate`, en-US, 11 patterns, zones UTC and Asia/Kolkata; also null/undefined/'' show nothing, a non-date throws, numbers and Date objects read as their text, and RISC-28's `dateTime` equals `formatDate(v, 'MMM d, y, HH:mm')` | Vitest, Node |
| AC5 | Observed, not a new test: the pipeline's "Check" step (`npm run check`, strict TypeScript) and "Build output" step (`tests/build/RISC-11-AC7-component-styles.test.mjs`, the style budget) on the last commit | pipeline |
| AC6 | `tests/acceptance/RISC-29-AC6-tests-unchanged.test.mjs`: no test file of main's tip changed or removed (e2e, tests, src/acceptance, src/testing, src/test-helpers, every `*.spec.ts`/`*.test.ts`), and every card test name starts with its criterion; the rest is the whole pipeline green | file check + pipeline |

### Decision: a second Playwright run for the reference page specs

RISC-15's acceptance test `RISC-15-AC1-reference-shell-specs` pins `deferredSpecs` in `playwright.config.ts` (the `/customers` phone row must stay listed, and no other line may be added). Removing that line, or deferring "Customer 360" there, would change an existing test (SA-2). So `playwright.config.ts` keeps its list and only adds `customers.spec.ts` and `resilience.spec.ts` to the desktop `testIgnore`; a new `playwright.pages.config.ts` runs only the titles in its `pageSpecs` allow-list (nine here), and `npm run test:e2e` is now `playwright test && playwright test -c playwright.pages.config.ts`. Later page cards add their titles there. SA-3 (the agent picks the tool); a risk note on the card says every page card meets this.

AC6's check reads main's tip with `git ls-remote` and waits for RISC-27's AC6 check to fetch it, rather than fetching too: two parallel shallow fetches race for `.git/shallow.lock` and one fails (seen locally on the first try).

### Step 3: each test can pass

- AC4: run once against a stand-in `formatDate` that calls Angular's own `formatDate` (and RISC-28's `dateTime` body): 28 of 28 pass. Stand-in removed, never committed. Log `.prime/tmp/RISC-29/logs/td-vitest-ac4-standin.log` (programme folder).
- AC3: run once against a stand-in service written straight from the old one: first 7 of 8; the eighth was a fault in the test (its query matched no customer). Fixed (query changed to high and critical risk, with an empty `flags` array, which the old helper sent as `flags=`), then 8 of 8. Stand-in removed.
- AC1, AC2, AC6: they pass now (62 of 62 acceptance checks locally); the e2e listing shows the pages run selects exactly the nine titles and the main run none of them.

### Red run on `bca0cc4`

Pipeline run 49533080846 (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49533080846): acceptance checks, check, e2e type check, build and build output pass; unit tests 34 failed, 1,133 passed: the 8 AC3 tests fail with "customer.ts is missing" and 26 AC4 tests with "formatDate is not exported yet"; AC4's two record and seed checks pass (the new seed holds the same 5,265 dates as the old). E2E was skipped by the failed step, so the e2e red run is local: `npm run build`, `vite preview` on port 4329, pages config with `BASE_URL`: 9 of 9 fail, each waiting for the Customers heading or the range label the placeholder page lacks (log `.prime/tmp/RISC-29/logs/td-e2e-pages.log`). The main run is unchanged by this commit apart from the two ignored files.

### Sensitivity checks Build must run (kept checks)

1. Delete one Customer list line from `pageSpecs`: AC1 "selects the six" must fail.
2. Change one byte of `e2e/customers.spec.ts`: AC1 "byte for byte" must fail.
3. Change one byte of an existing spec (for example `e2e/styles.spec.ts`) in a commit: AC6 "no existing test is changed" must fail.
4. In `formatDate`, read calendar dates (`YYYY-MM-DD`) as UTC instead of local: AC4 in Asia/Kolkata must fail.
5. In the customer service, send `flags` arrays through `String()` and skip the empty-value rule: AC3 `list(query)` must fail.

### Checkpoint

- Stage: Test design done; card moved to Ready to build and released, because the run's context passed half its budget.
- Build waits for RISC-28 (badge, `countryName`, `dateTime`) to merge; then merge `main` (an append conflict in `src/lib/format.ts` at most), and AC4's `dateTime` test can pass.
- Next: roadmap steps 2 to 5 of Plan (service, `formatDate` from `Intl.DateTimeFormat` parts in the browser's zone, list logic module, page), then the full pipeline and the sensitivity checks above.
- Local e2e: port 4317 may be busy on this machine; serve the build with `vite preview <worktree> --port 4329` and set `BASE_URL`.

## Build, the card lead, 2026-12-16

Started from the Test design checkpoint on `b047773`. `main` is still `9946ffe`: RISC-28 (pull request 12) is in Verify, not merged, so the page (it needs RISC-28's badge and `countryName`) is not built yet.

### This machine

- Node here is 22 on Linux and `npm` is the Windows one, so every run used Playwright's image (`mcr.microsoft.com/playwright:v1.65.2-noble`, as `docs/cards/RISC-14-in-playwright-image.sh`), with `npm ci` inside it. Logs in the programme folder, `.prime/tmp/RISC-29/`.
- `origin` (ssh) is not reachable from here; fetch and push go over https with the person's `gh` sign-in.
- No git identity is set on this machine; commits carry `Ripley (Prime card lead) <ripley@prime.invalid>` given on the command line, no config changed (SA-3).

### Built (commit `2de4ea5`)

| Roadmap step | File | Proof (local, in the image) |
|---|---|---|
| 2 Customer service | `src/lib/core/services/customer.ts`: the seven old calls on `api`, `toQuery` for the two list reads; `list` takes an optional `signal` for the page's cancel | AC3: 8 of 8 pass (`ac34.log`) |
| 3 `formatDate` | `src/lib/format.ts`, appended after `statusLabel` (no name shared with RISC-28's `MONTHS`/`pad2`, so the merge is an append at most): Angular 15.2.10's `toDate` and ISO parse (calendar dates read as local midnight, no zone read as local, a zone read as given, numeric text as a number), tokens of the 11 patterns, `medium` as `MMM d, y, h:mm:ss a`; '' for null, undefined, '' and NaN; throws for a text that is not a date | AC4: 27 of 28 pass; the 28th needs RISC-28's `dateTime` |
| 4 List logic | `src/routes/(app)/customers/customer-list.ts`: `DEFAULTS`, `parse`, `updateSearch` (Angular's query encoding, commas kept, defaults left out, back to page 1), `activeFilterCount`, `hasInList`, `toggleList`, `isReviewDue` | `npm run check`: 0 errors, 0 warnings |
| 4 Page | not built: waits for RISC-28 | - |

### Sensitivity checks run so far

- 4: calendar dates read as UTC in `formatDate`: AC4 fails in Asia/Kolkata for the 7 patterns with a time (log `sens-4-5.log`). Caught.
- 5: `list` sends `String()` of every value with no empty-value rule: AC3 `list(query)` fails. Caught.
- 1 to 3 (AC1, AC6 file checks) wait for the final commit.

### Found: RISC-28's AC8 fails on this branch once RISC-28 merges

RISC-28's `tests/acceptance/RISC-28-AC8-tests-unchanged.test.mjs` (at `f186519`) pins `playwright.config.ts` at `main` `9946ffe` and fails on any test file it does not list. Run against this branch (probe copied in, run, removed; log `probe-risc28-ac8.log`): "existing tests are unchanged" fails on `playwright.config.ts` (this card adds two `testIgnore` entries), and "every existing test file is pinned" fails on this card's nine test files. Every later card that adds a test fails it the same way. Under SA-2 this card may not edit that test, so the pipeline cannot be green here until a person settles it. Raised as a risk on the card and asked as the Build question.

### Checkpoint

- Done: service, `formatDate`, list logic; AC3 and AC4 (but the `dateTime` test) pass; two sensitivity checks caught.
- Waiting: (1) the person's answer on RISC-28's AC8; (2) RISC-28's merge.
- Next: merge `main`; build `+page.svelte` from the old template (`features/customers/customer-list.component.html`, 91 lines) with `customer-list.ts`, an `AbortController` load (not `withLoadState`), title `Customers · RiskGuard`; run the e2e pages config (port 4329 if 4317 is busy) and the whole pipeline; sensitivity checks 1 to 3; mark pull request 13 ready; move to Ready for review.

## Build (resumed after RISC-28's merge), the card lead, 2026-12-16

### The person's answer and the merge

RISC-Q60 answered by hardayal: (a), RISC-28 narrowed its pinning test before merge. RISC-28 merged as pull request 12 (`main` `99ffe0c`). This branch merged `main` (`src/lib/format.ts` merged on its own, no conflict). RISC-28's AC8 now passes here unchanged (65 of 65 acceptance checks in the pipeline), so the conflict is closed with no edit to any existing test.

### Built (commit `ab78d8b`)

- `src/routes/(app)/customers/+page.svelte` replaces RISC-15's placeholder: the old template line for line on `PageHeader`, `Icon`, `ErrorState`, `Skeleton`, `EmptyState`, `Avatar`, `RiskScore`, `Badge`, `SortHeader`, `Pagination`, and `statusLabel`, `flag`, `countryName`, `formatDate(…, 'MMM d, y')`. Filters come from `page.url.searchParams` through `customer-list.ts`; `update` and `clearFilters` call `goto` with `reset: false` (the old `router.navigate` left scroll and focus alone). One `$effect` loads on each query-string change or retry with an `AbortController`, so a newer load cancels the older (the old `switchMap`); the error and loading states follow the old component (result kept and dimmed while loading; error hides the table). The old `(search)` binding is a `search` event listener, because Svelte's element types have no `onsearch`.
- `customer-list.ts`: `parse` takes `Pick<URLSearchParams, 'get'>` so SvelteKit's read-only search params type-check. No behaviour change.
- Found and fixed before commit: the load effect first tracked the request layer's app-wide loading count (it reads and writes it as a request starts), so each answer started another load (`effect_update_depth_exceeded`, caught by the existing e2e "no errors during normal use" check). The call now runs in `untrack`.

### Exit criteria

| Criterion | Proof on the last code commit `ab78d8b` |
|---|---|
| AC1 six "Customer list" specs | Pipeline run 49762069196: pages run 9 of 9 pass (six list, the phone row, two resilience rows); AC1 file checks pass |
| AC2 phone and smoke rows | Same run, same 9; AC2 file checks pass |
| AC3 customer requests | Unit step: 8 of 8 AC3 tests pass |
| AC4 dates | Unit step: 28 of 28 AC4 tests pass, the golden side-by-side (5,265 seeded dates, 11 patterns, UTC and Asia/Kolkata, against Angular 15.2.10 `formatDate`) and `dateTime` equal to `formatDate(v, 'MMM d, y, HH:mm')` |
| AC5 strict type check and style budget | Check step and Build output step pass |
| AC6 existing tests unchanged, new tests pass | AC6 checks pass against `main`'s tip; whole pipeline green: acceptance 65/65, build output 2/2, unit 1,237/1,237, e2e 80/80 main run and 9/9 pages run, no retries |

Pipeline: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49762069196 (success). The acceptance tests are unchanged since `bca0cc4` (`git diff bca0cc4 ab78d8b` over `e2e`, `tests`, `src/acceptance/risc-29`, `playwright.pages.config.ts` shows only RISC-28's own file from `main`).

Local runs in Playwright's image (logs `.prime/tmp/RISC-29/logs/` in the programme folder) agreed, except AC6, whose `git ls-remote origin` cannot reach the ssh remote from here; a scratch clone with an https remote ran all 65 acceptance checks green (`sens-0-baseline.log`). One local unit run timed out twice on AC4's first cold module load in the container on the Windows disk; the rerun and the pipeline passed. Not seen in the pipeline.

### Sensitivity checks (all five planned, all caught)

| # | Change, in a scratch clone (`.prime/tmp/RISC-29/sens`) | Test that failed | Log |
|---|---|---|---|
| 1 | One "Customer list" line removed from `pageSpecs` | AC1 "selects the six Customer list tests" | `sens-1.log` |
| 2 | One byte added to `e2e/customers.spec.ts` | AC1 "byte for byte" | `sens-2.log` |
| 3 | One byte added to `e2e/styles.spec.ts`, committed | AC6 "no existing test is changed or removed" (names the file) | `sens-3.log` |
| 4 | Calendar dates read as UTC in `formatDate` | AC4 in Asia/Kolkata, 7 patterns | `sens-4-5.log` |
| 5 | `list` sends `String()` of every value | AC3 `list(query)` | `sens-4-5.log` |

### Decisions taken myself

- `untrack` around the request, not a change to the shared loading service (it belongs to RISC-11 and its tests pin it).
- No unit test of the page itself: the old six list specs, the phone row and the two resilience rows are the agreed proof (AC1, AC2).

### Gaps

- No mutation testing in this project, so no score.
- The page's own behaviour beyond the old specs (for example a slow older answer arriving after a newer one) has no test; the old app had none either.

## Build (after the blind reviewer's send-back), Ripley, 2026-12-16

The reviewer sent the card back from `8cf49a5` with three findings. Each one and what was done:

| # | Finding | Done |
|---|---|---|
| 1 | `isReviewDue` and the red next-review date: changing the window from 30 to 90 days left every test green | Fixed. `src/routes/(app)/customers/customer-list.spec.ts` (Node, 4 tests) pins the 30-day edge (due at 30 days less 1 ms, not due at 30 days, 60 and 400 days not due, past due). `page.svelte.spec.ts` checks the red class on the rendered rows (-3 and 10 days red, 60 and 400 days not). |
| 2 | Error state, Retry and the cancel of an older load untested | Fixed. `src/routes/(app)/customers/page.svelte.spec.ts` (Chromium, 4 tests) renders the page with the customer service stubbed so the test settles each answer, and `$app/state` replaced by `page-state.svelte.ts` (a reactive url, so a query change reloads as a navigation does). Tests: error message shown and table hidden, Retry loads again with the same query and its answer shows; a query change aborts the older load's signal; the older load's abort shows no error; an older answer arriving after the newer one never shows. That last test found a gap: the success handler did not check the abort. `+page.svelte` now returns early when its load was cancelled (two lines). |
| 3 | AC4 reads its recorded data from `docs/cards/RISC-29-sbs`; AC4 fails if `docs/` moves | Not changed; answered. Moving the data means editing `src/acceptance/risc-29/AC4-format-date.spec.ts`, and Build's exit criterion is that the acceptance tests stay unchanged since `bca0cc4`. If the data should move, that is a change to the agreed tests for a person to ask for; it is noted here as a known coupling. |

The new tests are not acceptance tests (no criterion changed), so they sit beside the page and are outside AC6's list of card tests.

### Sensitivity (each mutation in the worktree, restored after; log `.prime/tmp/RISC-29/logs/b2-sens.log`, script `sens-review.sh`)

| # | Mutation | Caught by |
|---|---|---|
| S1 | Review window 30 to 90 days | 3 tests: two in `customer-list.spec.ts`, the red-date page test |
| S2 | Red class never set | Red-date page test |
| S3 | Success handler ignores the abort | "an answer already on its way never shows" |
| S4 | Error handler ignores the abort | "its abort shows no error" |
| S5 | Effect cleanup does not abort | both cancel tests |
| S6 | Retry does nothing | error-state and Retry test |

### Exit criteria on `a957041`

- Pipeline https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49795903554: success. Acceptance 65/65, build output 2/2, unit 1,245/1,245 in 80 files (the 8 new among them), e2e 80/80 main run and 9/9 pages run.
- Acceptance tests unchanged: `git diff bca0cc4 a957041` over `e2e`, `tests`, `src/acceptance/risc-29`, `playwright.pages.config.ts` shows only RISC-28's own file from `main`.
- Pull request 13 is ready for review (not a draft), head `a957041`.
- Local (macOS, Node 24, native `npm ci`): `npm run check` 0 errors 0 warnings; the 8 new tests pass (`b2-new-tests.log`).

## Verify, two verifiers, Verify recorder, 2026-12-16

Combined verdict: SEND_BACK (Tess sends back, Scully accepts). Head dd82a99, pipeline run 49796871955 green.

### Tess (opus): SEND_BACK
Pipeline green on head dd82a99; the customer-list page matches the old app in 81 of 83 scenarios across 4 environments. AC4 fails: the shared formatDate shows years 1-99 as 19xx, prints era years 0 and below wrongly, and throws on non-finite numbers. No accepted difference covers these and no test catches them.

Findings (AC4), same in every environment, 11 patterns x 5,315 inputs, 8 environments:
1. Date-only text with year 0001 to 0099: old `"0099-06-15"` with `'MMM d, y'` gives `Jun 15, 99`, new `Jun 15, 1999` (weekday also differs). Reachable once a later page formats a typed date (onboarding wizard).
2. Years 0 and below: old prints era year (`Dec 31, 1`, `Jun 14, 2`), new prints `0` and `-1`. API only.
3. Non-finite or out-of-range numbers (`Infinity`, `8640000000000001`): old renders `undefined NaN, NaN`, new throws. API only.
No AC4 test notices these (inputs are the seeded dates only). Fix: match the old pipe and add these inputs to the AC4 test, or ask the person to place them outside the agreed inputs.
Full detail: /Users/sandeep.kumar/prime/risc-lab-migration-programme/.prime/tmp/RISC-29/verifier-1/verdict.md

### Scully (sonnet): ACCEPT
All six criteria hold. The pipeline is green on head dd82a99. In a fresh clone, the 9 page e2e tests pass, and the unit tests (1245) and the type check pass. Dates match Angular's formatDate in 3 time zones, with 242 cases and 0 differences. The service calls match the old ones. Both mutants were caught. No gaps outside the criteria.
Full detail: /Users/sandeep.kumar/prime/risc-lab-migration-programme/.prime/tmp/RISC-29/verifier-2/verdict.md

### For the accept question
- Tess: a deep link with `%40` in the search shows `%40` in the address bar where the old app showed `@`; list identical.
- Tess: Customer 360 (row link target) is a placeholder until RISC-30; the slice defers it.
- Scully: nothing.

## Build (after Verify's send-back), Ripley, 2026-12-16

Verify sent the card back on AC4 (Tess): three inputs beyond the seeded dates where the shared `formatDate` did not read as Angular 15.2.10's. Each is fixed in `src/lib/format.ts` (commit `ec4c07e`) by following Angular's own code (read in `@angular/common` 15.2.10, `fesm2020/common.mjs`):

| # | Finding | Fix (Angular's rule) |
|---|---|---|
| 1 | Calendar date with year 0001-0099 read as 19xx (`new Date(y, m, d)`) | `createDate`: `new Date(0)`, `setFullYear(y, m, d)`, `setHours(0, 0, 0)` |
| 2 | Years 0 and below printed `0`, `-1` | `padNumber` with `negWrap` for `y`: year <= 0 prints `1 - year` |
| 3 | Non-finite or out-of-range numbers threw | `toDate` throws only at its last step (a text no rule reads, or an invalid Date object); a number, number text or ISO text out of range gives an invalid Date, printed `undefined` for names and `NaN` for numbers. `h` now follows `dateGetter` so it prints `NaN` too, not `12` |

Tests: `src/lib/format.date-pipe-edges.spec.ts` (Node, 13 tests, names start "AC4"), expected texts recorded from Angular's `formatDate` behind the old pipe's empty rule; run in UTC, Asia/Kolkata and New York, plus Verify's New York case. The AC4 acceptance test is unchanged (Build's exit criterion); these sit beside it, as RISC-19's `format.edges.spec.ts` does.

### Proof

- Side by side (scratch `.prime/tmp/RISC-29/b3/sbs.mjs`, `zones.sh`): Angular 15.2.10 `formatDate` against the new one, 11 patterns x 5,319 inputs (the 5,265 golden inputs and 54 edges: years 0-100 and below 0, Date range ends, non-finite numbers, DST, offsets, malformed, null/''/NaN, Date objects), 58,509 comparisons per zone in 8 zones (UTC, Kolkata, New York, Kiritimati, Lord Howe, St John's, Honolulu, London): 0 differ. The same sweep on the pre-fix formatter: 186 to 226 differ per zone.
- Sensitivity: the pre-fix `format.ts` put back in the worktree: 10 of the 13 new tests fail (every case but "not a date is still refused", which both versions meet); AC4's 28 pass either way. Log `logs/b3-sens-prefix.log`.
- Pipeline https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49811233127 on `ec4c07e`: success. Acceptance 65/65, build output 2/2, unit 1,258/1,258 in 81 files, e2e 80/80 main run and 9/9 pages run.
- Acceptance tests unchanged: `git diff bca0cc4 ec4c07e` over `e2e`, `tests`, `src/acceptance/risc-29`, `playwright.pages.config.ts` shows only RISC-28's own file from `main`.
- Local: `npm run check` 0 errors 0 warnings; acceptance 65/65 (AC6 reached the remote this time).

## Verify, two verifiers (second round), Verify recorder, 2026-12-16

Head 7062cd0, pipeline run 49812487810 passed. Combined verdict: ACCEPT. Full verdicts: `.prime/tmp/RISC-29/verifier-1/verdict.md` and `.prime/tmp/RISC-29/verifier-2/verdict.md`.

- Tess (opus): ACCEPT. All six criteria hold on head 7062cd0. Pipeline run 49812487810 passed. Old and new dates gave 0 differences across 5,315 seeded and edge inputs in 8 environments, plus 1,158 more inputs in 4 time zones. The round-one AC4 findings are fixed. The page matched in 81 of 83 scenarios; the two differences fall outside every criterion. Both undo mutants (date fix and page) were killed. There was no Note line to ignore.
- Scully (sonnet): ACCEPT. All six criteria hold on PR head 7062cd0. CI is green (run 49812487810). My fresh-clone customer e2e passed 9 of 9. Dates match Angular's formatDate in 242 cases across 3 time zones, with 0 differences. A mutant reverting format.ts fails 10 tests. No gaps outside the criteria.

Red runs: 49533080846 (AC3 and AC4 red), 49738597635 (one AC4 test red). Not run by Scully: old Angular app side by side in a browser (Tess did, 83 scenarios).

## For the accept question

Tess:
- A deep link with `%40` in the search shows `%40` in the address bar where the old app showed `@`; list identical.
- Customer 360 (row link target) is a placeholder until its own card; the slice's description defers it.
- Only the /customers rows of the old resilience spec run; its other routes' rows wait for their pages' cards.

Scully: nothing.
