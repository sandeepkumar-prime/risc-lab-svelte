# RISC-56: Screening, search, hit list and decision

Port the reference's Screening search (`/screening`: `screening-search.component.{ts,html}`, `hit-list.component.ts`, `screening-decision.ts`, and the area's layout in `screening.module.ts`) to `src/routes/(app)/screening/`, today RISC-15's placeholder. Slice of RISC-1, split by a person from the screening area; history and watchlists are RISC-57. Branch `card/RISC-56`.

## Assess, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

### In one paragraph

The mock back end for screening is on main (`POST /api/screening/search`, `GET /api/screening/history`, `PATCH /api/screening/history/:id`, `GET /api/watchlist`, with the reference's unit specs in `mock-api.compliance.spec.ts`), as are the confirm dialog with a comment field, toast, Badge colours for every decision, the formatters and the hit-list styles in `app.css`. Missing: a client screening service (four calls), the area layout (page header "Sanctions & PEP screening" and the three section tabs) and the search page with its hit list and decision prompt. The side-by-side finds all 15 tests of this slice fail on main, for one reason: the page is a placeholder.

Change readiness (`prime:change-readiness`, `--intent` with `--files`): **proceed with review**. Not "proceed" only because there is no codebase assessment for `risc-lab-svelte`, the head is not built yet and no mutation canary was measured; nothing points at a risk. Card: `~/.readiness/risc-lab-svelte/changes/Port-the-old-Screening-search-hit-li-2026-12-21.md` on the runner's machine; log `.prime/tmp/RISC-56/logs/change-readiness.log` in the programme folder.

### Where the application sits

- New app: `risc-lab-svelte`, repository root; worktree `.prime/tmp/RISC-56/work` in the programme folder, branch `card/RISC-56` from origin main `8907ffd` (pushed, linked from the card).
- Reference (read only): `risc-lab` at `cba2465`: `src/app/features/screening/screening-search.component.ts` (123 lines), `.html` (110), `hit-list.component.ts` (43), `screening-decision.ts` (19), `screening.module.ts` (layout, 21 of 40); `ScreeningService` in `core/services/compliance.service.ts` (four calls).

### Baseline (before the change)

Main `8907ffd`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50780433846 (success): acceptance checks 142 of 142, build output 2 of 2, unit 2,246 of 2,246 in 114 files, e2e 115 (main config) + 60 (page specs) + 16 (onboarding) + 19 (alert detail) + 15 (profile), none failed. **2,615 of 2,615 pass.** Log: `.prime/tmp/RISC-56/logs/main-ci.log` in the programme folder.

### Commands (the new app's own)

`npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (five Playwright configs; builds and previews on 4317 itself, or `BASE_URL`). Pipeline: `.github/workflows/ci.yml`. Already in `.prime/facts.md` ("Target build and test"). This machine (macOS) has Node 24 itself, so local runs need no container.

### Change map

- Lands in:
  - `src/routes/(app)/screening/+layout.svelte` (new): PageHeader "Sanctions & PEP screening" with its subtitle; `nav` "Screening sections" with links Screen a name (`/screening`, active only when exact), Screening history, Watchlists. Wraps the history and watchlists placeholders too (their own content is RISC-57's).
  - `src/routes/(app)/screening/+page.svelte` (placeholder now): name input (placeholder "Full name of a person or entity…", autofocus, at least 2 characters, "Enter at least 2 characters." after a submit), Screen button ("Screening…" while running), example chips, Party type and Country selects (countries from `referenceData.countries()`, flag and name), threshold range 70 to 100 (85), five list toggles (`aria-pressed`, "Select at least one list."), Reset form; error banner; skeleton; results card (heading "Results for “<query>”", line "<id> · <n> potential match(es) · top score <n or —> · <MMM d, HH:mm>", decision badge, banner by top score and count, hit list, decision bar No match, Escalate, Confirm true match while pending with hits); empty state; side cards Recent screenings (six, links to history with `q`) and How scores work. `?name=` and `?country=` screen at once.
  - Hit list (component or markup beside the page): empty state "No potential matches"; one row per hit (score band strong 95+, possible 90+, weak), button with `aria-expanded`, expands to a record (List entry ID, Source list, Programme, Aliases, Date of birth when set, Listed since).
  - Pure module beside the page: `decisionPrompt` (the old file, title, message, confirm label, "Rationale", rationale required except Escalate, danger for true match), band, example names from the watchlist (reversed first person, letter dropped from the second, NFD upper-case third, first entity), results line text, banner choice, toast text.
  - `src/lib/core/services/screening.ts` (new): `search`, `history`, `decide`, `watchlist`, the old `ScreeningService`'s requests through `api` (RISC-11). RISC-57 reuses `history`, `decide`, `watchlist`.
  - `playwright.pages.config.ts`: this card's titles in a list and projects of their own (as RISC-47, RISC-48, RISC-53 did); `playwright.config.ts`: desktop `testIgnore` gets `**/screening.spec.ts`.
  - `e2e/screening.spec.ts`: the reference's file copied byte-identical (not on the target yet).
- Uses, on main: `api` and `errorMessage` (RISC-11), `confirm` with `commentLabel` and `commentRequired` (RISC-12), `toast`, `referenceData.countries()`, PageHeader, EmptyState, Skeleton, Badge, Icon, `autofocus`, `statusLabel`, `flag`, `countryName`, `formatDate`, `relativeTime`.
- Entry points: the sidebar link; Customer 360's "Screen" (`/screening?name=&country=`, RISC-30); the alert detail's screen link (`alert-detail.ts` line 91, RISC-36); the transaction details' "Screen counterparty" (RISC-54, not on main); the notification "Watchlist updated" (`/screening`); a bookmark.
- What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. On success a search writes one run to the in-browser mock database (id `SCR-<n>`, decision `pending`, or `cleared` with no hits, plus an audit line `SCREENING_RUN`), and a decision updates it (audit `SCREENING_DECISION` with the rationale) and toasts "Decision recorded". On failure a search shows the error banner and keeps the form; a failed decision only clears the busy state, no toast; Recent screenings shows nothing on failure; a rejected token sends the person to `/login?expired=1` (RISC-11).

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The reference's `e2e/screening.spec.ts` (21 tests, a scratch copy written from the reference working copy) and the screening rows of the smoke, Customer 360, transactions and phone specs, run against the new app's main build (`8907ffd`, local Node 24, `vite preview` on 4356, retries 0) with a scratch config (`.prime/tmp/RISC-56/sbs/sbs-risc56.config.ts`, with the spec copy beside it; neither committed). The reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all pass.

| Spec | Reference `cba2465` | New app `8907ffd` | Whose |
|---|---|---|---|
| "Name screening" (14) | 14 pass | 14 fail | this card |
| Smoke `/screening` | pass | fail | this card |
| Phone "/screening has no horizontal page scroll" | pass | fail | this card |
| Customer 360 "header shortcuts open screening and transactions" | pass | fail | this card (its transactions half passes since RISC-53) |
| "Screening history" (4), "Watchlists" (3) | 7 pass | 7 fail | RISC-57 |
| Smoke `/screening/history`, `/screening/watchlists` | pass | fail | RISC-57 (the layout here may turn them green; they are proved there) |
| Transactions "details link to screening the counterparty" | pass | fail | needs RISC-54 and this card |

Input count 27, differences 27, one group: the area is RISC-15's placeholder, with no "Sanctions & PEP screening" heading, so each spec stops at its first look (for example `getByRole('heading', { name: 'Sanctions & PEP screening', level: 1 })` not found; Customer 360: no heading "Results for “Arash Fernandez”"; transactions: no details dialog, RISC-54's). Log: `.prime/tmp/RISC-56/logs/sbs-new.log` in the programme folder.

### Other repositories

`risc-lab` is the reference (read only), read above. No other repository is in the programme; the shared contract is the in-browser mock API on main, which this card only calls.

### INVEST and slice (`prime:slicing`)

- Independent: yes, needs only what is on main. RISC-57 depends on this card (the layout and the service); the person's link from this card to RISC-57 says so ("second half waits on search"); it is not a `blocks` link (Plan item below, no question needed: the person made the split and its order).
- Negotiable, Estimable, Valuable, Testable: yes; "screen a name, read the hits, record a decision" is one flow a person can try.
- Small: about 480 lines at the 1.6x the earlier page ports grew (315 reference lines), against the 400 the person wrote on the card when they made the split. I keep it as one card: the person already agreed this slice, its parts serve one outcome (a search without its hit list or decision is not something a person accepts), and the alert queue went in at 442. Roadmap of five steps or fewer (below).

### Decisions I took (SA-3)

- Local runs with this machine's Node 24, no container; side-by-side on port 4356 so as not to touch 4317, which the reference app uses.
- The spec file is a scratch copy written from the reference working copy; committed byte-identical in Test design and checked against `risc-lab` then.
- A pure module beside the page and a service of its own, as RISC-16, RISC-29, RISC-36 and RISC-53 did.
- History and watchlists smoke rows are left to RISC-57, even if this card's layout makes them pass, so each card's criteria name only its own page.

### Decisions for Plan (each with my proposed default)

1. Criteria: see Plan below. Default: as proposed there.
2. Known differences until RISC-57: the History and Watchlists tabs, "View all" and the Recent screenings links open placeholders. Default: intended, until RISC-57.
3. Consequence: contained (a page over the in-browser mock back end; its writes stay in the browser). Default: contained.
4. Budget: $40 should cover it (RISC-53, a page of this size, went through on one budget). No raise asked.

## Plan, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Standing answers read (`.prime/answers.yaml` SA-1 to SA-4; Relay: none). SA-2 covers the existing tests. No standing answer covers the criteria, the known differences or the consequence mark, so they are one question with three items.

### Known differences (proposed category for each)

1. The History and Watchlists tabs, "View all" and each Recent screenings link open RISC-57's placeholders (under this card's header and tabs). Proposed: intended, until RISC-57.
2. Not run here: "Screening history" (4) and "Watchlists" (3) tests and their two smoke rows (RISC-57); transactions "details link to screening the counterparty" (needs RISC-54 too). Proposed: outside the agreed inputs, each proved by its own card.

### Proposed criteria (the default of the question)

- AC1 The old app's 14 "Name screening" end-to-end tests (`e2e/screening.spec.ts`, copied byte-identical) pass on the new app; its "Screening history" and "Watchlists" tests stay deferred by title for RISC-57.
- AC2 The old app's `/screening` smoke row (`resilience.spec.ts`), its `/screening` phone-layout test (`mobile.spec.ts`) and Customer 360's "header shortcuts open screening and transactions for this customer" (`customers.spec.ts`) pass unchanged.
- AC3 The page's rules (the decision prompt for each decision, the score band, the example names from the watchlist, the results line, the banner and the "Decision recorded" toast text) give the same results as the old code for the same inputs, shown by unit tests written from the old code.
- AC4 The page sends the old component's requests: search with the trimmed name, country, type, threshold and lists; the decision with its rationale; Recent screenings as history of six; the examples as watchlist of 40 sorted by id; and a failed search shows its error and keeps the form, a failed decision only clears the busy state.
- AC5 Reference gates: `npm run check` (strict TypeScript) and the component style budget (`tests/build/RISC-11-AC7-component-styles.test.mjs`) pass. Lint and coverage threshold: not carried over, the old app has none.
- AC6 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Consequence (proposed): contained, a page over the in-browser mock back end; its writes stay in the browser.

### Checkpoint

- Learned: Assess holds (baseline 2,615 of 2,615 on main `8907ffd`, change map, side-by-side 27 of 27 differ, 17 of them this card's); the slice is the person's split.
- Open: the Plan question (criteria, known differences, consequence). The design and roadmap follow the answer.
- Next step: on the answer, write the `Consequence:` line, a short design and a roadmap of about five tasks (Test design: spec copy, acceptance tests, unit tests from the old code, config lists; service and pure module; layout and search form; results, hit list and decisions; side cards, pipeline green), add the tasks to the card, have the design read fresh, then Test design.
- Waits on: no card.

### Answer (RISC-Q111, sandeep.kumar, 2026-12-21)

All three defaults accepted: the criteria AC1 to AC6 above are the person's, as written; known difference 1 is intended until RISC-57 and 2 is outside the agreed inputs; the consequence mark is contained. Recorded here only; the card's description is the person's and is not edited.

Consequence: contained (a page over the in-browser mock back end; its writes stay in the browser)

### Design

The transaction list's shape (RISC-53), which a reviewer already knows, with one area layout:

- `src/lib/core/services/screening.ts`: `screening = { search(req), history(query), decide(id, decision, comment?), watchlist(query) }`, the old `ScreeningService`'s four requests through `api` (POST `/api/screening/search` with the request as body; GET `/api/screening/history` and `/api/watchlist` with `toQuery(query)`; PATCH `/api/screening/history/<id>` with `{ decision, comment }`). Types from `core/models` (`ScreeningRequest`, `ScreeningRun`, `WatchlistEntry`, `ListQuery`, `Paged`). RISC-57 reuses `history`, `decide`, `watchlist`.
- `src/routes/(app)/screening/screening.ts`, pure, no Svelte, each written from the old lines: `ALL_SOURCES`; `DEFAULT_REQUEST`; `decisionPrompt(run, decision)` (the old `screening-decision.ts`, word for word); `band(score)`; `examples(entries)` (first three individuals and first entity, the old three variants and the filter); `toggleSource`; `canScreen(model)` (trimmed name at least 2, at least one list); `resultsLine(run)` (singular "match", `—` for a top score of 0, `MMM d, HH:mm` through the shared `formatDate`); `bannerKind(run)` (`danger` at 95+, `warning` with hits, else `success`) and `bannerText(run, threshold)`; `decisionToast(run, updated)` (title "Decision recorded", body `<id>: <decision with the first _ as a space>`).
- `src/routes/(app)/screening/+layout.svelte`: PageHeader "Sanctions & PEP screening" with the old subtitle; `nav.tabs` "Screening sections" with Screen a name (active only on exactly `/screening`), Screening history, Watchlists (active on their prefix), each with the old icon; then the child. No `<title>`: each child keeps its own (RISC-15's titles hold). `/screening/foo` still falls to `(app)/[...rest]`, outside this layout (RISC-15's routes test).
- `src/routes/(app)/screening/HitList.svelte`: the old hit list, `hits` prop, local `open = -1`, `aria-expanded`, the record `dl` (Date of birth only when set), styles from `app.css` (no component styles, so the 4 kB budget is not touched).
- `src/routes/(app)/screening/+page.svelte`: `<title>Screening · RiskGuard</title>`; `$state` model, run, running, deciding, error, recent, examples, submitted. On mount: read `name` and `country` from the URL once and screen when `name` is set (the old snapshot, not a live subscription); load recent (`history({ pageSize: 6 })`, `[]` on failure); load examples (`watchlist({ pageSize: 40, sort: 'id', dir: 'asc' })`). `screen()`: guard `canScreen`, else mark submitted and stop; then `search({ ...model, name: trimmed })`, error through `errorMessage`. `decide()`: `confirm.ask(decisionPrompt(...))`, on confirm `decide(run.id, decision, comment)`; failure clears `deciding` only; success updates the badge, toasts, reloads recent. `reset()`: the old defaults, all lists, no run, no error, submitted false. Markup is the old template's on the shared components (Icon, Skeleton, EmptyState, Badge, `statusLabel`, `flag`, `relativeTime`, `autofocus`). Countries from `referenceData.countries()`.
- `playwright.pages.config.ts`: a list `screeningSearchSpecs` (AC1's 14 titles, the `/screening` smoke and phone rows, the Customer 360 "header shortcuts" row) and projects of this card's own (desktop: `screening.spec.ts`, `resilience.spec.ts`, `customers.spec.ts`; phone: `ref-mobile.spec.ts`), each with that list as its grep. `playwright.config.ts`: desktop `testIgnore` gets `'**/screening.spec.ts'`. The `deferredSpecs` line for the `/screening` phone row and `playwright.profile.config.ts`'s "header shortcuts" exclusion stay as they are (earlier cards' acceptance tests pin those lists); the rows run in this card's projects instead.
- `e2e/screening.spec.ts`: the reference's, byte-identical (blob hash checked).

Size: service about 20, module about 90, layout about 25, hit list about 45, page about 220, config about 25 lines: about 425 with tests excluded.

### Roadmap (tasks, also on the card)

1. Test design: `e2e/screening.spec.ts` copied; config list and projects; acceptance tests `tests/acceptance/RISC-56-AC1..AC6-*.test.mjs` (spec byte-identical, the 14 titles selected and the 7 deferred not; the smoke, phone and Customer 360 rows selected; AC3 and AC4 unit specs exist and name their criterion; check and style steps in the pipeline; no existing test changed); `src/acceptance/risc-56/AC3-screening-rules.spec.ts` (the port against the old lines) and `AC4-page-requests.svelte.spec.ts` (the page's requests, bodies and failure handling, spies on `api`; finding 1); committed and pushed failing; draft pull request.
2. Service `screening.ts` and rules module `screening.ts` until the AC3 and AC4 unit tests pass.
3. Area layout and the search form (input, chips, selects, threshold, list toggles, reset, deep link).
4. Results card, hit list, banner and the decision bar with its confirm and toast; Recent screenings and How scores work.
5. Sensitivity check; full pipeline green on the last commit; tick each task with its proof; pull request ready.

### Fresh read of the design

No specialists in this run's brief, so no fresh reader could be started; I read the design again myself against AC1 to AC6 in a later turn (findings below).

Findings (each resolved in the design or the roadmap):

1. AC4 says "the page sends", so stubbing `api` under the service alone would not show it (RISC-48's blind review found exactly that gap). Resolved: task 1's AC4 test is a page test, `src/acceptance/risc-56/AC4-page-requests.svelte.spec.ts` (Vitest browser, `+page.svelte` rendered, spies on RISC-11's `api` calling through to the mock back end, as RISC-48's `AC2-page-requests`): the trimmed name and the rest of the request; the PATCH body with the rationale; `history` with `pageSize: 6`; `watchlist` with `pageSize: 40, sort: 'id', dir: 'asc'`; a failed search shows its message and keeps the name; a failed decision clears the busy state with no toast; a cancelled confirm sends nothing.
2. The `/screening` phone row sits in `deferredSpecs` of `playwright.config.ts`, and Customer 360's "header shortcuts" in `playwright.profile.config.ts`'s exclusions; earlier cards' acceptance tests pin both lists. Resolved: both stay; the rows run in this card's projects (as RISC-53 finding 2). Test design runs all of `tests/acceptance` after the config change to prove no pinned list moved.
3. A layout at `screening/+layout.svelte` must not set a `<title>`, or the history and watchlists placeholders lose "Screening history · RiskGuard" and "Watchlists · RiskGuard" (RISC-15's routes test). Resolved in the design: no title in the layout. `/screening/foo` is matched by `(app)/[...rest]`, not under the layout, so "Page not found" holds.
4. RISC-15's shell test needs `/screening` titled "Screening · RiskGuard" and `main#main` not empty: the page sets that title. The placeholder text "Screening arrives with its own card" goes; no existing test reads it (grep of `e2e/` and `tests/`).
5. The deep link reads the URL once on mount, as the old `snapshot` did, so Customer 360's "Screen" and the alert detail's screen link run one search; a later in-page change of `?name=` does not re-screen (same as the old). Not a known difference.
6. The results line uses the old `date: 'MMM d, HH:mm'` in UTC (the specs run with `timezoneId: 'UTC'`); `formatDate` is the shared formatter RISC-53 used for the same pattern; AC3's test pins the text for fixed dates.
7. AC5: the new page and components carry no `<style>`, so the 4 kB budget test passes unchanged; `npm run check` covers the new files. AC6: AC5-style "no existing test changed" check against main's tip, as RISC-53's.

### Checkpoint (Plan)

- Done: criteria agreed (RISC-Q111), consequence contained, design and roadmap above, tasks on the card, design re-read.
- Next: Test design, task 1.
- Waits on: no card.

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Main moved on (RISC-54 merged, `738653a`); merged into this branch after the first test commit (`de7314b`), with RISC-54's `transactionDetailSpecs` and project kept beside this card's.

| Criterion | Test | How it is shown |
|---|---|---|
| AC1 | `tests/acceptance/RISC-56-AC1-screening-search-specs.test.mjs` (5): `e2e/screening.spec.ts` blob `d5d55df9…` (`git rev-parse cba2465:e2e/screening.spec.ts` in risc-lab); `screeningSearchSpecs` selects the 14, none of the 7 history and watchlist specs; project `screening-desktop` only; no other list or run takes them; main run ignores the file | file checks pass; the 14 e2e specs run in the pipeline's E2E step |
| AC2 | `tests/acceptance/RISC-56-AC2-smoke-phone-customer-specs.test.mjs` (3): resilience, phone and customers specs byte-identical; exactly the `/screening` smoke, phone and Customer 360 "header shortcuts" rows; desktop and phone projects | file checks pass; the three rows run in the E2E step |
| AC3 | `src/acceptance/risc-56/AC3-screening-rules.spec.ts` (7, Vitest server): the port against the old lines (decision prompt x 6 queries x 4 decisions, band over 16 scores and every seeded hit, examples over 8 watchlists incl. the seed's first 40 by id, toggle, guard and name error over 10 names x 4 list sets, results line, banner kind and texts over the 25 seeded runs and hand cases x 3 thresholds, toast) | Unit step |
| AC4 | `src/acceptance/risc-56/AC4-page-requests.svelte.spec.ts` (7, Chromium): the page rendered, spies on `api`: the two loads on open, the search body (trimmed), the deep link, nothing sent under 2 characters or with no list, the PATCH with rationale, toast and reload, cancel sends nothing, failed search, failed decision | Unit step |
| AC5 | `tests/acceptance/RISC-56-AC5-reference-gates.test.mjs` (3): strict `tsconfig.json` and `src/lib/core/tsconfig.json` in `npm run check`, the 4 kB style test over `src/`, both pipeline steps | gate; the pipeline's Check and Build output steps |
| AC6 | `tests/acceptance/RISC-56-AC6-tests-unchanged.test.mjs` (2): no test file changed or removed against main's tip; card tests named `AC<n> ` | Acceptance step |

Red: pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50814627577 on `70e4173`: Acceptance, Check, Type check e2e, Build, Build output pass; Unit fails with exactly the 14 AC3 and AC4 tests (2,258 others pass), each "screening.ts is missing" or "timed out waiting for the search form (RISC-56 is not built yet)". Local: 167 of 167 acceptance checks pass, `npm run check` 0 errors.

Gaps: (1) the pipeline stops at Unit, so its E2E step is skipped; the 17 e2e rows were not rerun on `70e4173` (the page is unchanged from main, where Assess's side-by-side showed all 17 fail on the placeholder). (2) Whether AC3 and AC4 can pass is shown in Build, task 2: no scratch module was written this stage (context budget).

Sensitivity check for Build: in a copy, (a) make `commentRequired` true for Escalate (AC3 prompt and e2e "escalating does not require a rationale" must fail), (b) drop `.trim()` from the search body (AC4 must fail), (c) leave `aria-expanded` off the hit row (AC1 "expanding a hit" must fail).

Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/25, linked from the card.

Decisions (SA-3): AC3 reads the seed through `import.meta.glob`, since a static import puts RISC-8's unchanged core under svelte-check's `verbatimModuleSyntax` rule; AC5 also checks `src/lib/core/tsconfig.json`, because the service lives under `src/lib/core`, which the root tsconfig leaves to that file. Running the acceptance tests left the shared repository shallow (an `AC… no existing test is changed` check's `git fetch --depth=1`); undone each time with `git fetch --unshallow` (risk note on the card).

### Checkpoint (Test design done)

- Learned: tests red for the missing page only; every earlier card's acceptance test passes with the new projects.
- Decisions: two pages-run projects of this card's own; `screening.spec.ts` ignored by the main run; `deferredSpecs` and the profile exclusions unchanged.
- Open: tasks 2 to 5 (Build).
- Next step: Build, task 2 (`src/lib/core/services/screening.ts`, `src/routes/(app)/screening/screening.ts` to the AC3 contract), then layout, page and hit list per the design; run node --test with an absolute glob (`npm --prefix` runs it in the person's checkout); after any acceptance run, `git rev-parse --is-shallow-repository` and unshallow.
- Stopped because the context passed half its budget during Test design.
- Waits on: no card.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Built per the design in one commit, `2a9ee5b`: `src/lib/core/services/screening.ts` (the four old calls), `src/routes/(app)/screening/screening.ts` (the rules, the old lines), `+layout.svelte` (header and section tabs, no title), `HitList.svelte`, `+page.svelte` (the old template on the shared components, no `<style>`). No test file changed: the build commit touches only those five files.

| Criterion | Proof on `2a9ee5b` |
|---|---|
| AC1 | Pipeline https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50818378861, E2E step: the 14 "Name screening" specs pass in `screening-desktop`; acceptance file checks pass |
| AC2 | Same run: `/screening` smoke, phone row and Customer 360 "header shortcuts" pass (17 rows of this card's two projects, all passed) |
| AC3 | Same run, Unit step (2,272 of 2,272); locally 7 of 7 |
| AC4 | Same run, Unit step; locally 7 of 7 |
| AC5 | Same run: Check (svelte-check 0 errors, core tsc) and Build output steps pass |
| AC6 | Same run: acceptance 167 of 167, build output 2, unit 2,272, e2e 116 + 80 + 16 + 19 + 15, none failed (2,687 in all; 2,615 before) |

Sensitivity check (the three mutants planned in Test design, in the worktree, built and served on 4356, then undone with `git restore`; logs `.prime/tmp/RISC-56/logs/sens-*.log` in the programme folder): (a) Escalate requires a rationale: AC3 "decision prompt" fails and e2e "escalating does not require a rationale" fails; (b) search body name not trimmed: AC4 "Screen posts the trimmed name" fails; (c) no `aria-expanded` on the hit row: e2e "expanding a hit" and "an exact listed name is a strong match" fail. Each mutant was caught; the other 12 unit and 13 e2e tests stayed green.

Decisions (SA-3): selects and the name field use `bind:value` (threshold a number, as Angular's range accessor gave); the search body is `$state.snapshot` of the model so no reactive proxy is sent; the examples are keyed by position (two chips may read the same). Local e2e runs used a scratch config (not committed) pointing at a preview on 4356, since 4317 is the reference app's. The acceptance run made the shared repository shallow again; undone with `git fetch --unshallow`.

Gaps: none against AC1 to AC6. Known differences agreed in RISC-Q111 stand (History, Watchlists, View all and the recent links open RISC-57's placeholders, now under this card's header and tabs).


## Verify, Verify (Tess), 2026-12-21

Verdict: sent back to Build (Ready to build). Checked main `738653a` against head `792fbab`, source-blind: I read the criteria through the tracker filter, the tests, the build files and the old app; of the change I saw only the single lines a grep showed me to place mutants. No `Note:` line in the brief.

### Exit criteria
- Every criterion's test passed in the pipeline on the latest commit: holds. Green run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50820146712 on `792fbab` (unit 2272/2272, e2e pages run 80 passed with screening-desktop 16 and screening-phone 1).
- Red run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50815495844 on `d6726ec` (same test files as head): AC3 7/7 and AC4 7/7 fail; the e2e step was not reached.

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 old Name screening specs | e2e/screening.spec.ts (14, byte-identical to risc-lab cba2465), tests/acceptance/RISC-56-AC1-* | 50820146712 | pass |
| AC2 smoke, phone, Customer 360 rows | resilience, ref-mobile, customers specs (byte-identical), RISC-56-AC2-* | 50820146712 | pass |
| AC3 rules equal the old code | src/acceptance/risc-56/AC3-screening-rules.spec.ts (7); its "old" functions match cba2465 source | 50820146712 | pass |
| AC4 requests and failures equal the old | src/acceptance/risc-56/AC4-page-requests.svelte.spec.ts (7) | 50820146712 | pass, but blind to a stuck busy state (below) |
| AC5 type check and style budget | RISC-56-AC5-*, Check and Build output steps | 50820146712 | pass |
| AC6 existing tests unchanged, pipeline green | RISC-56-AC6-* | 50820146712 | pass |

### Side-by-side
Old app (risc-lab `cba2465`, built here on Node 24 rather than its Node 18) against head, both served statically, driven by my own Playwright script with a fixed clock (2026-12-01T09:30Z), UTC, en-US, 1440x900. Inputs: the open page, the 4 example chips, 16 names (incl. empty, blanks, one letter, padded, accents-free upper case, entity names) x 11 form settings (threshold 70, 85, 95, 100; OFAC only, PEP only, no list; individuals; entities; country IR; RU with three lists at 75), 4 decision paths (clear with rationale, escalate without, confirm with, cancel), 6 deep links, Reset after changing every field, a failed search. Compared 10,589 values: page text (runs of whitespace collapsed, the one normalisation), banner classes, score bands, the expanded hit record, input values and the run stored in the mock database. 1 difference:
- With the mock back end failing, opening /screening makes the old app log an uncaught error to the console (its watchlist load has no error handler); the new logs nothing. Nothing on screen differs. Direction: different (quieter). Source: the change. Reach: console only. No answer accepts it; proposed category: intended. Asked of the person.

### Sensitivity (my own mutants)
Killed: score band 90 to 91 (AC3), name not trimmed when posted (AC4), Recent screenings pageSize 6 to 5 (AC4), PATCH without the rationale (AC4), deep link ignores country (AC4), first example not reversed (AC3). Undoing the change: the red run.
Survived every card test (14 unit, 17 e2e), each a finding:
1. Drop `deciding = false` after a decision: after a failed decision the No match, Escalate and Confirm true match buttons stay disabled for good. AC4 names this ("a failed decision only clears the busy state") but its test reads `!disabled` before the decision has started. A probe that holds the PATCH, waits for the buttons to go disabled, then fails it and expects them enabled, passes on head and kills the mutant.
2. Cleared banner given 85 instead of the chosen threshold: no test notices; the old says "No matches above 70%" at 70.
3. Reset keeps party type, country, threshold and lists: no test notices; the old resets all of them.

### For the builder
Make AC4's failed-decision test wait for the busy state before the failure; add tests for the cleared banner at a non-default threshold and for Reset restoring type, country, threshold and every list. The page itself matched the old over the sweep.

## Build (after Verify's send-back), the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Verify found no difference on screen but three faults no card test saw. The page already behaves as the old one; the gap was in the tests, so this round adds tests only (commit `3dcb499`, `src/acceptance/risc-56/AC4-page-requests.svelte.spec.ts`), no source change. The seven earlier AC4 tests are unchanged; three are added after them:

| Verify's finding | New test (AC4) | Mutant, in the worktree, then `git restore` | Result |
|---|---|---|---|
| 1. failed decision leaves buttons disabled | "a failed decision re-enables the decision buttons it disabled while in flight": holds the PATCH, waits for all three buttons disabled, fails it, expects all three enabled | `deciding = false` dropped | killed (log `logs/sens2-busy.log`) |
| 2. cleared banner ignores the threshold | "a search with no hits says it cleared above the chosen threshold": threshold 70, a name with no hits, banner reads "No matches above 70%." | `bannerTexts(run, 85)` | killed (`logs/sens2-banner.log`) |
| 3. Reset keeps type, country, threshold, lists | "Reset form restores the name, party type, country, threshold and every list" | Reset clears only the name | killed (`logs/sens2-reset.log`) |

Logs are in `.prime/tmp/RISC-56/` in the programme folder. Locally on `3dcb499`: AC4 10 of 10, `npm run check` 0 errors. Each mutant failed exactly its own new test and left the other nine green.

Verify's console-only difference (old logs an uncaught error when the watchlist load fails as the page opens; new logs nothing): the person answered RISC-Q113, intended. Nothing to change.

Decision (SA-3): added the tests beside the existing ones rather than editing the old failed-decision test, so every acceptance test written in Test design stays unchanged.

## Verify, Verify (Tess, verifier 1 of 1), 2026-12-21

Verdict: every criterion holds. Checked main `738653a` against the pull request head `1e6ccac` (PR #25), source-blind: criteria from the card's description and the person's answers (RISC-Q111 defaults; the console-log difference accepted as intended). No `Note:` line was in the brief. Evidence and scripts: `.prime/tmp/RISC-56/verifier-1/v2-*` (scratch, not committed).

### Criteria

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 old Name screening tests | `tests/acceptance/RISC-56-AC1-*.test.mjs` (5) and the fourteen "Name screening" specs of `e2e/screening.spec.ts`, project `screening-desktop` | [pipeline on 1e6ccac](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50831058227) | pass (E2E step: 14 of 14) |
| AC2 /screening smoke, phone row, Customer 360 Screen | `tests/acceptance/RISC-56-AC2-*.test.mjs` (3); resilience `/screening`, ref-mobile `/screening`, customers "header shortcuts…" | same run | pass (3 of 3) |
| AC3 rules equal the old code | `src/acceptance/risc-56/AC3-screening-rules.spec.ts` (7) | same run, Unit tests | pass 7 of 7 |
| AC4 requests and failures equal the old | `src/acceptance/risc-56/AC4-page-requests.svelte.spec.ts` (10) | same run, Unit tests | pass 10 of 10 |
| AC5 type check and style budget | `tests/acceptance/RISC-56-AC5-*.test.mjs` (3); Check step (svelte-check 0 errors, 0 warnings); Build output step | same run | pass |
| AC6 existing tests unchanged, pipeline green | `tests/acceptance/RISC-56-AC6-*.test.mjs` (2); every step of the run | same run | pass; my own `git diff --name-status main HEAD` over the test paths shows additions only |

Red run: [run 50815495844 on d6726ec](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50815495844), AC3 7 of 7 and AC4 7 of 7 failing before the build (the unit step stops the run, so the e2e rows did not run there). For AC1 and AC2 I ran the seventeen e2e rows against a build of main myself: 17 of 17 fail (no screening page). The three AC4 tests added after the earlier send-back have no pipeline red; my mutants M3, M8, M13 and M14 below show each fails when its behaviour is broken.

Instrument: the four reference spec files are byte-identical to risc-lab `cba2465` (git blob hashes compared by my own `git rev-parse`). The same seventeen rows pass against the old app built from `cba2465` (17 of 17), so the specs measure the old behaviour.

### Side by side (old app `cba2465` against head `1e6ccac`, both built and served from fresh clones, Chromium)

- Inputs: 27 scenarios, 284 recorded steps: 9 deep links (name, country, blank, one letter, padded, unknown country, extra parameters); 21 names (case, order, padding, tabs, one letter, blanks, accents, apostrophe, markup, 300 characters, digits); thresholds 70 to 100 by three names; each party type; four countries; each list alone and none; expand and collapse every hit; Reset after changing every field; the four example chips; six decision paths (each decision, confirm and cancel, with and without rationale); back end down from the start; countries API offline; 1 s latency (in-flight states); every one of the 180 watchlist names, enumerated from the app's own store. Plus 10 fault steps (a search failing after a good one, each decision failing then retried, a failure after a decision) at 0 ms and 300 ms latency.
- Environments: en-US in UTC (full set) and ar-EG in Asia/Kathmandu (103 steps, no watchlist sweep).
- Compared per step: the page's main text, form values, list toggle states, disabled buttons, toasts, dialogs, expanded hits, address, title and console errors.
- Mask: one, the clock time in the results line (`[A-Z][a-z]{2} \d{1,2}, \d\d:\d\d`), because the two apps ran minutes apart; both show the same zone (UTC 15:3x, Kathmandu 21:2x) and Latin digits in ar-EG.
- Result: every step equal except (1) back end down at open: the old logs an uncaught console error, the new logs nothing (2 steps, both environments), the difference the person accepted as intended; (2) one step of the 1 s latency run, where Recent screenings had reloaded in the old and not yet in the new at the instant of capture. A timeline at 400 ms steps (`v2-scripts/timeline.mjs`) shows both reload it at the same moment (about 2.1 s after Screen) and disable and re-enable the decision buttons at the same moments: a race of my capture, not a difference.

### Sensitivity (my own mutants, each undone after its run)

Unit tests (`npm run test:unit -- src/acceptance/risc-56`), all KILLED:
M1 strong band `>= 95` to `> 95` (AC3 band); M2 possible band 90 to 89 (AC3 band); M3 cleared banner fixed at 85 (AC3 banner, AC4 chosen threshold); M4 screen guard ignores no list (AC3 guard, AC4 sends nothing); M5 name minlength 2 to 1 (AC3); M6 name not trimmed (AC4 posts trimmed); M7 rationale dropped from the decision (AC4 PATCH); M8 decision buttons never disabled (AC4 in-flight); M9 Recent screenings page size 6 to 5 (AC4 on open, AC4 reload); M10 success toast removed (AC4 PATCH); M11 PATCH body without comment (AC4 PATCH); M12 danger banner at 96 (AC3 banner); M13 busy state not cleared after a failed decision (AC4 re-enables); M14 Reset keeps the threshold (AC4 Reset).
End to end: M15 hit record label "List entry ID" changed, built and served: KILLED by "Name screening expanding a hit shows the list record" (1 of 17 failed). Undoing the whole change (main's build): 17 of 17 e2e rows fail.

### Gaps and notes

- Not covered by any criterion and left as agreed: History, Watchlists, View all and the recent-screening links open placeholders until RISC-57.
- The pull request shows "blocked" for merge only for the repository's review rule; it is mergeable.
