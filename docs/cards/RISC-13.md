# RISC-13: Customers feature, slice 3: onboarding wizard

Port the reference's onboarding wizard to the new app, keeping every user flow and its pending-changes guard. Slice 3 of the customers split (RISC-Q26, decided 2026-12-11). Slices 1 and 2 are RISC-29 (customer list with the customer service) and RISC-30 (customer 360 profile). Slice of RISC-1. Branch `card/RISC-13`.

## Rescoped 2026-12-11

The card was first assessed for all three customer pages (about 1,110 reference lines). After RISC-Q26 the card is the onboarding wizard only. The customer list and the customer 360 profile moved to RISC-29 and RISC-30. The Assess below is for the wizard alone.

## Assess, the card lead, 2026-12-10, narrowed 2026-12-11

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (SvelteKit 3 on Svelte 5, Node 24, `.nvmrc`). Branch `card/RISC-13` made from `origin/main` `9ac1056`. Main has moved on since; rebase or merge main before Build.
- Its own commands are in `.prime/facts.md` ("Target build and test"): `npm ci`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `node --test tests/acceptance/*.test.mjs`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e` (port 4317 or `BASE_URL`).
- Reference (read only): `risc-lab` at `cba2465`, cloned to `.prime/tmp/RISC-13/ref`.

### Baseline (before the change)

- Reference behaviour record for the wizard (black box, from RISC-6's green run at `cba2465`, 252/252): `e2e/onboarding.spec.ts`, 15 tests. Also the `/customers` rows of `mobile.spec.ts` and `resilience.spec.ts` that cover the onboarding route, if any.
- The mock back end's customer endpoints are ported and tested (`src/lib/core/mock/mock-api.customers.spec.ts`, RISC-8).

### Change map

| Reference file | Lines | Uses | Target (proposed) |
|---|---|---|---|
| features/customers/onboarding-wizard.component.{ts,html} | 245 + 218 | reactive forms, reference data (countries API), segment, risk scoring, pending-changes guard | `src/routes/(app)/customers/onboard/+page.svelte` |
| features/customers/customers.module.ts (onboarding route only) | part of 42 | route, pending-changes guard | `src/routes/(app)/customers/onboard/` |

About 465 reference lines, mostly markup. This is above the 400-line limit. It is kept whole because part of the wizard cannot be tried alone. Plan should confirm this is still the right call.

### Dependencies

- RISC-11 Auth: the `api` request layer, session and roles, `errorMessage`, the pending-changes guard, and the login page that the e2e helper `app.login()` uses. Done (merged 40e15b8).
- RISC-15 Layout and shell: `app.login()` waits for the shell's "Account menu", so no onboarding e2e spec can run before it. In Build now.
- RISC-12 toast, confirm, reference data. Done.
- RISC-19 basic components and formatting. Done.
- RISC-29 customer list with the customer service: the wizard likely creates customers through the customer service. Confirm in Plan.
- RISC-28 badge, status label and country name: not used by the wizard as far as the reference shows; confirm in Plan.
- RISC-27 charts: not used by the wizard. Not a dependency.

### Change readiness

`change.py --intent` could not measure a planned port of new files. My judgement: proceed with review. The 15 onboarding specs are black box and will notice a broken flow once they can run, which is only after RISC-15 and RISC-29 land.

### Side-by-side

Not runnable in Assess. For Verify, run `onboarding.spec.ts` against both builds with `BASE_URL`, desktop and mobile.

### Is it one slice? (INVEST)

- Independent: no. It needs RISC-15 and RISC-29 merged first.
- Negotiable: yes.
- Valuable: yes, a person can try the wizard alone.
- Estimable: yes, one page and its guard.
- Small: no, about 465 reference lines against the 400-line limit. Kept whole on purpose (see Change map).
- Testable: yes, by the 15 onboarding specs.

### Decisions

- The split (RISC-Q26) is decided: this card is slice 3, the wizard.
- The size over the 400-line limit is accepted for this card unless Plan finds a clean cut.

### Gaps

- The 15-spec count rests on RISC-6's run at `cba2465`; not re-run here.
- Criteria are for a person to write at Plan, for the wizard only.

## Plan, the card lead, 2026-12-16

Branch `card/RISC-13` now has `origin/main` `9946ffe` merged in (RISC-15, RISC-24, RISC-27 merged since Assess). Reference read again at risc-lab `cba2465`, cloned to `.prime/tmp/RISC-13/ref` (programme folder).

### What the wizard needs (from the reference, checked line by line)

| Need | Where it comes from | State |
|---|---|---|
| Route `/customers/onboard`, title "Onboard customer · RiskGuard", leave guard | `confirmLeave` (`src/lib/core/guards/confirm-leave.ts`, RISC-11); placeholder page exists (RISC-15) | on main |
| `customers.list` (unique-email check, 400 ms) and `customers.onboard` | `src/lib/core/services/customer.ts`, RISC-29 | RISC-29 in Ready to build |
| "Onboard customer" link on `/customers`, which every one of the 15 specs clicks first; the list's range label "of 141" | customer list page, RISC-29 | RISC-29 |
| Review date of birth `MMM d, y` | shared `formatDate`, RISC-29 AC4 | RISC-29 |
| `statusLabel`, `countryName`, badge | RISC-28 | RISC-28 in Verify |
| `flag`, `money`, `PageHeader`, `RiskScore`, `Icon` | `src/lib/format.ts`, `src/lib/components/` | on main |
| Countries list, `INDUSTRIES`, `OCCUPATIONS`, `calculateRisk` | `referenceData` (RISC-12), `src/lib/core/mock/reference-data.ts`, `src/lib/core/utils/risk-scoring.ts` (RISC-8) | on main |
| Onboarding decisions (approved, EDD, blocked) and the new id C10141 | mock back end's onboard endpoint (RISC-8) | on main |
| "View customer profile" then the profile heading | customer 360 page, RISC-30 | RISC-30 in Ready, not started |

Findings against Assess: RISC-28 and the date formatter are dependencies after all (Assess thought not). One of the 15 specs, "a clean applicant is approved and becomes customer C10141", also needs RISC-30's profile page. RISC-27 (charts) is not used.

### Design

One page, `src/routes/(app)/customers/onboard/+page.svelte`, replacing the placeholder, plus a small module `src/lib/customers/onboarding.ts` that holds what can be tested without a browser: `adultValidator` (same arithmetic: 365.25-day years, `minAge`, `future`, `date`), the email-taken check (trim, lower-case, `list({ q, pageSize: 5 })`, errors read as "not taken"), `REQUIRED_DOCS`, `DOC_LABEL`, the per-type rules of `applyType` (segment and account type reset, date of birth cleared for a business), and the request built by `submit` (date of birth and occupation only for an individual; documents = ticked keys).

The Angular reactive form becomes Svelte 5 state: one `$state` object per step group, a `touched` set per field (an error shows when touched or dirty, as `err()` does), and a `$derived` risk from `calculateRisk` with `sanctionsHit: false`. Validation per step on Continue marks the step's fields touched and stays on the step; the email check's pending state shows "Checking for existing customers…" and Continue waits for it, as `next()` retries while pending. `goTo` keeps the reference rule (back always, forward only over valid steps). `dirty` turns true on the first user edit and false after a successful submit or "Onboard another"; the guard is `confirmLeave(() => dirty && !result)`. Markup and class names copied from the reference template so the global stylesheet (RISC-14) applies and the black-box specs find the same labels and roles.

### Roadmap (Build, after the dependencies merge)

1. Merge `main` (with RISC-28 and RISC-29); delete the onboarding lines from `deferredSpecs` (the `/customers/onboard` phone row and the resilience row RISC-29 leaves deferred).
2. `onboarding.ts` with its unit tests.
3. Steps 1 to 4 and the live risk panel, with the leave guard.
4. Submit and the result screen (three decisions, watchlist hits, "Onboard another", "View customer profile").
5. Run the whole pipeline; side-by-side of `e2e/onboarding.spec.ts` against both builds with `BASE_URL`.

### Size

About 465 reference lines, over the 400-line limit. Kept whole: the card's description, written by the person, says so ("kept whole because part of the wizard cannot be tried alone"). No clean cut found: the result screen cannot be tried without submit, and submit not without the steps. Not asked again.

### Known differences

None found in Plan. Any found in Test design or Build are added here and go to the person.

### Criteria proposed to the person (the Plan question; not agreed until answered)

- AC1 The old app's "Customer onboarding wizard" end-to-end tests (`e2e/onboarding.spec.ts`, copied byte-identical from risc-lab `cba2465`) pass on the new app. "A clean applicant is approved and becomes customer C10141" opens the customer profile, so it stays left out by title, naming RISC-30, unless RISC-30 has merged when Build ends; the other 14 pass.
- AC2 The old app's phone-layout test for `/customers/onboard` (`e2e/ref-mobile.spec.ts`) and its `/customers/onboard` smoke row in `e2e/resilience.spec.ts` (heading "Onboard a new customer", title "Onboard customer · RiskGuard") pass unchanged.
- AC3 The wizard's rules match the old app's, shown by unit tests: adult check (under 18, future date, no date), email-taken check (request sent, case and spaces ignored, an error read as not taken), documents required per customer type, the segment and account-type resets when the type changes, and the onboarding request sent on submit.
- AC4 Reference gates: `npm run check` (strict TypeScript, `tsconfig.json`, as the old app's `tsconfig.json`) and the component style budget (`tests/build/RISC-11-AC7-component-styles.test.mjs`, as `angular.json`) pass. Lint and coverage threshold: not carried over, the old app has none.
- AC5 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Consequence proposed: contained (one page over the mock back end in the browser; no real data, security, money or other teams' code).

Order proposed: Test design can start now (the tests are written to fail); Build starts when RISC-28 and RISC-29 are merged and merges `main` first; it does not wait for RISC-30.

### Decisions I took (machinery, not asked)

- Merged `main` into the branch now, so the design reads today's code (SA-3).
- `src/lib/customers/onboarding.ts` for the testable rules, so AC3 runs in Vitest without a browser.
- The "Top bar global search" line in `deferredSpecs` is commented "customers RISC-13"; it opens a customer profile, so it belongs to RISC-29 or RISC-30, not this card. Left to them.

### Fresh read of the design

No specialist is listed in this run's brief, so no other agent could be started. I read the design again in a later turn against AC1 to AC5 and the reference component, line by line. Findings, each resolved:

1. The old email check uses `switchMap`, so a newer value cancels an older lookup still waiting. Resolved: the design's email check keeps only the latest lookup (a counter or `AbortController`); a stale answer is dropped. AC3's unit tests include "a newer value supersedes an older one".
2. The old check does not run while the address is not a valid email (`hasError('email')`) or is empty. Resolved: same rule in `onboarding.ts`, tested under AC3.
3. `next()` calls `window.scrollTo({ top: 0 })` after a valid step. Resolved: kept in step 3 of the roadmap; no spec reads it, so it is listed here so Build does not drop it.
4. AC2's smoke row lives in `e2e/resilience.spec.ts`, which RISC-29 copies with the other rows deferred. Resolved: covered by the order (Build waits for RISC-29); step 1 of the roadmap deletes the onboarding row's `deferredSpecs` line.
5. Every one of the 15 specs starts on `/customers` and clicks "Onboard customer", so Test design's red run fails in `beforeEach` until RISC-29 merges, not on the wizard itself. Resolved: expected; Test design records that the red run is for that reason, and the AC3 unit tests fail on the missing module.

Plan exit criteria now: design and roadmap committed on `card/RISC-13`; fresh read done (above); criteria wait on the person's answer to the Plan question.

### Plan resumed, the card lead, 2026-12-16 (a new session)

**Criteria agreed.** hardayal answered RISC-Q59 on 2026-12-16 with all defaults: AC1 to AC5 as written above are the person's criteria; consequence contained; Build waits for RISC-28 and RISC-29 but not RISC-30.

Consequence: contained (one page over the in-browser mock back end; no real data, security, money or other teams' code; confirmed by hardayal in RISC-Q59)

**Second fresh read.** The first read above was by the design's writer in a later turn. This session started with no memory of writing it, read the design cold against AC1 to AC5 and the reference component (`onboarding-wizard.component.ts`, risc-lab `cba2465`), and found these gaps. Each is resolved in the design here, so Build follows this list too:

6. `applyType` does more than the design said. For an individual it makes date of birth (required, adult) and occupation required; for a business it clears both validators, empties date of birth, and always sets account type to `business` (not only a reset). On every type change the document ticks are rebuilt for the new type, so earlier ticks are lost. Resolved: all of it goes in `onboarding.ts`'s per-type rule and AC3's tests ("occupation required only for an individual", "document ticks cleared on type change", "business sets account type to business").
7. Field rules missing from the design: name 3 to 120 characters; email required and valid; phone `^\+?[0-9 ()-]{7,20}$`; address at least 8 characters; country and industry required; expected monthly volume 0 to 100,000,000; consent must be ticked; documents valid only when every required one is ticked. Resolved: these are exported from `onboarding.ts` as one validation table and unit-tested under AC3, so the page and the tests share one source.
8. The risk panel reads `Number(expectedMonthlyVolume) || 0`, so an empty or bad volume scores as 0. Resolved: kept in the `$derived` risk.
9. A failed submit only clears `submitting`: no message, the form stays dirty, the result stays empty, so the leave guard still asks. Resolved: kept; no new error text.
10. "Onboard another" resets every field to its starting value (type individual, segment retail, volume 10000, account checking, currency USD), goes to step 1, and re-applies the individual rules. Resolved: one `initialState()` in `onboarding.ts` used at start and on reset.
11. `touched` in the old forms means the field lost focus, `dirty` means the person typed in it; `err()` shows on either. Resolved: the page marks touched on `blur`, dirty on `input`/`change`, and Continue marks the step's fields touched. A type change by code (the resets in 6) does not make the form dirty, as in the old app.

None of these changes what the program does compared with the old one; no entry for "Known differences".

**Correction to roadmap step 1.** RISC-29 (branch `card/RISC-29`, not merged) keeps `deferredSpecs` as RISC-15's acceptance test pins it and runs page specs in `playwright.pages.config.ts`, whose list its own AC2 test pins exactly. Deleting a `deferredSpecs` line or adding to `pageSpecs` would change what an existing test checks (SA-2). So this card runs its titles in a run of its own, `playwright.onboarding.config.ts` (Test design below). Build does not touch either list.

## Test design, the card lead, 2026-12-16

Tests commit `259fb87` on `card/RISC-13`, before any build. Draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/14.

| Criterion | Test | How it shows the criterion |
|---|---|---|
| AC1 | `e2e/onboarding.spec.ts` (risc-lab `cba2465`, blob `b7a5ef2`), run by `playwright.onboarding.config.ts`; `tests/acceptance/RISC-13-AC1-onboarding-specs.test.mjs` | The file check proves the spec is byte for byte and that the run selects the 14 wizard tests on desktop only and not in the main run. It neither requires nor forbids "a clean applicant ... C10141" (RISC-30's profile), as AC1 allows. That they pass is the pipeline's E2E step. |
| AC2 | `e2e/ref-mobile.spec.ts` (from RISC-15) and `e2e/resilience.spec.ts` (copied byte for byte, blob `8936da6`, identical to RISC-29's copy so the merge is clean); `tests/acceptance/RISC-13-AC2-phone-and-smoke-specs.test.mjs` | Same shape: hashes, the `/customers/onboard` phone and smoke rows selected, resilience left out of the main run. |
| AC3 | `src/acceptance/risc-13/AC3-onboarding-rules.spec.ts` (30 tests, Vitest `server` project), contract `src/acceptance/risc-13/modules.ts` | Loads `/src/lib/customers/onboarding.ts` by path; each export the design names (`REQUIRED_DOCS`, `DOC_LABEL`, `adultValidator`, `initialState`, `applyType`, `fieldErrors`, `canGoTo`, `createEmailCheck`, `buildRequest`, `riskInput`) is tested against the old component's rules, findings 1, 2 and 6 to 10 included. |
| AC4 | Observed, no new test: the pipeline's "Check" step (`npm run check`) and `tests/build/RISC-11-AC7-component-styles.test.mjs`, which measures every `.svelte` file under `src/`, on the final commit. | |
| AC5 | `tests/acceptance/RISC-13-AC5-tests-unchanged.test.mjs` | No test file on main's tip is changed or removed; every card test name starts with its criterion. The rest is the pipeline on the final commit. |

Wiring committed with the tests: `.gitattributes` keeps the two copied specs byte for byte; `playwright.config.ts` desktop `testIgnore` adds `onboarding.spec.ts` and `resilience.spec.ts`; `npm run test:e2e` is now `playwright test && playwright test -c playwright.onboarding.config.ts`. RISC-29 changes the same two lines: at Build's merge keep both cards' entries (`testIgnore` gets the union; the script runs main, pages, then onboarding).

**Step 3, each test can pass.** No recorded outputs exist for the wizard's rules, so I wrote a scratch stand-in of `onboarding.ts` from the old component (kept as `docs/cards/RISC-13-standin-onboarding.ts.txt`, not built or imported) and ran AC3 against it in Playwright's image: 30 of 30 pass (`.prime/tmp/RISC-13/ac3-standin.log`). The first run found one fault in a test, fixed before the commit: the old e-mail rule rejects an address with spaces around it, so the old app never looks it up; the test had expected a lookup. AC1, AC2 and the RISC-15 and RISC-7 config tests pass with the wiring (11 of 11). `npm run check` passes with the new files.

**Step 5, red for the right reason.** Pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49735726882 on `259fb87`: Acceptance checks (AC1, AC2, AC5 included), Check, Build and Build output pass; Unit tests fail only on AC3's file, "/src/lib/customers/onboarding.ts is missing" (65 other test files pass); E2E is skipped after that failure. So the e2e red run was done in Playwright's image locally (`.prime/tmp/RISC-13/red-e2e.log`): 16 selected, 16 fail; the 14 wizard tests in `beforeEach` on the missing "Onboard customer" link on `/customers` (RISC-29's page), the phone and smoke rows on the missing "Onboard a new customer" heading. Kept behaviour is not the case here (the page is new), so no sensitivity check is set; Build's side-by-side of `e2e/onboarding.spec.ts` against both builds stays in the roadmap.

Gaps: none against the criteria. The node tests that read `git` (RISC-27 AC6, this card's AC5) cannot run inside the container from this worktree (its `.git` points outside the mount); they pass in the pipeline.

## Build, the card lead, 2026-12-17

RISC-29 merged (PR 13, main `b59a62d`); RISC-28 and RISC-27 merged before. RISC-30 not merged, so AC1's C10141 test stays left out, naming RISC-30 (RISC-Q59 item 3).

**Merge of main** (`3d5e68b`). Three conflicts, each resolved by keeping both cards' entries: `.gitattributes` (RISC-29's customers spec and golden dates, plus `e2e/onboarding.spec.ts`; `resilience.spec.ts` once), `playwright.config.ts` desktop `testIgnore` (union), `test:e2e` = main run, then `playwright.pages.config.ts`, then `playwright.onboarding.config.ts`. Both cards' script checks (`e2eRunsBothConfigs`, `e2eRunsOnboardingConfig`) hold. No test file changed.

**Code** (`62a7b0f`):
- `src/lib/customers/onboarding.ts`: the rules to the contract in `src/acceptance/risc-13/modules.ts`, plus `groupValid`, `groupFields`, `emailCheckable`, `declarations`, `missingDocs` for the page. It imports types only, so the AC3 tests load it without the app.
- `src/routes/(app)/customers/onboard/+page.svelte`: the old template's markup and classes; one `$state` form; touched on `focusout`, dirty on `input`/`change` (by the control's `name`); Continue waits on a pending e-mail lookup (50 ms retries) then marks the step touched; `confirmLeave(() => dirty && !result)`; submit failure only clears `submitting` (finding 9).
- `src/lib/core/reference.ts`: `calculateRisk`, `INDUSTRIES`, `OCCUPATIONS` and the shared `referenceData` reach the app through its glob, as the checkpoint warned (importing `risk-scoring.ts` or `services/reference-data.ts` directly makes `npm run check` read files that break `verbatimModuleSyntax`).

**Proof, local** (Playwright image `v1.65.2-noble`, logs in `.prime/tmp/RISC-13/`):
- `npm run check`: 0 errors, 0 warnings (`build-check.log`). AC4 (check half).
- AC3: 30 of 30 (`build-unit-rerun.log`). Whole unit run: 81 of 82 files; the one failure was RISC-29's AC4 date file timing out at 5 s under full-run load on this mount; alone it passes (`build-unit.log`, `build-unit-rerun.log`).
- Node acceptance and build tests: 72 of 75; the 3 that fail reach `origin` over SSH, which this host cannot (`build-node.log`). Includes AC1, AC2, the RISC-11 AC7 style budget (AC4 style half) and RISC-15's config tests.
- `playwright.onboarding.config.ts`: 16 of 16 (14 wizard tests, the `/customers/onboard` phone and smoke rows), first run (`build-e2e-onboarding.log`). AC1, AC2.
- Full `npm run test:e2e`: main run 80 of 80; the pages run could not start its preview server here (Vite's command lock from the earlier run in this mount). Main's pipeline runs the same chain green, so this is local only (`build-e2e-full.log`).

**Side-by-side.** The old app's own black-box record, `e2e/onboarding.spec.ts` byte for byte (blob `b7a5ef2`), passes 14 of 15 on the new build; the 15th is RISC-30's. The reference build ran the same file green in RISC-6 (252 of 252 at `cba2465`). No new run of the reference build: nothing in the criteria needs more, and its result is recorded.

**Known differences.** None.

**Acceptance tests unchanged.** `git diff --stat bf7a3c5 HEAD` over `tests/`, `src/acceptance/`, the two copied specs and `playwright.onboarding.config.ts` shows only main's new files (RISC-28, RISC-29); no RISC-13 test changed since the tests commit `259fb87`.

## Build after blind review, the card lead, 2026-12-17

The reviewer's send-back had two findings; both fixed in `b6d1382`.

1. **goTo ignored a running e-mail lookup.** `canGoTo` in `src/lib/customers/onboarding.ts` takes a fifth argument, `emailPending`, and refuses every forward step while it is true (the old pending identity group was not valid); going back is still allowed. The page's `goTo` now calls `canGoTo(form, step, i, emailTaken, emailPending)` instead of its own copy of the rule. Tests: AC3 "a running e-mail lookup refuses every step past identity, but not going back" (rule), and a new page test `src/routes/(app)/customers/onboard/page.svelte.spec.ts` (Chromium, customer service stubbed): with identity filled, the "Business profile" tab is refused before and while the lookup runs, and goes to the profile step once it answers. `modules.ts` gains the optional argument in `canGoTo`'s type.
2. **Address minimum had no boundary test.** AC3 "an address of 7 characters is too short and one of 8 passes".

No existing test changed; AC3 grows from 30 to 32 tests.

**Sensitivity.** Each guard broken in turn in the worktree, then restored: the page's `goTo` without `emailPending` fails the page test on the identity heading (`sens-goto-page.log`); `canGoTo` without the pending check and `minLength(7)` fail the two new AC3 tests (`sens-rules.log`).

**Proof.** Local, Playwright's image: AC3 32 of 32 and the page test pass (`fix-unit.log`); `npm run check` 0 errors (`fix-check.log`); whole unit run 81 of 83 files, the 2 failures RISC-28/29 date files timing out at 5 s under load on this mount, as before (`fix-unit-all.log`). Pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49997753577 on `b6d1382`: every step green, unit 83 of 83 files (the page test and AC3's 32 included), e2e 80, 9 and 16 passed.

## Build after second blind review, the card lead (Ripley), 2026-12-17

The second send-back had one finding: the age limit `fieldErrors` uses was untested (AC3's adult-check tests call `adultValidator(18)` directly, and the field-rules test uses a date of birth about 11 years back, so `adultValidator(16)` in `fieldErrors` passed every test).

**Fix.** A new AC3 test, "the wizard refuses a 17-year-old and takes an 18-year-old", calls `fieldErrors` with the clock at 2026-12-16: date of birth 2009-06-01 gives `{ minAge: { required: 18, actual: 17 } }`, 2008-12-15 gives no error. No code changed and no existing test changed; AC3 grows from 32 to 33 tests.

**Sensitivity.** `fieldErrors` changed to `adultValidator(16)` in the worktree, then restored: the new test fails, 32 of 33 pass (scratch `sens-age.log`).

**Proof.** Local, Playwright's image: `npm run check` 0 errors, whole unit run 83 of 83 files, 1,292 tests passed (scratch `age-full.log`). Pipeline on the pushed commit: see the Build done comment.

## Build after third blind review, the card lead (Ripley), 2026-12-17

The third send-back had one finding: `declarations()` (`src/lib/customers/onboarding.ts:249`, the review step's Declarations row) was called by no test, so dropping 'Adverse media' passed everything.

**Fix** (`2773675`). Four new AC3 tests in `describe('AC3 the declarations on the review step')`, each on the clean individual with one flag set: PEP gives `['PEP']`, adverse media `['Adverse media']`, cash intensive `['Cash intensive']`, and no flag gives `[]` (the page shows that as 'None' through `join(' · ') || 'None'`). `modules.ts` gains `declarations` in the module's type. No application code changed and no existing test changed; AC3 grows from 33 to 37 tests.

**Sensitivity** (`prime-sensitivity`, scratch copies, records in `docs/cards/RISC-13-sensitivity/sens-decl-*.json`): dropping the PEP, Adverse media or Cash intensive entry each fails its own test (KILLED); removing the filter of unset flags fails the None test (KILLED). Baseline green on the unmodified copy.

**Proof.** Local (host Linux node): AC3 37 of 37 pass; `svelte-check` 0 errors. Pipeline on the pushed commit: see the Build done comment.

## Build after fourth blind review, the card lead (Ripley), 2026-12-17

The fourth send-back (on `50cdb44`) had four findings, all untested limits in `src/lib/customers/onboarding.ts`: the name minimum (3), the phone length (`{7,20}`), the volume maximum (100,000,000) and the currency list (`CURRENCIES`).

**Fix.** New AC3 tests in `describe('AC3 the field limits at their edges')` and `describe('AC3 the currencies offered')`: a 3-character name passes and 2 is too short; a phone of 7 or 20 characters (and `+` with 20) passes, 6 or 21 is refused; a volume of exactly 100,000,000 passes and 100,000,001 is refused; `CURRENCIES` equals the old wizard's list (`onboarding-wizard.component.html:119`: USD, EUR, GBP, INR, AED, SGD, CHF). `modules.ts` gains `CURRENCIES` in the module's type. No application code changed and no existing test changed; AC3 grows from 37 to 41 tests.

**Sensitivity** (`prime-sensitivity`, scratch copies, records in `docs/cards/RISC-13-sensitivity/`): name `minLength(4)` (`sens-name-min.json`), phone `{8,20}` (`sens-phone-min.json`), phone `{7,25}` (`sens-phone-max.json`), volume max 99,999,999 (`sens-volume-max.json`) and CHF removed (`sens-currency-chf.json`): each KILLED by its new test. Baseline green on the unmodified copy. These are the reviewer's five surviving mutations.

**Proof.** Local (macOS node): AC3 41 of 41 pass; `npm run check` 0 errors. Pipeline on the pushed commit: see the Build done comment.

## Build after fifth blind review, the card lead (Ripley), 2026-12-17

The fifth send-back (on `4a69b6d`) had two findings in `src/lib/customers/onboarding.ts`: `riskInput` could drop adverse media or fix the segment to 'retail' unnoticed (line 240), and the e-mail pattern's length lookaheads (254 total, 64 local part, line 78) could be removed unnoticed.

**Fix.** Four new AC3 tests. In `describe('AC3 the field limits at their edges')`: a 64-character local part passes and 65 is refused; a 254-character address passes and 255 is refused (the test asserts the lengths, built from labels of 63, 63 and 61 or 62 so only the total length rule decides). In `describe('AC3 the request sent on submit')`: `riskInput` carries adverse media when ticked, and carries each of the four segments (retail, private, sme, corporate). These are the old Angular `Validators.email` limits and the old `recalculate()` input. No application code changed and no existing test changed; AC3 grows from 41 to 45 tests.

**Sensitivity** (script and output in `docs/cards/RISC-13-sensitivity/sens-fifth-review.sh` and `.log`, run in the worktree with the file restored after): adverse media fixed to false, segment fixed to 'retail', the 254 lookahead removed, the 64 lookahead removed, 254 changed to 253, and 64 changed to 63: all six caught by the new tests.

**Proof.** Local (macOS node): AC3 45 of 45 pass; `npm run check` 0 errors. Pipeline on the pushed commit: see the Build done comment.

## Build after sixth blind review, the card lead (Ripley), 2026-12-17

The sixth send-back (on `85c5306`) had three faults that left every test green: `age < 0` changed to `age < -1` in `adultValidator` (`onboarding.ts:71`), "Onboard another" not clearing `touched` (`+page.svelte:169`), and the submit validity guard removed (`+page.svelte:142`).

**Fix.** Three new tests, no application code changed and no existing test changed:
1. AC3 (`AC3-onboarding-rules.spec.ts`): "a date of birth one day ahead is in the future, and today is a minor of age 0", with the clock at 2026-12-16.
2. New page test `src/routes/(app)/customers/onboard/page-submit.svelte.spec.ts` (Chromium, customer service stubbed): "Onboard another" after a touched, failed Continue and a full submit shows the identity step with an empty name and no `.field__error`.
3. Same file: "an invalid form is not sent on submit". The UI cannot reach Review with an invalid form except through time, so only `Date` is faked: a date of birth of 2008-12-14 is an adult at 2026-12-16 noon, the clock is set to 2026-12-13 noon (a minor, 17.997 of the old 365.25-day years) and "Screen & onboard" must not call `onboard`. (2026-12-14 noon is exactly 18.000 such years, so not a minor: a first draft of the test caught that.)

**Sensitivity** (`docs/cards/RISC-13-sensitivity/sens-sixth-review.sh` and `.log`, run in the worktree with each file restored after): baseline 49 of 49; each of the three faults fails exactly its new test; restored 49 of 49.

**Proof.** Local (macOS node): onboarding tests 49 of 49 (AC3 46, page 3), `npm run check` 0 errors, AC5's node test 2 of 2. Pipeline on the pushed commit: see the Build done comment.

## Checkpoint, the card lead, 2026-12-16

Stopped at the Test design boundary because the run's context passed half its budget. Card moved to Ready to build, claim released.

- Learned: RISC-29's pinned-list pattern forces a run per page card (risk note posted). The app's tsconfig type-checks any core file the app imports, and `src/lib/core/utils/risk-scoring.ts` fails there (`verbatimModuleSyntax`: type imports without `type`); `src/acceptance/risc-13/modules.ts` restates `RiskInput` for that reason. Build's `src/lib/customers/onboarding.ts` must not make `npm run check` read that file either: import `calculateRisk` from where `src/lib` already does, or keep the risk call in the page, and run `npm run check` early.
- Decisions: own Playwright run; stand-in kept as `.txt` evidence only.
- Open: Build waits for RISC-28 and RISC-29 to merge (RISC-Q59 item 3). RISC-30 not waited for.
- Next step (Build): merge `main`; resolve the `testIgnore` and `test:e2e` lines as above; write `src/lib/customers/onboarding.ts` to the contract in `modules.ts` (the stand-in is a start); then roadmap steps 3 to 5. Local runs: npm on this host is the Windows one, so use `docker run ... mcr.microsoft.com/playwright:v1.65.2-noble` with the scratch folder mounted; push over HTTPS (`git push https://github.com/sandeepkumar-prime/risc-lab-svelte.git card/RISC-13:card/RISC-13`), as SSH to GitHub fails here.

## Verify, Verify (Tess, verifier 1 of 1), 2026-12-17

Verdict: **PASS**. Source-blind check of PR #14 at `0228718` (the head when verified). I read only the card's description and the person's answered questions, `.prime/facts.md`, the workflow file, build files, tests and the pipeline; not this file's earlier sections, the commits' bodies, the PR text, the builder's comments or scratch folder. No `Note:` line was in my brief. No Tess lessons file exists.

Criteria: the person agreed "AC1 to AC5 as written" (Plan question). Judged from the agreed summary in that question: old wizard tests pass unchanged; phone and smoke tests for the page; unit tests of its rules; strict type check and style budget; existing tests unchanged. The one old test that opens the new customer's profile ("a clean applicant ... becomes customer C10141") is left out until RISC-30 merges, as the person answered.

### Per criterion (pipeline: CI run 50054965291 on `0228718`, green)

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 old wizard specs pass unchanged | `tests/acceptance/RISC-13-AC1-onboarding-specs.test.mjs` (3) + `e2e/onboarding.spec.ts` 14 of 15 via `playwright.onboarding.config.ts` | [50054965291](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50054965291) | pass; 14/14 e2e, no retries |
| AC2 phone and smoke tests | `tests/acceptance/RISC-13-AC2-phone-and-smoke-specs.test.mjs` (3) + `ref-mobile.spec.ts` and `resilience.spec.ts` `/customers/onboard` rows | 50054965291 | pass 2/2 e2e |
| AC3 unit tests of its rules | `src/acceptance/risc-13/AC3-onboarding-rules.spec.ts` (46), `onboard/page.svelte.spec.ts` (1), `onboard/page-submit.svelte.spec.ts` (2) | 50054965291 | pass |
| AC4 strict type check, style budget | pipeline steps "Check" (`npm run check`, 0 errors) and "Build output" (`RISC-11-AC7-component-styles.test.mjs`) | 50054965291 | pass |
| AC5 existing tests unchanged | `tests/acceptance/RISC-13-AC5-tests-unchanged.test.mjs` (2) + every existing suite (acceptance 73, unit 1307, e2e 80+9+16) | 50054965291 | pass |

Red run: [49735726882](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49735726882) on `259fb87` (and 49736444597 on `bf7a3c5`): AC3 fails, "onboarding.ts is missing (the RISC-13 wizard is not built yet)". The pipeline stopped at the unit step, so the AC1/AC2 e2e red was not shown there; I showed it myself: the same 16 e2e selections against main `b59a62d`'s build fail 16/16, and pass 16/16 on the head build (local, my scratch).

Gap (minor, not a criterion failure): no test is named AC4; AC4 is proved by the pipeline's existing gates. The onboard page has no component styles of its own (0 bytes against 4 kB), so the style budget holds trivially.

### Instrument
`e2e/onboarding.spec.ts`, `e2e/resilience.spec.ts` and `e2e/ref-mobile.spec.ts` (= reference `mobile.spec.ts`) compared with `cmp` against my own clone of risc-lab `cba2465`: byte-identical. `e2e/support/` identical too.

### Side by side (reference app against head)
Reference risc-lab `cba2465` served by `ng serve` (Node 24; its own 15 onboarding specs pass 15/15 there), head build by `vite preview`. My own probe (`zz-probe.spec.ts`, not committed) drove 42 cases on both: identity edges (name 2/3/120/121, phone 6/7/20/21 and letters, bad and upper-case taken e-mails, date of birth at 18 years, 18 years + 2 days, 17, today, tomorrow, 1900, address 7/8, business empty and valid), profile (volume 0, -1, empty, 100,000,000, 100,000,001, 5,000,000; PEP, adverse media, both; high-risk country; business plain, cash-intensive, corporate, all flags) through documents, review and submit, plus sanctions block, missing documents and step-tab jumps. Compared: the main area's visible text after each step (whitespace collapsed; nothing else masked). Result: 42/42 identical, including risk score, rating, outcome heading and customer number. Not compared: the request body itself (only what the mock back end shows from it), styling and layout. Environment: desktop 1440x900 and Pixel 7 (pipeline), en-US, UTC only; no other timezone tried.
The deferred C10141 test on head passes the wizard and the URL check and fails at the profile heading (line 158), the RISC-30 page, as the person accepted.

### Sensitivity (my own mutants, `prime-sensitivity`, records beside my scratch folder)
| Mutant | Test that must fail | Verdict |
|---|---|---|
| undo the change (main's build) | 16 onboarding e2e | KILLED 16/16 |
| years of 365 days, not 365.25 | AC3 "years are 365.25 days..." | KILLED |
| name minimum 2, not 3 | AC3 "a name of 3 characters passes..." | KILLED |
| volume ceiling 1,000,000,000 | AC3 "...0 to 100,000,000" | KILLED |
| e-mail match case-sensitive | AC3 "...exact match, case aside" | KILLED |
| cash-intensive declaration dropped | AC3 "...Cash intensive alone" | KILLED |
| leave guard never asks | AC1 e2e "leaving a dirty wizard asks for confirmation" | KILLED |
| leave guard asks after submit too | none | equivalent: submit success clears the dirty flag too (read 30 lines of the page to judge this) |
| type error in the rules module | AC4 `npm run check` | KILLED |

To place the mutants I grepped single lines of `onboarding.ts` and the page; I did not read the change otherwise.

For the accept question: the clean-applicant test that opens the customer profile stays out until RISC-30 merges; only UTC and en-US were tried.
