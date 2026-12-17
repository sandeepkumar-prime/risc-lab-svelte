# RISC-30: Customers, slice 2: customer 360 profile

Port the reference's customer profile page (`/customers/:id`): header and shortcuts, the six tabs, risk override, account freeze, periodic KYC review, open case, and the profile resolver (toast "Could not open customer", back to the list). Slice 2 of the customers split (RISC-Q26 on RISC-13). Slice 1 is RISC-29 (list, merged), slice 3 is RISC-13 (onboarding, merged). Slice of RISC-1. Branch `card/RISC-30`.

## Assess, the card lead, 2026-12-17

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (SvelteKit on Svelte 5, Node 24 from `.nvmrc`; this machine has Node 24).
- Branch `card/RISC-30` from `origin/main` `4f6489c` (the merge of RISC-13). The fetch worked; `origin/main` had nothing newer.
- Its own commands, as `.github/workflows/ci.yml` runs them (also `.prime/facts.md`, "Target build and test"): `npm ci`, `node --test tests/acceptance/*.test.mjs`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e` (three Playwright runs: `playwright.config.ts`, `playwright.pages.config.ts`, `playwright.onboarding.config.ts`).
- The e2e runs used this worktree's build served by `npx vite preview --port 4330` with `BASE_URL`, so they cannot meet another run on port 4317. Script: `.prime/tmp/RISC-30/baseline.sh` in the programme folder; logs in `.prime/tmp/RISC-30/logs/`.
- Reference (read only): `risc-lab` at `cba2465`, the person's working copy.

### Baseline (before the change), on `4f6489c`

| Step | Result |
|---|---|
| acceptance (`node --test tests/acceptance/*.test.mjs`) | 73 of 73 pass |
| `npm run check` | pass |
| `npm run typecheck:e2e` | pass |
| `npm run build` | pass |
| build output (`node --test tests/build/*.test.mjs`) | 2 of 2 pass |
| unit (`npm run test:unit`, Vitest, 84 files) | 1,307 of 1,307 pass |
| e2e main config (desktop and mobile) | 80 of 80 pass |
| e2e page specs config | 9 of 9 pass |
| e2e onboarding config | 16 of 16 pass |

1,487 of 1,487 pass. Pipeline: run [50068551169](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50068551169) on `4f6489c` (main), success.

### Change map

| Reference file (`cba2465`) | Lines | Uses | Target |
|---|---|---|---|
| `features/customers/customer-detail.component.ts` | 160 | tabs with counts, activity series, last-month volume and ratio, review overdue, open alerts, USD conversion with FX, completeReview (confirm, then PATCH, toast "Next review MMM y" via `toLocaleDateString`), override modal (busy, justification >= 10 chars), toggleFreeze (confirm with required reason when freezing), openCase (`/cases/new?customerId=`) | `src/routes/(app)/customers/[id]/+page.svelte`, pure logic in a small module beside it for unit tests |
| `features/customers/customer-detail.component.html` | 172 | PageHeader with crumbs and badge, shortcuts to `/screening?name&country` and `/transactions?customerId`, banners, Tabs, kv grid, BarChart, BarList, RiskScore, factor bars, accounts table, documents, alerts and cases lists, side card (flag, countryName), Modal; HasRole on Open case, Override, Freeze; DatePipe patterns `MMM y`, `MMM d, y`, `MMM d`; `money`; `number: '1.0-0'` | same page; every component is on main (RISC-19, RISC-27, RISC-28); `formatDate` and `statusLabel` in `src/lib/format.ts` |
| `features/customers/customers.module.ts` (`:id` route and `CustomerProfileResolver`) | about 20 | profile loaded before render; on error toast "Could not open customer" with `errorMessage`, navigate to `/customers`; `runGuardsAndResolvers: 'always'`; no title of its own, so the parent's `Customers · RiskGuard` stands (`app-routing.module.ts` line 20) | `src/routes/(app)/customers/[id]/+page.ts` load (or the page's own load state), replacing RISC-15's placeholder |
| `core/services/customer.service.ts` | 0 new | profile, completeReview, overrideRisk, setAccountStatus | already ported by RISC-29: `src/lib/core/services/customer.ts` |
| `ReferenceDataService.fx$` | 0 new | FX rates, live or fallback | already ported: `referenceData.fx()` in `src/lib/core/services/reference-data.ts` |

About 350 reference lines, all page code. Under the 400-line limit.

Entry points: `/customers/:id`; links into it from the customer list rows (RISC-29), the top bar's global search (RISC-15), the onboarding result's "View customer profile" (RISC-13). Mock back end: `GET` and `PATCH /api/customers/:id` are ported and tested (`src/lib/core/mock/mock-api.customers.spec.ts`, RISC-8). What runs the program: a browser; no job or scheduler. A failed profile load leaves nothing behind: a toast and the list.

### Proof available (black box, reference specs, already byte-identical in `e2e/`)

- `e2e/customers.spec.ts`, describe "Customer 360": 12 tests. Ten can pass on this card alone. Two cannot until other pages are ported, because they check the page they land on:
  - "header shortcuts open screening and transactions for this customer" needs the transactions page (range label "of 24") and the screening page (results heading). Both are placeholders; no card yet.
  - "investigators can open a case directly from the profile" needs the new-case page to show the customer's name. Placeholder; no card yet.
- `e2e/ref-mobile.spec.ts`: "Mobile layout /customers/C10001 has no horizontal page scroll".
- `e2e/resilience.spec.ts`: smoke row `/customers/C10001` (heading `^Arash Fernandez`, no title check).
- `e2e/onboarding.spec.ts`: "a clean applicant is approved and becomes customer C10141" (left out by RISC-13 for this card).
- `e2e/shell-navigation.spec.ts`: "Top bar global search finds customers, alerts and cases and navigates to them" (deferred in `playwright.config.ts` since RISC-15). That list is pinned by RISC-15's acceptance test, so it runs through the pages config instead, as RISC-29 did.
- Own test already on main: `e2e/risc-15-routes.spec.ts` checks `/customers/C10001` has title `Customers · RiskGuard`, which matches the reference.

So 14 reference tests can be this card's proof, 2 wait for other pages.

### Dependencies

RISC-28 (badge, status label, has-role) and RISC-29 (list and customer service) are merged on `main`; so are RISC-12 (toast, confirm, reference data), RISC-19, RISC-27 and RISC-13. Nothing waits. No other repository is in this programme's brief beyond the read-only reference.

### Change readiness

`change.py --intent ... --files` (planned change): **proceed with review**. It could not compare base and head or run a canary because nothing is built yet, and no codebase assessment exists. Card: `.prime/tmp/RISC-30/readiness/changes/` in the programme folder. My judgement agrees: the 14 black-box specs would notice a broken profile.

### Side-by-side

The reference's record is its own e2e suite, green 252 of 252 at `cba2465` (RISC-6), which includes all 16 tests above. The new page does not exist yet, so nothing to compare in Assess. Planned: Test design runs the 14 on the new build (red now); Verify compares against the reference record. The one behaviour the specs cannot see well is the formatted text (dates, money, percentages, review-cycle sentence): Plan proposes a per-field comparison of the profile's text for a handful of seeded customers (low, critical with sanctions, no accounts, PEP) against the reference build, as RISC-12 and RISC-24 did with golden files.

### Is it one slice? (INVEST, `prime:slicing`)

- Independent: yes, its dependencies are merged.
- Valuable: a person can open a customer, read every tab, override, freeze, complete a review.
- Small: about 350 reference lines, one page.
- Testable: 14 reference specs plus own tests.

One slice. The split was agreed by the person in RISC-Q26.

### Decisions a person will need in Plan (proposed defaults)

1. The two specs that land on unported pages (header shortcuts; open case from the profile). Default: they stay left out by title, naming the transactions, screening and cases pages; this card proves the links themselves with its own tests (the exact URLs and query strings). Otherwise: this card waits until those pages exist.
2. Text side-by-side. Default: compare the profile's visible text with the reference build for about five seeded customers, as a golden file. Otherwise: rely on the reference specs alone.
3. Criteria (for Plan's question): the 14 reference tests pass unchanged; the profile's links and requests; the resolver's failure path; the text side-by-side; existing tests unchanged and passing (SA-2); the reference gates (`npm run check`, component style budget).
4. Consequence: contained (one page over the mock back end; its writes are the mock's).

Decisions taken myself: `toLocaleDateString` in the review toast is kept as the reference has it (browser time zone, not UTC), because the goal asks for behaviour kept. Standing answers read: none answers an item above (SA-2 settles that existing tests stay unchanged).

### Gaps

- The reference was not re-run here; its result rests on RISC-6's green run at `cba2465`.
- No side-by-side in Assess (nothing built yet).
- The dollar budget ($40) is ample for this card at its current spend.

## Plan, the card lead, 2026-12-17

### Criteria proposed to the person (the Plan question; not agreed until answered)

- AC1 The old app's "Customer 360" end-to-end tests (`e2e/customers.spec.ts`, unchanged) pass on the new app, except "header shortcuts open screening and transactions for this customer" and "investigators can open a case directly from the profile", which stay left out by title until the transactions, screening and new-case pages are ported (they check the page they land on).
- AC2 The old app's other tests that open a profile pass unchanged: "Mobile layout /customers/C10001 has no horizontal page scroll" (`ref-mobile.spec.ts`), the smoke row `/customers/C10001` (`resilience.spec.ts`), "a clean applicant is approved and becomes customer C10141" (`onboarding.spec.ts`) and "Top bar global search finds customers, alerts and cases and navigates to them" (`shell-navigation.spec.ts`).
- AC3 The profile's shortcuts and actions do what the old ones do, shown by own tests: Screen opens `/screening?name=<name>&country=<code>`, Transactions opens `/transactions?customerId=<id>`, Open case opens `/cases/new?customerId=<id>`, alert and case rows open `/alerts/<id>` and `/cases/<id>`; completing a review, overriding the rating and freezing or unfreezing an account send the same request as the old page, and Cancel on the confirm sends none.
- AC4 A profile that cannot be loaded shows the toast "Could not open customer" with the old error text and returns to `/customers`; the profile's document title is "Customers · RiskGuard", as the old app's.
- AC5 The profile reads as in the old app: for five seeded customers (C10001, low risk; C10020, critical with a sanctions match; one PEP; one with no accounts; one with an overdue review), the visible text of the header, side card and every tab matches the old build's, compared as a golden file with both builds on the same clock and the same FX fixture. Nothing is masked; anything that differs is listed for the person.
- AC6 Reference gates: `npm run check` (strict TypeScript, `tsconfig.json`, as the old app's `tsconfig.json`) and the component style budget (`tests/build/RISC-11-AC7-component-styles.test.mjs`, as `angular.json`) pass. Lint and coverage threshold: not carried over, the old app has none.
- AC7 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Consequence proposed: contained (one page over the mock back end; its writes are the mock's: no real data, security, money or other teams' code).

### Known differences

None found in Assess. Any the golden comparison (AC5) finds is listed here, with a proposed category, before Build ends.

### Design (under the proposed defaults)

- `src/routes/(app)/customers/[id]/+page.ts`: the old resolver. Loads `customers.profile(params.id)` before the page renders; on failure `toast.error('Could not open customer', errorMessage(err))` and `redirect(307, '/customers')`. SvelteKit reruns it when the id changes, as `runGuardsAndResolvers: 'always'` did.
- `src/routes/(app)/customers/[id]/profile.ts`: the component's getters as pure functions (tabs with counts, activity series and labels, last-month volume, volume ratio, review overdue, open alerts, `toUsd`, total USD, review cycle and due-diligence sentence, factor bar width and colour, `DOC_LABEL`), unit-tested.
- `src/routes/(app)/customers/[id]/+page.svelte`: replaces RISC-15's placeholder. Markup copied from the old template with the components on main (PageHeader, Badge, Icon, Tabs, BarChart, BarList, EmptyState, RiskScore, Modal, HasRole); `formatDate`, `statusLabel`, `money`, `flag`, `countryName` from `src/lib/format.ts`; FX from `referenceData.fx()`. The profile is local state seeded from the load and replaced after each successful action, as the old page did. The active tab is not reset when the id changes, as the old reused component kept it.
- Actions: `confirm.ask(...)`, then the customer service; toasts with the old texts. The review toast keeps `toLocaleDateString('en-US', { month: 'short', year: 'numeric' })` (browser time zone, as the old one).
- ~~`playwright.pages.config.ts`: add the AC1 and AC2 titles ... `playwright.onboarding.config.ts`: take in the C10141 test.~~ Replaced after the fresh read (below): a run of its own, `playwright.profile.config.ts`, with a `profileSpecs` list holding the AC1 and AC2 titles (the ten "Customer 360" tests, the `/customers/C10001` phone and smoke rows, the C10141 onboarding test, the global-search test), desktop files `customers.spec.ts`, `resilience.spec.ts`, `onboarding.spec.ts`, `shell-navigation.spec.ts`, mobile file `ref-mobile.spec.ts`. `npm run test:e2e` gains `&& playwright test -c playwright.profile.config.ts` at the end. The pages, onboarding and main configs are not touched. The AC5 golden script and output in `docs/cards/RISC-30-sbs/`.

### Roadmap

1. Tests first: own tests for AC3 and AC4, acceptance tests pinning AC1, AC2 and AC7, config titles (Test design).
2. The profile load and `profile.ts` with its unit tests.
3. The page: header, banners, tabs, side card, override modal and actions.
4. AC5: build the old app, capture the five profiles' text, compare with the new build, list differences.
5. Full pipeline, sensitivity checks (load failure path, role gates, the override's 10-character rule, the freeze reason), pull request ready.

### Decisions taken myself

- No specialist is listed in my brief, so no fresh reader could be started; I re-read the design against the criteria in a later turn (next section).
- The AC5 customers other than C10001 and C10020 are picked from the seed by property in Test design, and their ids recorded there.

### Second read of the design (no fresh reader available)

- The global-search test is in the main config's deferred list, which RISC-15's acceptance test pins: resolved, it runs through the pages config (design, last bullet), so the main list stays as it is.
- "alerts and cases tabs link through" goes back from a case to the profile: the load runs again and the profile reloads, as the old resolver did on a new navigation; the test then picks the Alerts tab itself. No change.
- A phone-width profile can scroll sideways if a table is not wrapped as the old `.table-wrap`: AC2's phone test would catch it; noted for Build.
- AC5 needs the old app built (Node 18, Angular deps). RISC-29's scratch holds a copy of the reference and its dependencies; Build reuses that approach. If it cannot run, that is a gap reported on the card, not a changed criterion.

### Criteria agreed

The person answered the Plan question (RISC-Q82, sandeep.kumar, 2026-12-17) with OK to all three defaults: AC1 to AC7 as written above are the criteria; the two old tests that land on unported pages stay left out by title, and this card proves the links' addresses itself (AC3); the card is contained.

Consequence: contained (one page over the mock back end; no real data, security, money or other teams' code)

### Fresh read of the design (second run, card lead with fresh context)

No specialist is listed in the brief, so the fresh reader is this run's card lead, which had not seen the design before. Findings, each resolved:

1. **The design broke existing tests.** `tests/acceptance/RISC-29-AC1-customer-list-specs.test.mjs` asserts that `playwright.pages.config.ts` selects none of the "Customer 360" titles, and `RISC-29-AC2-phone-and-smoke-specs.test.mjs` asserts that it selects only the `/customers` phone and smoke rows. Adding AC1 and AC2's titles there would fail them, against AC7 (existing tests unchanged, SA-2). Resolved: a profile run of its own (`playwright.profile.config.ts`), as RISC-13 did for onboarding; design bullet updated. The criteria are unchanged.
2. Appending the profile run to `test:e2e` keeps the script checks of RISC-29 (`e2eRunsBothConfigs`), RISC-13 (`e2eRunsOnboardingConfig`: `&& playwright test -c playwright.onboarding.config.ts`, no `||` or `;`) and the base check (`^playwright test`). Resolved: append with `&&` only.
3. The C10141 test moves to the profile run rather than the onboarding config, so RISC-13's onboarding list stays as pinned (its test neither requires nor forbids the title). Resolved in the design.
4. No other finding: the earlier second read's points (global search, case back-navigation, phone tables, AC5's old build) stand.

### Checkpoint

Plan done. Next: Test design (roadmap task 1) with the profile run above; acceptance tests named `RISC-30-AC<n>-...`.
