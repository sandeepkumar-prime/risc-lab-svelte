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

## Plan (answer received), the card lead (ripley, lead-sandeep.kumar), 2026-12-21

### Criteria (the person's)

Agreed in RISC-Q109 (sandeep.kumar, 2026-12-21 10:55, all defaults taken). The answer is the record; in short:

- AC1 the reference's "advanced filters: amount range and counterparty country", "clicking a row opens the transaction details" and "table rows open with Enter and dialogs close with Escape" pass unchanged.
- AC2 "details link to screening the counterparty" passes up to the URL `/screening?name=`.
- AC3 the panel's opening rule and the modal's text equal the old code's (unit).
- AC4 the reference gates: check and style budget.
- AC5 the existing tests unchanged, the pipeline green.

Known differences: none in this slice; the Screening page's "Results for" heading is outside the agreed inputs (RISC-Q109 item 2).

Consequence: contained (a read-only page over the in-browser mock back end; RISC-Q109 item 3)

### Design

One page grows; nothing else in the app changes.

1. `transaction-list.ts` gains the old component's remaining logic, as functions a unit test can read against the old lines: `ADVANCED` (`country`, `minAmount`, `maxAmount`, `from`, `to`, old line 31), `opensAdvanced(open, filters)` = `open || ADVANCED.some(k => !!filters[k])` (old line 64: the panel opens by itself and never closes by itself), and `detailLinks(t)` returning the modal's footer links in order, each `{ label, href }`: Screen counterparty `/screening?name=<counterparty>&country=<code>`, All activity for customer `/transactions?customerId=<id>`, and Related alerts `/alerts?q=<customerName>&status=all` only when `t.flagged`. Query values go through the file's existing Angular-style `encodeQuery`, so the hrefs equal what the old `[queryParams]` produced.
2. `+page.svelte`: a `showAdvanced` state set through `opensAdvanced` in the same effect that reads the URL; a "More filters" ghost button in the toolbar with `aria-expanded` and chevron; the `filter-panel filter-panel--grid` with From/To dates, Min/Max amount and the country select, each writing through `update` on `change`, as the old template. Rows: `tabindex="0"`, click and Enter set `selected`; the customer link calls `stopPropagation`. A `Modal` (existing component; Escape closes, dialog named by its title) titled `Transaction <id>` with the hero, the details list (date `EEEE, MMM d, y, HH:mm` via `formatDate`, `HIGH_RISK_COUNTRIES` suffix) and the footer from `detailLinks`; every link and the customer link clear `selected`.
3. `playwright.pages.config.ts`: a list of this card's own, `transactionDetailSpecs` (the three AC1 titles), and a project `transactions-details-desktop` (`transactions.spec.ts`, `resilience.spec.ts`, desktop) with that list as its grep. Not added to `transactionListSpecs`, because RISC-53's AC1 test requires that list to select none of these titles; the top-level grep and the other projects stay as they are (RISC-16's and RISC-47's tests pin them). "details link to screening…" is in no list: its last line needs a Screening page.
4. AC2's test is this card's own Playwright spec, the reference test's steps verbatim up to `toHaveURL(/\/screening\?name=/)`, plus a check that the URL carries the row's counterparty and country (where it runs: fresh-read finding 1).

No mock back end, model or shared component changes. No behaviour of the list RISC-53 delivered changes, except that a URL with an advanced filter now opens the panel (the old behaviour, in AC3).

### Roadmap (the card's tasks)

1. Test design: AC1 to AC5 tests, named by criterion, committed before any page code; draft pull request.
2. Rules: `ADVANCED`, `opensAdvanced`, `detailLinks` in `transaction-list.ts` (AC3 unit tests go green).
3. More filters panel on the page (AC1 "advanced filters" goes green).
4. Row selection and the details modal (AC1's two modal tests and AC2 go green).
5. Gates and pipeline: `npm run check`, style budget, full pipeline green on the last commit (AC4, AC5); move to Ready for review.

### Decisions I took

- A list and a project of this card's own in the page config, for the reason in design step 3 (as RISC-48 and RISC-53 did).
- Link targets built in `transaction-list.ts`, not inline in the template, so AC3 can test them as plain functions.

### Fresh read of the design

No specialist is listed in this run's brief, so no fresh reader was available; I read the design again against the criteria in a later turn, checking each claim in the code. Findings and how each is resolved:

1. Design step 4 put AC2's spec in this card's pages project, but `playwright.config.ts` runs every `e2e/**/*.spec.ts` its desktop project does not ignore, so a spec under `e2e/` would also run there. Resolved: AC2's spec goes in `e2e/` and runs in the main config's desktop project only (no change to its `testIgnore`, which RISC-15's test pins); the pages project's grep does not select it. Test design confirms its title matches none of `deferredSpecs`.
2. AC1's keyboard test is "Keyboard and accessibility basics table rows open with Enter and dialogs close with Escape" (`e2e/resilience.spec.ts:140`): the list's pattern uses that full title, as the other lists do.
3. AC4 style budget: `filter-panel--grid` and `tx-hero` are already in `src/app.css` (ported with the shell), so the page adds no new style block; the budget is checked, not expected to move.
4. AC3 "modal text" covers the hero line ("Received from" / "Sent to"), the signed amount, the badge, the details labels and the high-risk suffix, besides the links: Test design writes these as component tests of the page (as RISC-53's `AC1-counterparty-country.svelte.spec.ts`), and the panel rule and links as plain unit tests.

No finding left open.

### Checkpoint (Plan done)

- Decided: criteria, known differences and consequence by RISC-Q109; design and roadmap above; four fresh-read findings resolved.
- Next step: Test design, roadmap task 1 (AC1 to AC5 tests before any page code, draft pull request).
- Waits on: no card.

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Tests committed before any build: `9f59551`, with one fix `d86e57e` (the AC2 spec lacked the old describe's sign-in `beforeEach`; found in step 3, fixed before any build commit). Draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/24, linked on the card.

| Criterion | Test |
|---|---|
| AC1 | `playwright.pages.config.ts` gains `transactionDetailSpecs` (the three old titles) and project `transactions-details-desktop`; `tests/acceptance/RISC-54-AC1-transaction-detail-specs.test.mjs` pins the list, the project and that nothing else runs them. The three old specs themselves are the proof, in the pipeline's "E2E tests" step. |
| AC2 | `e2e/risc-54-screening-link.spec.ts` (old steps verbatim up to the URL, plus name and country in the URL), run by the main config's desktop project; `tests/acceptance/RISC-54-AC2-screening-link-spec.test.mjs` pins the steps and where it runs. |
| AC3 | `src/acceptance/risc-54/AC3-panel-and-links.spec.ts` (old `ADVANCED`, opening rule and footer hrefs against the port) and `AC3-panel-and-modal.svelte.spec.ts` (panel fields, toggle, rows, modal text, links, closing). |
| AC4 | `tests/acceptance/RISC-54-AC4-reference-gates.test.mjs` (check and style budget reach the page; both are pipeline steps). |
| AC5 | `tests/acceptance/RISC-54-AC5-tests-unchanged.test.mjs` (no existing test changed; card tests named by criterion); the rest is the pipeline green on the last commit. |

### Step 3, each test can pass

No recorded outputs of the old page exist for these, so I wrote a draft of the build in the worktree, uncommitted, and ran every new test against it: AC3 12 of 12 pass (`.prime/tmp/RISC-54/build-unit.log`), AC1's three specs pass in `transactions-details-desktop` with RISC-53's ten still passing (13 of 13, `build-e2e-pages.log` lost to a temp folder; rerun in Build), AC2's spec passes in the main desktop project, acceptance 154 of 154, `npm run check` and `typecheck:e2e` clean. The draft is kept as `.prime/tmp/RISC-54/build-draft.patch` in the programme folder and still sits uncommitted in the worktree.

### Pipeline on the test commit

Run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50790342251 on `d86e57e`: acceptance, check, build and build output pass; unit tests fail 12 of 2,258, exactly the 12 new AC3 tests, each for missing behaviour (6 "not exported yet", 1 no "More filters" button, 1 rows without `tabindex="0"`, 4 no dialog); the 2,246 existing pass. E2E was skipped after the unit step; the three AC1 specs fail on main for the missing button and dialog (Assess side-by-side, `sbs-main.log`).

### Checkpoint (Test design done; stopped at the half-budget mark)

- Decided: tests as above; build draft written and proved locally, not committed.
- Next step: Build. Apply or keep the worktree's draft (`git -C <worktree> apply .prime/tmp/RISC-54/build-draft.patch` if the worktree is fresh), commit rules (task 2) then page (tasks 3 and 4), push, run the full e2e, read the pipeline, mark the pull request ready, move to Ready for review.
- Waits on: no card.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

The worktree's draft was byte-identical to `build-draft.patch`. Commits: `365e849` rules (task 2), `6fd2bfc` page (tasks 3 and 4), `84f559b` a fix found by the local e2e. No test file changed since the test commit `d86e57e` (`git diff --stat d86e57e HEAD`: only the two page files and this file).

### The fix in `84f559b`

The local full e2e on `6fd2bfc` failed AC1 "advanced filters" once: after "Clear (2)" the test picks a country at once, and `update` merged the country into the filters of the URL not yet replaced, so the cleared amounts came back ("1–6 of 6", not "of 45"). The pipeline passed it (its retries are 1, no flaky reported). `update` now builds on the search of a navigation still in flight. Sensitivity: the `transactions-details-desktop` project with `--repeat-each 15` fails 4 of 45 without the fix and passes 45 of 45 with it (`b2-e2e-repeat-nofix.log`, `b2-e2e-repeat-fix.log` in the scratch folder). The same race was on main for any two quick filter changes; nothing else behaves differently.

### Proof on the final commit `84f559b`

| Criterion | Proof |
|---|---|
| AC1 | Pipeline "E2E tests", pages config: 63 of 63, the three old titles in `transactions-details-desktop` among them; also local 63 of 63 |
| AC2 | Pipeline main config desktop 116 of 116 (115 on main plus `risc-54-screening-link.spec.ts`); also local |
| AC3 | Pipeline unit 2,258 of 2,258 (the 12 AC3 tests that failed on `d86e57e` pass) |
| AC4 | Pipeline "Check" success; acceptance AC4 test; local `npm run check` 0 errors 0 warnings |
| AC5 | Pipeline https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50795040525 success: acceptance 154, build output 2, unit 2,258, e2e 116 + 63 + 16 + 19 + 15. **2,643 of 2,643** (baseline 2,615 plus 28 new) |

Local on the same commit: acceptance 154 of 154, build output 2 of 2, unit 2,258 of 2,258 (on `6fd2bfc`; the fix's 192 page and card tests rerun on `84f559b`), e2e 229 of 229 across the five configs (`b2-e2e-final.log`).

### Checkpoint (Build done)

- Pull request #24 ready for review; card to Ready for review.
- Waits on: no card. The Screening page (last step of the old "details link to screening" and the Customer 360 test) still has no card.

## Verify (Tess, 2026-12-21)

Verdict: ACCEPT. Checked main 8907ffd against head ef3013a, source-blind, from the criteria and the answered question on the tracker. No Note line was in the brief.

| AC | Test | Run | Result |
|---|---|---|---|
| AC1 | reference e2e "advanced filters: amount range and counterparty country", "clicking a row opens the transaction details", "table rows open with Enter and dialogs close with Escape" (byte-identical to risc-lab), project transactions-details-desktop | [50796442180](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50796442180) | pass; they fail on main |
| AC2 | e2e/risc-54-screening-link.spec.ts "AC2 details link to screening the counterparty, up to the URL /screening?name=" | 50796442180 | pass; the old spec fails on head only at the "Results for" heading, as agreed |
| AC3 | src/acceptance/risc-54/AC3-panel-and-links.spec.ts (4), AC3-panel-and-modal.svelte.spec.ts (8) | 50796442180; red [50790071972](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50790071972) (12 failed) | pass |
| AC4 | npm run check (svelte-check 0 errors, 0 warnings); tests/build "AC7 no component has more than 4 kB of its own styles"; RISC-54-AC4-reference-gates | 50796442180 | pass |
| AC5 | RISC-54-AC5-tests-unchanged; the PR changes no existing test file (playwright.pages.config.ts gains a list and a project, removes nothing) | 50796442180 | pass |

Side by side (reference risc-lab built in a Node 18 container, main and head, each served from its own build):
- The reference's transactions.spec.ts and resilience.spec.ts, whole (44 tests): reference 44 pass, head 30, main 27. Head's 14 failures: 13 routes not built yet (same on main) and "details link to screening" at its last line (agreed). The three AC1 specs move from fail to pass.
- My own probe, reference against head: 24 URLs (each advanced parameter; empty, zero, negative, non-numeric, exponent, decimal, min above max, unknown country, future and bad dates, mixed with other filters), 17 panel steps (toggle, fill and Tab, Enter, emptied, Clear, opened by URL then closed by hand then another filter, back), 32 modals over 8 views, 12 behaviours (Enter, Space, focus, row customer link, each footer link and the customer link close the modal and their URLs). 2,150 values, clock fixed at 2026-12-21T12:00Z, in en-US/UTC and ar-EG/Asia/Kolkata.
- Differences: none beyond 32 whitespace-only differences in the hero's textContent (rendered innerText identical). One mask: Angular's runtime class "ng-star-inserted". 

Sensitivity, my own mutants with prime-sensitivity on fresh copies: undo the change (KILLED by AC1, AC2 and AC3); high-risk suffix shortened, "Received from" swapped, row link propagation, Enter key changed, flagged condition always true, 'from' dropped from the advanced list (each KILLED by AC3). Not run: a style-budget mutant (that test is an earlier card's, unchanged).

Not tested: the Screening page heading (/screening not built, agreed); the panel and modal on a phone (no criterion names them).
