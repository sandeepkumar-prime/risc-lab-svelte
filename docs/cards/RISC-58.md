# RISC-58 SAR: filings list

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-21

### In one paragraph

Everything the old SAR filings list stands on is already on main: the mock back end's `GET /api/sars` (status, jurisdiction, text search, sort, paging), the `/sar` role guard for investigator, compliance officer and admin (RISC-15, `src/routes/(app)/sar/+layout.ts`), the sidebar link, the SAR badge colours and labels, the `.status-strip` styles in `app.css`, and the shared PageHeader, Pagination, SortHeader, EmptyState, ErrorState, Skeleton and formatters. Missing: `list` on the client SAR service, a pure module with the old filter rules, and the page itself, which is still RISC-15's placeholder. The side-by-side finds the 6 tests of this slice fail on main for one reason (no page), and the 5 role-guard and sidebar tests already pass.

Change readiness (`prime:change-readiness`, `--intent` with `--files`): **proceed with review**. Not "proceed" because there is no codebase assessment for `risc-lab-svelte`, the head is not built yet and no mutation canary was measured. Its "no CI gate" is a false alarm: `.github/workflows/ci.yml` runs on every pull request (run 50841017543 below). Card: `~/.readiness/risc-lab-svelte/changes/Port-the-old-SAR-filings-list-page-t-2026-12-21.md` on the runner's machine; log `.prime/tmp/RISC-58/logs/change-readiness.log` in the programme folder.

### Where the application sits

- New app: `risc-lab-svelte`, repository root; worktree `.prime/tmp/RISC-58/work` in the programme folder, branch `card/RISC-58` from origin main `45f1cde` (pushed, linked from the card).
- Reference (read only): `risc-lab` at `cba2465`: `src/app/features/sar/sar-list.component.ts` (164 lines, template inline), `sar.module.ts` (routes `''` and `':id'`); `SarService.list` in `core/services/compliance.service.ts`; `SAR_STATUS_LABEL` in `core/utils/workflow.ts`. The old app has no unit spec for the list component; its proof is `e2e/sar.spec.ts` "SAR register" (4 tests) and the `/sar` smoke and phone rows.

### Baseline (before the change)

Main `45f1cde`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50841017543 (success): acceptance checks 167 of 167, build output 2 of 2, unit 2,275 of 2,275 in 118 files, e2e 116 (main config) + 80 (page specs) + 16 (onboarding) + 19 (alert detail) + 15 (profile), none failed. **2,690 of 2,690 pass.** Log: `.prime/tmp/RISC-58/logs/main-ci.log` in the programme folder. Local `npm ci` and `npm run build` on this machine (Linux, Node 24.22.1) also pass.

### Commands (the new app's own)

`npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (five Playwright configs; builds and previews on 4317 itself, or `BASE_URL`). Pipeline: `.github/workflows/ci.yml`. Already in `.prime/facts.md`.

### Change map

- Lands in:
  - `src/lib/core/services/sars.ts`: add `list(query, signal?)`, the old `SarService.list` (`GET /api/sars` with `toQuery`), as `cases.list` (RISC-51).
  - `src/routes/(app)/sar/sar-list.ts` (new, pure): `SarFilters`, `DEFAULTS` (q, status, jurisdiction empty; sort `updatedAt`, dir `desc`, page 1, pageSize 20), `JURISDICTIONS` (the four, in the old order), `SAR_STATUSES` (the keys of `SAR_STATUS_LABEL`, in order), `parseFilters` (the old `parse`: page and pageSize as numbers or default, dir `asc` else `desc`), `filtersToSearch` (the old `update`: back to page 1 unless set, defaults left out, Angular's query encoding as RISC-51), `countByStatus` (the old reduce), `toggleStatus`.
  - `src/routes/(app)/sar/+page.svelte` (placeholder now): `<title>SAR filings · RiskGuard</title>`; PageHeader "SAR filings" with the old subtitle and the link "Cases awaiting SAR decision" to `/cases?status=pending_review,escalated`; the status strip (five buttons, badge and count, `–` until counts load, active state, click toggles the status); toolbar form (search box "Search SARs" with its placeholder, submit and `search` event; Jurisdiction select with "All jurisdictions"; Clear when any filter is set); error state with retry; skeleton (8 rows) while the first load runs; empty state "No SARs match"; table (SAR id link and case id, subject and typologies or "No typology selected", status badge and reference, jurisdiction, amount as money, prepared by and "Reviewed by", updated as relative time; sortable SAR, Subject, Status, Amount, Updated; the row opens `/sar/<id>`); Pagination.
  - `playwright.pages.config.ts`: this card's titles in a list and projects of its own (as RISC-53 and RISC-56 did); `playwright.config.ts`: desktop `testIgnore` gets `**/sar.spec.ts`.
  - `e2e/sar.spec.ts`: the reference's file copied byte-identical (not on the target yet).
- Uses, on main: `api` and `errorMessage` (RISC-11), `toQuery`, PageHeader, Pagination, SortHeader, EmptyState, ErrorState, Skeleton, Badge, Icon, `money`/`relativeTime` formatters, `SAR_STATUS_LABEL`.
- Entry points: the sidebar link "SAR filings"; the dashboard's SAR figures (RISC-55, in review); a bookmark or a deep link with the filters in the query string. The role guard sends an analyst to the dashboard with an explanation (RISC-15, already passing).
- What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. The page only reads: on load one count request (`pageSize: 1000`) and one list request per filter change; a newer list request supersedes an older one (the old `switchMap`). On failure of the list it shows the error state with Retry and keeps the filters; a failed count request leaves the strip at `–` (the old code had no handler for it). A rejected token sends the person to `/login?expired=1` (RISC-11). Nothing is written.

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The reference's `e2e/sar.spec.ts` (scratch copy `e2e/sbs-sar.spec.ts`, not committed), the `/sar` smoke row, the `/sar` phone row and the shell's role-guard and sidebar tests that name `/sar`, run against the new app's main build (`45f1cde`, local Node 24, `vite preview` on 4358, retries 0, scratch config `sbs-risc58.config.ts` in the worktree, not committed). The reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all pass.

| Spec | Reference `cba2465` | New app `45f1cde` | Whose |
|---|---|---|---|
| "SAR register" (4) | 4 pass | 4 fail | this card |
| Smoke `/sar` | pass | fail | this card |
| Phone "/sar has no horizontal page scroll" | pass | fail | this card |
| Role-based navigation: four personas' sidebar links, analyst deep-linking to `/sar` | 5 pass | 5 pass | already on main (RISC-15) |
| "SAR drafting" (6), "four-eyes review and filing" (5), smoke and phone `/sar/SAR-00501` | pass | fail | RISC-59 (the editor) |

Input count 11 run, differences 6, one group: the page is RISC-15's placeholder with no "SAR filings" heading, so each spec stops at its first look (`getByRole('heading', { name: 'SAR filings', level: 1 })` not found). Log: `.prime/tmp/RISC-58/logs/sbs-main.log` in the programme folder.

### Other repositories

`risc-lab` is the reference (read only), read above. No other repository is in the programme; the shared contract is the in-browser mock API on main, which this card only calls.

### INVEST and slice (`prime:slicing`)

- Independent: yes, needs only what is on main. RISC-59 (the editor) waits on this card by the person's split link; nothing here waits on another card.
- Valuable and testable: "see every SAR by state, filter, search and open one" is one thing a person can try.
- Small: about 164 reference lines; at the 1.6x earlier ports grew, about 260 lines of source and config, under the 400 limit. Roadmap of five steps or fewer. One card.

### Decisions I took (SA-3)

- Local runs with this machine's Node 24, no container; side-by-side on port 4358 so as not to touch 4317.
- A pure module beside the page and `list` on the existing service, as RISC-51 and RISC-53 did.
- The `/sar/SAR-00501` rows and the editor tests stay deferred for RISC-59, even though the row link of this page leads there.

### Decisions for Plan (each with my proposed default)

1. Criteria: see Plan. Default: as proposed there.
2. Known difference until RISC-59: a row or its SAR link opens the editor's placeholder. Default: intended, until RISC-59.
3. Consequence: contained (a read-only page over the in-browser mock back end). Default: contained.
4. Budget: $40 covers it (RISC-51, a page of this size, went through on one budget). No raise asked.

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-21

Standing answers read (`.prime/answers.yaml` SA-1 to SA-4; Relay: none). SA-2 covers the existing tests. No standing answer covers the criteria, the known difference or the consequence mark, so they are one question with three items.

### Known differences (proposed category for each)

1. A row, or its SAR link, opens RISC-59's placeholder at `/sar/<id>`. Proposed: intended, until RISC-59.
2. Not run here: "SAR drafting" (6), "SAR four-eyes review and filing" (5) and the `/sar/SAR-00501` smoke and phone rows. Proposed: outside the agreed inputs, proved by RISC-59.

### Proposed criteria (the default of the question)

- AC1 The old app's 4 "SAR register" end-to-end tests (`e2e/sar.spec.ts`, copied byte-identical) pass on the new app; its drafting and four-eyes tests stay deferred by title for RISC-59.
- AC2 The old app's `/sar` smoke row (`resilience.spec.ts`) and `/sar` phone-layout test (`mobile.spec.ts`) pass unchanged, and the role guard still lets in only investigator, compliance officer and admin (the shell's role tests keep passing).
- AC3 The page's rules (reading the filters from the address, writing them back with defaults left out and the page reset, the status counts, the status toggle) give the same results as the old code for the same inputs, shown by unit tests written from the old code.
- AC4 The page sends the old component's requests: one count request of 1000, and one list request per filter change with the filters as the address has them; a failed list shows its error with Retry and keeps the filters; Clear empties every filter.
- AC5 Reference gates: `npm run check` (strict TypeScript) and the component style budget pass. Lint and coverage threshold: not carried over, the old app has none.
- AC6 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Consequence (proposed): contained, a read-only page over the in-browser mock back end.

### Checkpoint

- Learned: Assess holds (baseline 2,690 of 2,690 on main `45f1cde`, change map, side-by-side 6 of 11 differ, all this card's); the slice is the person's split.
- Decided: the shape of RISC-51's case list (service call, pure module, page, own Playwright projects).
- Open: the Plan question (criteria, known differences, consequence). Design and roadmap follow the answer.
- Next step: on the answer, write the `Consequence:` line, a short design and a roadmap of about five tasks (Test design: spec copy, config list and projects, acceptance tests AC1 to AC6, unit tests from the old code; service `list` and pure module; page; sensitivity check and pipeline green), add the tasks to the card, have the design read fresh, then Test design.
- Waits on: no card.

### The person's answer (RISC-Q117, rajat.manik, 2026-12-21 18:36, all defaults)

1. Criteria: AC1 to AC6 as proposed above. They are the person's criteria from here on; this file does not restate them.
2. Known difference 1 (a row opens RISC-59's placeholder): intended, until RISC-59. Known difference 2 (the editor's tests and `/sar/SAR-00501` rows not run here): outside this card, proved by RISC-59.
3. Consequence: contained.

Consequence: contained (a read-only page over the in-browser mock back end; no data written, no auth or money logic changed)

### Design

The shape of RISC-51's case list, smaller (no board view, no assignee list, no "new" button):

- **Service.** `sars.list(query: ListQuery, signal?: AbortSignal)` in `src/lib/core/services/sars.ts`: `api.get<Paged<Sar>>('/api/sars' + toQuery(query), { signal })`, as `cases.list`. Nothing else in the service changes.
- **Pure module** `src/routes/(app)/sar/sar-list.ts`, no Svelte, no `$app` import: `SarFilters`, `DEFAULTS`, `JURISDICTIONS`, `SAR_STATUSES` (`Object.keys(SAR_STATUS_LABEL)`, in order), `parseFilters(p)` (the old `parse`), `filtersToSearch(filters, patch)` (the old `update`: `{...filters, page: 1, ...patch}`, keys equal to the default left out, in the DEFAULTS key order, encoded as RISC-51's `filtersToSearch` encodes), `clearSearch()` (empty string: the old `clear` drops every key, pageSize and sort included), `countByStatus(items)` (the old reduce: only statuses present get a key), `toggleStatus(current, s)` (`current === s ? '' : s`), `listQuery(f)` (the filters as the old `sars.list(f)` sends them). Every function here is a straight port, line for line, of the code quoted in Assess.
- **Page** `src/routes/(app)/sar/+page.svelte` replaces the placeholder. It reads `page.url` from `$app/state`; an `$effect` on the search string (plus a `refresh` counter for Retry) sets `filters`, `loading = true`, `error = ''`, aborts the previous request's `AbortController` and starts `sars.list(listQuery(f), signal)`; a stale answer or failure is dropped (the old `switchMap`). On mount, one `sars.list({ pageSize: 1000 })` fills `counts`; its failure is ignored and the strip keeps `–` (the old code subscribed with no error handler). Filter changes call `goto('?' + filtersToSearch(...), { keepFocus: true, noScroll: true })`; `goto` with the same path keeps the page component, so the table stays while the next page loads (`is-loading`). The markup follows the old template element for element and class for class (so `app.css`'s `.status-strip`, `.table--clickable`, `hide-md`, `hide-sm` apply unchanged), with the shared components already on main. The row click opens `/sar/<id>`; the id link stops propagation.
- **Tests' place.** `e2e/sar.spec.ts` copied byte-identical from the reference. `playwright.pages.config.ts` lists the 4 "SAR register" titles and adds this card's desktop and phone projects with a `grep` on them (as RISC-53 and RISC-56); `playwright.config.ts` desktop `testIgnore` gains `**/sar.spec.ts`, so the deferred editor tests do not run in the main config. The `/sar` smoke and phone rows join the pages config's list the way RISC-51 added `/cases`.
- **Unit tests** `src/routes/(app)/sar/sar-list.spec.ts` (AC3, the pure module, cases taken from the old code's branches) and `page.svelte.spec.ts` (AC4, browser mode with a stubbed `sars` service and RISC-51's `page-state` stand-in pattern: count request of 1000 once, one list request per address change with the address's filters, a newer request aborts the older, failure shows ErrorState and Retry reloads with the same filters, Clear navigates to an empty query).
- **Acceptance tests** `tests/acceptance/RISC-58-AC<n>-*.test.mjs`, one per criterion, as the earlier cards: AC1 the spec file is byte-identical to the reference's and its 4 register titles are in the pages config; AC2 smoke and phone rows listed and the role tests unchanged; AC3 and AC4 the unit spec files exist and name each rule; AC5 `npm run check` and the style budget test; AC6 no existing test file changed against main (SA-2).

Decisions I took (SA-3): `AbortController` rather than a request counter, as `cases.list` already takes a signal; the counts request is not aborted or retried (the old one was neither); no new shared component.

### Roadmap (also the card's tasks)

1. Test design: copy `e2e/sar.spec.ts`; Playwright config lists and projects; acceptance tests AC1 to AC6; unit specs for AC3 and AC4 written from the old code. Commit before any build; draft pull request; pipeline red on the new tests.
2. Service `sars.list` and the pure module `sar-list.ts`: AC3 unit tests green.
3. The page `+page.svelte`: AC1, AC2 and AC4 green locally.
4. Sensitivity check (`prime-sensitivity`) on the pure module and the page; fix any surviving mutant's gap with a test, never by weakening one.
5. Pipeline green on the final commit with the acceptance tests unchanged; pull request ready for review.

### Fresh reader (Archie, archie, 2026-12-21) and how each finding is resolved

The design above stands except where this list changes it; Test design and Build follow this list where they differ.

1. Must fix, plain `goto` re-runs the `(app)` layout's sign-in load (it reads `url.search`) and the `/sar` role load. **Resolved:** the page uses RISC-51's shallow-routing pattern (`cases/+page.svelte`): filters `$derived` from `page.state.sarSearch ?? page.url.search`; `navigate(search)` calls `goto(\`${page.url.pathname}${search}\`, { reset: false, shallow: true, state: { sarSearch: search } })`, with the `pending`/`current()` address so two changes before the first lands build on each other; `sarSearch?: string` is added to `App.PageState` in `src/app.d.ts`.
2. Must fix, `'?' + filtersToSearch(...)` would give `??`. **Resolved:** `filtersToSearch` and `clearSearch` return `?k=v...` or `''`, as RISC-51's, and are joined to the pathname as in 1.
3. Should fix, the request layer writes the app-wide `loading` state. **Resolved:** the list request runs inside `untrack(...)`; the AC4 stub counts `loading.start/stop` as `cases/page.svelte.spec.ts` does, and asserts a change of it starts no load.
4. Should fix, AC3 must show the same results as the old code. **Resolved:** the old `parse`, `update` (query-param building) and `clear` and the counts reduce are run on a table of inputs (a space, `+`, `&`, `page=0`, `page=abc`, `dir=ASC`, pageSize changes, each default, an unknown key) and their results committed as a golden file `src/acceptance/risc-58/AC3-sar-list-golden.json`, as RISC-51's. Tests: `src/acceptance/risc-58/AC3-sar-list-rules.spec.ts` and `src/acceptance/risc-58/AC4-page-requests.svelte.spec.ts`, not beside the page.
5. Should fix, AC1 says the editor tests stay deferred. **Resolved:** AC1's acceptance test also asserts the new list selects none of the 11 editor titles nor the `/sar/SAR-00501` rows, and that `sar.spec.ts` runs in no main-config project and in no other pages project (`runsIn`, as RISC-56's).
6. Should fix, the AC4 browser test needs a stand-in for `$app/state` with `state.sarSearch`. **Resolved:** `src/acceptance/risc-58/page-state.svelte.ts`, as `cases/page-state.svelte.ts`.
7. Note, `encodeQuery`/`toSearch` are private in `case-list.ts`. **Resolved:** copied into `sar-list.ts`; `case-list.ts` stays unchanged.
8. Note, untracked scratch files in the worktree. **Resolved:** `e2e/sbs-sar.spec.ts` and `sbs-risc58.config.ts` deleted (the side-by-side's result is in `.prime/tmp/RISC-58/logs/sbs-main.log`).

Roadmap unchanged; step 1 now holds the golden file and the stand-in.

## Test design, Tess (tess, lead-rajat.manik), 2026-12-21

Asked by Ripley for Test design only. Tests commit `57c54b4`, before any build. Draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/26, linked from the card.

### Files

| Criterion | Test | Shown by |
|---|---|---|
| AC1 | `tests/acceptance/RISC-58-AC1-sar-register-specs.test.mjs` (6): `e2e/sar.spec.ts` blob `75e4422d…` (= `git rev-parse cba2465:e2e/sar.spec.ts`); `sarListSpecs` selects the 4 "SAR register" titles, 6 anchored patterns; the 11 drafting and four-eyes titles and the `/sar/SAR-00501` smoke and phone rows are selected by no list of any of the five configs (deferred for RISC-59); `sar.spec.ts` runs in `sar-list-desktop` only (every project of every config checked) | file checks; the 4 e2e specs in the pipeline's E2E step |
| AC2 | `tests/acceptance/RISC-58-AC2-smoke-phone-role-specs.test.mjs` (5): resilience, phone and shell-navigation specs byte-identical; exactly the `/sar` smoke and phone rows; desktop and phone projects on the reference devices; the five role tests naming the SAR area run in the main desktop project and are not in `deferredSpecs`; `/sar/+layout.ts` asks `requireRole(AREA_ROLES.sar)` = investigator, compliance officer, admin | file checks; the rows in the E2E step |
| AC3 | `src/acceptance/risc-58/AC3-sar-list-rules.spec.ts` (200, Vitest server) over `AC3-sar-list-golden.json`: 48 addresses (parse and list request), 46 changes (address raw and decoded, filters and request after; `update`, the strip's toggle, `clear`), toggle table, 6 count inputs incl. the seed's 29 SARs (tied to this app's seed) | Unit step |
| AC4 | `src/acceptance/risc-58/AC4-page-requests.svelte.spec.ts` (58, Chromium) with `page-state.svelte.ts` (`page.url`, `page.state.sarSearch`): `api.get` replaced by a stand-in that counts `loading.start/stop`, the real `sars.list` over it: one count request `pageSize=1000` and one list request on open; per golden address the list request; one list request per change, count not again; newer aborts older, late answer never shows; `loading` start/stop starts no request; failed list: error, Try again same request, filters kept, no navigation; strip `–` until counts, `–` kept on failed count; Clear → `/sar`; strip toggle; jurisdiction and search from page 1, the second change building on the pending one; `goto` called `{ shallow: true, state: { sarSearch } }` | Unit step |
| AC5 | `tests/acceptance/RISC-58-AC5-reference-gates.test.mjs` (3), as RISC-56's | Check and Build output steps |
| AC6 | `tests/acceptance/RISC-58-AC6-tests-unchanged.test.mjs` (2): no test file changed or removed against main's tip; the six card test files named `AC<n> ` | Acceptance step; the pipeline |

Config: `playwright.pages.config.ts` gains `sarListSpecs` and projects `sar-list-desktop` (`sar.spec.ts`, `resilience.spec.ts`) and `sar-list-phone` (`ref-mobile.spec.ts`); `playwright.config.ts` desktop `testIgnore` gains `**/sar.spec.ts`. Other cards' pinned lines untouched (all 167 earlier acceptance checks pass). Golden builder: `docs/cards/RISC-58-sbs/build-golden.mjs` (RISC-51's, for the SAR component).

### Assumed exports (Build matches these)

`src/routes/(app)/sar/sar-list.ts`: `type SarFilters = { q; status; jurisdiction; sort: string; dir: 'asc' | 'desc'; page; pageSize: number }` (keys in that order); `DEFAULTS: SarFilters`; `JURISDICTIONS` (the old four, in order); `SAR_STATUSES: readonly SarStatus[]`; `parseFilters(p: Pick<URLSearchParams, 'get'>): SarFilters`; `filtersToSearch(filters: SarFilters, patch: Partial<SarFilters>): string` (`'?k=v&…'` or `''`, Angular's encoding as RISC-51's); `clearSearch(): string` (`''`); `toggleStatus(current: string, s: SarStatus): string`; `countByStatus(items: readonly Pick<Sar, 'status'>[]): Partial<Record<SarStatus, number>>`; `listQuery(f: SarFilters): ListQuery`.
`src/lib/core/services/sars.ts`: `sars.list(query: ListQuery, signal?: AbortSignal)` calling `api.get('/api/sars' + toQuery(query), { signal })`.
Page markup AC4 reads: `.status-strip .status-strip__item` (5, `is-active`, count in `<strong>`, `–` before counts), `input[type=search][aria-label="Search SARs"]` in a form, `select[aria-label="Jurisdiction"]`, a button "Clear", ErrorState's "Try again" and `role="alert"`, rows' `tbody a.link-strong`; `goto(pathname + search, { shallow: true, state: { sarSearch: search } })`.

### How step 3 was done

- Golden: the old `SarListComponent` run under Angular 15.2.10 (real Router, HttpClient testing backend), deps in the card's scratch folder; run twice, byte-identical (sha256 `999e0d6a…`). Inputs include a space, `+`, `&`, `page=0`, `page=abc`, `dir=ASC`, pageSize changes, each default, an unknown key.
- AC3: a line-for-line scratch port of the old rules (`.prime/tmp/RISC-58/logs/standin-sar-list.ts`, not committed) dropped in place: 200 of 200 pass; removed after.
- AC4: set-up and stub ran (each test reaches its wait for the strip); every assertion read against the design and fresh-reader findings 1, 3, 6. Not run against a page: no page exists before Build.
- Local: acceptance 183 of 183; `npm run check` 0 errors; new unit tests 256 fail, 2 golden checks pass.

### Pipeline on `57c54b4` (red for the right reason)

https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50876094912: Acceptance (183 of 183), Check, Type check e2e, Build, Build output pass; Unit fails with exactly 256 tests, all this card's: AC3's 198 with "`/src/routes/(app)/sar/sar-list.ts` is missing (RISC-58 is not built yet)", AC4's 58 with "timed out waiting for the status strip (RISC-58 is not built yet)" (the placeholder page has no strip). The other 2,277 unit tests pass. E2E skipped (stops at Unit); Assess's side-by-side showed the 6 e2e rows fail on the placeholder. Log: `.prime/tmp/RISC-58/logs/ci-red.log`.

### Sensitivity check Build must run (`prime-sensitivity`, scratch copy)

1. `sar-list.ts`: drop `page: 1` from `filtersToSearch` → AC3 "search from page 3 goes to page 1" must fail.
2. `parseFilters`: accept `dir` case-insensitively → AC3 address "dir ASC" must fail.
3. Page: read `loading.active` (or call the list outside `untrack`) → AC4 "the app-wide request count…" must fail.
4. Page: do not abort the older request → AC4 "a newer change aborts…" must fail.
5. Page: plain `goto` without `shallow` → AC4 "Clear empties every filter" must fail.
6. Page: drop the status-strip click → AC1 "clicking a status filters; clicking again clears" must fail.

Gaps: E2E not rerun on `57c54b4` (pipeline stops at Unit). The repository was already shallow before this run (`git rev-parse --is-shallow-repository` true before the first acceptance run); left as found.

## Build, Engie (engie, lead-rajat.manik), 2026-12-21

Asked by Ripley for roadmap steps 2 to 5. No acceptance test or existing test changed (AC6's check passes). No new test was needed: every mutation was caught.

### What was built, per step

| Step | Commit | What |
|---|---|---|
| 2 | `501de16` | `sars.list(query, signal?)` in `src/lib/core/services/sars.ts` (`GET /api/sars` + `toQuery`, as `cases.list`); `src/routes/(app)/sar/sar-list.ts` with exactly Tess's assumed exports, each a line-for-line port of the old `parse`, `update`, `clear`, strip click, counts reduce and `sars.list(f)`; `encodeQuery`/`toSearch` copied from `case-list.ts`, which stays unchanged. AC3 200 of 200. |
| 3 | `0721376` | `src/routes/(app)/sar/+page.svelte` replaces the placeholder and follows the old template element for element (strip, toolbar form, Clear, ErrorState, 8-row Skeleton, EmptyState "No SARs match", `table--clickable` table, Pagination). It also adds `sarSearch?: string` to `App.PageState` in `src/app.d.ts`. AC4 58 of 58. |
| 4 | none | Sensitivity check, below. |
| 5 | this commit | Card file section. |

Lines: 4 source files, +313 / -5 (`+page.svelte` 228, `sar-list.ts` 79, `sars.ts` 9, `app.d.ts` 2).

### Decisions (SA-3)

- I modelled the page on `cases/+page.svelte` (RISC-51), following the fresh reader's resolved findings. It uses shallow routing with `page.state.sarSearch`, and the `pending`/`current()` address lets a second change build on the first. The list request runs inside `untrack`, and an `AbortController` drops a superseded answer.
- The strip click toggles against `current().status`, not `filters.status`, so a click made before an earlier change lands still builds on that change. This is the same rule `update` uses. Once the address has landed, the result is the old `filters.status === s ? '' : s`.
- The row keeps the old `(click)` with no key binding (there is a `svelte-ignore` for the two a11y warnings). The SAR id link stops propagation, as the old one did. I did not add `tabindex` or Enter handling, because the old row had neither.
- The count request is neither aborted nor retried, and its failure is ignored. The old subscriber had no error handler.
- The page has no `<style>` block, so the 4 kB style budget is not touched.

### Sensitivity check (`prime-sensitivity`, scratch copies under `.prime/tmp/RISC-58/sens`, removed after)

| # | Mutation | Named test | Verdict |
|---|---|---|---|
| 1 | `filtersToSearch` without `page: 1` | AC3 "search from page 3 goes to page 1" | KILLED |
| 2 | `parseFilters` takes `dir` case-insensitively | AC3 address "dir ASC (not asc, so desc)" | KILLED |
| 3 | list request outside `untrack` | AC4 "the app-wide request count rising and falling starts no request" | KILLED |
| 4 | older request not aborted | AC4 "a newer change aborts the older list request…" | KILLED |
| 5 | `goto` without `shallow`/`state` | AC4 "Clear empties every filter…" | KILLED |
| 6 | strip button without its click | e2e "SAR register › clicking a status filters; clicking again clears" | KILLED |

Each baseline passed on the unmodified copy. Records are in `.prime/tmp/RISC-58/logs/sens-<n>.json` and `sens-<n>.log` in the programme folder. Mutation 6 first came back INCONCLUSIVE because the copy's `vite preview` did not start within Playwright's 120 s on this machine. I reran it with the copy built and previewed on port 4359 through `BASE_URL`.

### Runs

- Pipeline on `0721376` (the build's code): https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50881366471, success. Acceptance 183 of 183, Check, Type check e2e, Build, Build output 2 of 2, Unit 2,533 of 2,533 in 120 files (2,275 before, plus this card's 258). E2E: main 116, pages 86 (with the 6 `sar-list-desktop`/`sar-list-phone` rows), onboarding 16, alert detail 19, profile 15, none failed. The run on this section's commit is in Ripley's report and the PR checks.
- Local, AC1/AC2 (Node 24, `npx playwright test -c playwright.pages.config.ts --project sar-list-desktop --project sar-list-phone`): 6 of 6 pass. These are the 4 "SAR register" tests, smoke `/sar` and phone "/sar has no horizontal page scroll". Log: `.prime/tmp/RISC-58/logs/build-e2e-sar.log`.
- Local: `npm run check` gave 0 errors and 0 warnings. AC3 and AC4 passed 258 of 258, the acceptance suite 183 of 183, and build output 2 of 2. The full local `npm run test:unit` had 38 timeouts in 14 files, 4 of them the first imports of this card's AC3 (which passes alone in 2 s), with the rest in other cards' timing-sensitive browser tests. That run took 14 minutes on the WSL-mounted drive under load. The pipeline passes all 2,533, so I did not treat the local timeouts as a finding.

Unusual: none beyond the mutation 6 rerun and the local timeouts above.

## Build again, after the blind review, the card lead (ripley, lead-rajat.manik), 2026-12-22

The blind review (send-back of 2026-12-22 03:53) found two navigation faults and untested wiring. The operator's note asked for both faults fixed, a test that catches each, and a test for every guard and user control on the page. Each finding:

1. `+page.svelte:201`, the SAR id link reloaded the app. **Fixed** (`c35826a`): the link no longer calls `stopPropagation` (SvelteKit's router listens for clicks at the document, so a stopped click falls through to the browser's own navigation); the row's handler ignores a click that started inside a link instead. Tests: unit "AC4 a click on the SAR id link reaches the document…", e2e "AC4 the SAR id link opens the SAR without loading the app again" (a mark on `window` survives the click).
2. `+page.svelte:82`, Enter wrote two identical history entries. **Fixed** (`c35826a`): `navigate` ignores an address equal to the one pending, else the one shown (`page.state.sarSearch ?? page.url.search`), as the old Router ignored a navigation to its own address. Tests: unit "AC4 the "search" event and the submit that Enter fires write one address, not two", "…Enter again with the same text writes no address and sends no request", "…the address the page was opened at writes none"; e2e "AC4 a search with Enter, then one Back, returns to the unfiltered list".
3. `+page.svelte:199`, row click, sorting, paging and page size untested. **Covered** (`8770875`, `src/acceptance/risc-58/AC4-page-wiring.svelte.spec.ts`, 18 tests): each of the five sort headers, the active header's turn both ways, which columns are sortable, Next, Previous, rows per page, the row click (a full, not shallow, navigation), the id links' hrefs, the header link. The strip, search, jurisdiction, Clear and Try again were already in `AC4-page-requests`.
4. Guards (operator's note): `e2e/risc-58-sar-navigation.spec.ts` checks signed out goes to sign-in, investigator, officer and admin see the list, the analyst goes to the dashboard with "Access restricted", and the header link opens the cases in the app. It runs in the main config's desktop project.

Red, then green: the new unit tests on `a8ba2e3`'s page: 5 failed (the link, the three Enter tests, and one harness fault in my own paging test, since split in two); the new e2e on a build of that page: the two fault tests failed, 7 passed. On the fix: unit 76 of 76 (client) and AC3 200 of 200, e2e 9 of 9 (local build, `BASE_URL`). Logs: `.prime/tmp/RISC-58/logs/fix-*.log`, `red-e2e.log`.

Also: main had moved on (RISC-52 merged), so every card's "no existing test changed" check failed against main's tip; `c80e4ee` merges main. The worktree was shallow; I unshallowed it for the merge. No existing test or earlier acceptance test changed: acceptance 198 of 198 locally.

Left alone (outside this card): the reviewer's risk note on the transactions list's customer link (same `stopPropagation`) and the case list's search (same Enter wiring). Both are for Pim to raise.

## Build, third round, after the second blind review, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

The second blind review (send-back of 2026-12-22 06:06, head `670dd4a`) found three guards removable with every card test passing. The page was right in all three, and the old component agrees with it, so no source line changed; the tests were missing. New files only: `src/acceptance/risc-58/AC4-page-guards.svelte.spec.ts` (22 tests) and `e2e/risc-58-sar-filter-again.spec.ts` (2 tests), commit `0bab557`.

1. `+page.svelte:69`, a cancelled load's abort shown as an error. Unit: "its abort shows no error and does not end the loading of the newer one" and "its failure arriving after the newer answer leaves that answer shown". In the app: "statuses clicked in a hurry show the last one, and no error".
2. `+page.svelte:86`, the pending address never reset. Unit and in the app: "a filter, Back, then the same filter again filters again"; unit: "after Back, another control builds on the address shown".
3. `+page.svelte:183`, the old table beside a reload's error. Unit: "a failed reload hides the rows and paging of the load before; Try again shows them dimmed, then the answer".

Both send-backs were of one kind (a guard no test holds), so I listed every condition, binding and handler of the page and tested those still open: a superseded answer arriving first, the abort on leaving the page, a stale landing against a later pending change, a double click on a status, skeleton and dimming, the empty state, Clear per filter, the row's optional lines, the paging figures.

### Sensitivity check, the whole page

`docs/cards/RISC-58-mutants/run.py` breaks `+page.svelte` one place at a time in a scratch copy and runs the card's unit tests: **70 of 70 killed**, the reviewer's three among them (`REVIEW 1` to `3`); baseline 298 of 298. Per mutant: `docs/cards/RISC-58-mutants/results.txt`. The list is hand-written, not from a mutation tool. In the first run two mutants did not apply (a pattern of mine was wrong); corrected and run apart, both were killed, and `results.txt` joins the two runs.
Left out: removing the search listener's clean-up (`removeEventListener`), which changes nothing a person or a test can see, as the box goes with the page. `sar-list.ts` and `sars.ts` were not mutated in this round (AC3 and the first Build's check cover the rules).

### Main merged

RISC-57 had landed, so AC6 would have failed against main's tip. `c59bff2` merges main; one conflict, in `playwright.pages.config.ts`, where both cards add a list and projects: both kept. The shared clone was shallow and had no common history with main (RISC-65), so I ran `git fetch --unshallow` in it; it adds history and changes no branch or file. RISC-65's agreed change to the check itself is not part of this card.

### Runs

- Pipeline on `0bab557`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51074885033, success (acceptance, check, builds, unit, e2e). The run on this section's commit is in the PR's checks and the done comment.
- Local, on the same tests: acceptance 210 of 210; the card's unit tests 298 of 298; the main e2e config's desktop project 128 of 128.
- No existing test and no earlier acceptance test of this card changed.

## Build, fourth round, after the third blind review and RISC-Q135, the card lead (ripley, lead-rajat.manik), 2026-12-23

The third blind review (send-back of 2026-12-22 21:04, head `3bb063c`) found two guards breakable with every test passing, and PR 26 conflicting with main. The person's note (RISC-Q135, raised from RISC-59) asked for AC1's checks at lines 69 and 74 to be narrowed to this card's own list and projects. The page was right in both places; no source line changed.

1. **RISC-Q135**, `15e7dcf`. AC1's "deferred for RISC-59" and "each runs once" checks read every list and project of every Playwright config, so RISC-59's own project for the editor specs would have broken them. They now check `sarListSpecs` and `sar-list-desktop` / `sar-list-phone` only: the list selects none of the deferred titles, both projects select by that list alone with no `grepInvert`, each register spec is matched by exactly one pattern, desktop runs `sar.spec.ts` and phone does not. AC1 as agreed is unchanged. The unused helpers (`otherSelectingLists`, `projectNames`, `CONFIGS`) left `risc58-sar-list.mjs`. Checked: a RISC-59-like project added to the pages config passes; the phone project running `sar.spec.ts`, the list selecting an editor spec, or a second pattern for a register spec each fail two AC1 tests.
2. **`+page.svelte:36`, `??` over `||`**, `c4ef736`. Unit: "opened at /sar?status=draft, Clear lands on /sar and shows every SAR again, unfiltered". In the app: `e2e/risc-58-sar-deep-link-and-sort.spec.ts`, same case.
3. **`+page.svelte:37`, the sort state from the address**, `c4ef736`. Unit: "a column clicked twice sorts descending, then ascending, and its header is the one marked each time" (`aria-sort` of every header, and the idle arrow). In the app: the same, by `aria-sort`.
4. **Conflict with main**, `32f91b2`. RISC-61 landed; both cards add a list and two projects to `playwright.pages.config.ts`, and an ignore to `playwright.config.ts`: both kept. The clone was shallow again (RISC-65); unshallowed.

Sensitivity: each of the reviewer's two breaks, applied alone to the page, fails exactly its new unit test (299 of 300 pass otherwise); both applied together fail both new e2e tests. Logs in the scratch folder, not kept.

### Runs

- Local on `c4ef736`: acceptance 224 of 224; `npm run check` 0 errors; the card's unit tests 300 of 300; the new e2e file 2 of 2 (main config, desktop). A full local unit run had 41 timeouts in other cards' browser tests (RISC-24, 30, 48, 52, 57, onboarding; none of this card's) while the machine's load average was above 30; no source file changed in this round. The pipeline on this section's commit is the proof, in the PR's checks and the done comment.

## Verify, Verify (tess, lead-rajat.manik), 2026-12-23

Verdict: SEND BACK to Ready to build. Checked head e9dd2f1 against main 75c35fe. Every criterion holds on those commits; while I verified, main moved to b2ee9d3 (RISC-60 merged) and pull request #26 no longer merges: `git merge origin/main` on card/RISC-58 conflicts in `playwright.config.ts` and `playwright.pages.config.ts`. AC6 needs the pipeline green on the final commit, so main must be merged and the pipeline rerun.

Sources: the card's description, the person's answers (RISC-Q117: AC1 to AC6 as written, the placeholder at /sar/<id> intended until RISC-59, contained; RISC-Q135: narrow the AC1 checks to this card's own list and projects), the person's comments on the card, the criteria and known-differences lines of this file at 8cf3d34 (the text the person accepted, read alone), build files, README, tests, `.prime/facts.md`. Not read: the change's source beyond single grep lines to place mutants, the rest of this file, builder comments, commit bodies, the PR description. No `Note:` line was in my brief.

### Criteria (pipeline run 51253662701, pull_request event on e9dd2f1, job `ci`, success)

| AC | Test | Result |
|---|---|---|
| AC1 | `tests/acceptance/RISC-58-AC1-*.test.mjs` (6); `sar-list-desktop` runs the 4 SAR register specs of `e2e/sar.spec.ts` | pass. My own: `e2e/sar.spec.ts` blob 75e4422 equals risc-lab cba2465; the reference's own Playwright (1.48) with BASE_URL on the head build passes the 4 register specs, and fails all 4 on main's build. The AC1 checks name only this card's list and projects (RISC-Q135 done). |
| AC2 | `RISC-58-AC2-*.test.mjs` (5); `/sar` smoke and phone rows; shell role tests; `e2e/risc-58-sar-navigation.spec.ts` guards | pass. My own: reference smoke `/sar`, mobile `/sar`, shell-navigation analyst redirect pass on head. |
| AC3 | `src/acceptance/risc-58/AC3-sar-list-rules.spec.ts` (200) | pass |
| AC4 | `AC4-page-requests` (58), `AC4-page-guards` (24), `AC4-page-wiring` (18), three `e2e/risc-58-*.spec.ts` (13) | pass |
| AC5 | `RISC-58-AC5-reference-gates.test.mjs` (3); pipeline steps Check, Type check e2e | pass |
| AC6 | `RISC-58-AC6-tests-unchanged.test.mjs` (2); whole pipeline green (224 acceptance checks, 2797 unit, e2e 140+108+16+19+15) | pass on e9dd2f1 against 75c35fe; open: main has moved and the branch conflicts with it. Locally against b2ee9d3, AC6's first test fails because head lacks main's new RISC-60 and RISC-62 tests (expected until main is merged). |

### Side-by-side (old Angular app at risc-lab cba2465, `ng serve`, against the head build, `vite preview`)

My own Playwright script, 112 inputs per environment: 49 deep links on /sar (each status, empty and unknown status, each jurisdiction and an unknown one, searches incl. case, space, `&`, no match; each sort and dir incl. unknown; page and pageSize 0, -1, abc, 1.5, 99, 1000; duplicate and unknown keys; a combination), 49 interaction steps (each status clicked twice, two statuses, each jurisdiction, search with Enter incl. blank and empty, typed without Enter, every column header clicked twice, next and previous page, every page size, Clear, Back, Forward, row click, SAR id link, the cases link), 4 roles, signed out, and every request failing then Try again. Compared per step: address, heading, status strip and its active item, range label, rows in order, header sort state, Clear shown, empty and error state, select values, page errors. Masked: the Updated column (relative time); whitespace collapsed in rendered text (innerText). Environments: en-US/UTC and ar-EG/Pacific/Kiritimati.
Result: 1 of 112 differs in each environment: an analyst sent away from /sar lands on a dashboard headed "Dashboard" (old: "Good morning, Priya"). Main's build shows the same, so this card did not cause it (the dashboard is another card's). Instrument note: with raw textContent, every row and strip item differed only by a whitespace text node (Svelte keeps a space between elements, Angular drops it); rendered text is equal.

### Sensitivity (my own mutants, fresh clone of e9dd2f1, `npx vitest --run src/acceptance/risc-58`, baseline 300 of 300 green)

All 14 killed: M1 page and service reverted to main (100 fail); M2 count request 999 (AC4 "on open: one count request of 1000" fails); M3 default sort id; M4 no default for page 0 or NaN; M5 dir non-desc read as asc; M6 filter change keeps the page; M7 defaults written to the address; M8 status toggle never clears; M9 counts +2; M10 Clear keeps a status; M11 Try again does nothing; M12 list request drops q; M13 list request ignores pageSize (all fail AC3 or AC4 tests named for them); M14 analysts allowed into /sar (`nav.ts`), reference shell-navigation "analyst deep-linking to /sar is redirected" fails. Every mutant undone, clone clean.

### For the builder

Merge main (b2ee9d3 or later) into card/RISC-58, keep both cards' entries in the two Playwright configs, and get the pipeline green on that commit. Nothing else failed.

## Build, fifth round, after Verify's send-back, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

Verify found every criterion holding on `e9dd2f1` but the branch conflicting with main `b2ee9d3` (RISC-60 merged). Only that was asked; no source or test line of this card changed.

1. **Merge of main**, `60400c6`. Conflicts only in `playwright.config.ts` (the main project's `testIgnore`: both `sar.spec.ts` and `rules.spec.ts` kept, plus `admin.spec.ts`) and `playwright.pages.config.ts` (`sarListSpecs` and RISC-60's `ruleSpecs` both kept, with their projects `sar-list-*` and `rules-*`; RISC-62's `auditSystemSpecs` and `admin-system-*` came in from main unchanged). The clone was not shallow this time.
2. **Tests unchanged**: `git diff --diff-filter=MDRT b2ee9d3 60400c6 -- e2e tests src/acceptance` is empty; the card's acceptance tests are as at `57c54b4`, except AC1's lines narrowed by RISC-Q135 (`15e7dcf`, the person's request).

### Runs

- Local on `60400c6`: acceptance 253 of 253 (`node --test tests/acceptance/*.test.mjs`); `npm run check` 0 errors, 0 warnings.
- Pipeline on `60400c6` (pull_request event): see the done comment and PR 26's checks; it is the proof for AC6.

## Verify, Tess (verifier 1 of 1), 2026-12-23

Note line: none in the brief. Lessons file: none exists.

Pipeline: PR 26, CI run 51299054452 on 4e573da, success (acceptance, check, typecheck:e2e, build, unit 2942/2942 in 157 files, e2e 140+139+16+19+15 passed).
Red run: 50876094912 on 57c54b4, failure (AC3 rules spec 198 of 200 failing before the build).

| Criterion | Tests | Run | Result |
|---|---|---|---|
| AC1 old SAR register specs | e2e/sar.spec.ts SAR register x4 in sar-list-desktop; RISC-58-AC1 file checks x6 | 51299054452 | pass |
| AC2 /sar smoke, phone row, role guard | resilience /sar smoke, ref-mobile /sar phone, shell-navigation role tests, risc-58-sar-navigation guards x5; RISC-58-AC2 x5 | 51299054452 | pass |
| AC3 filter rules | src/acceptance/risc-58/AC3-sar-list-rules.spec.ts (200) | 51299054452 | pass |
| AC4 requests and failure handling | AC4-page-guards (24), AC4-page-requests (58), AC4-page-wiring (18), e2e risc-58 deep-link/sort, filter-again, navigation | 51299054452 | pass |
| AC5 strict type check, style budget | RISC-58-AC5 x3, Check step | 51299054452 | pass |
| AC6 existing tests unchanged | RISC-58-AC6 x2, full suite | 51299054452 | pass |

Side by side (old reference cba2465 build against head 4e573da build, driven in Chromium): 99 cases (60 addresses, 28 user actions, 4 personas, signed out, every request failing, slow back end) in en-US/UTC and ar-EG/Asia/Kolkata; compared URL, title, h1, status strip, search box, selects, visible buttons, table headers with aria-sort, rows, alert, toasts, main text, page errors. No mask. Same 15 differing fields in both locales:
- SAR id link and row click open the editor placeholder: accepted (Plan answer item 2).
- Analyst sent to /dashboard sees the dashboard placeholder: the dashboard's own card, not this one.
- Not accepted on this card: (1) /sar?q=a+b stays as typed; old rewrote it to q=a%20b. Same search and rows. (2) Every request failing: old logs an uncaught "ERROR" to the console, new logs nothing; screen identical.
Extra probe, focus, scroll and history over 8 steps: same, except (3) Next page from the bottom of the list: old scrolls to the top (0), new keeps the position (442). The same holds on cases, alerts, customers and transactions on main.
Main against head (b2ee9d3 vs 4e573da): /sar/SAR-00501, /sar/SAR-00999, /cases, /cases/CS-02051, /dashboard and Draft SAR from CS-02046: same.
Instrument: three AC3 golden address entries (search a b, a+b, a&b=c) match my own recording from the old app, raw.

Sensitivity (blind mutants, scripts in my scratch folder):
- Undo page and service: AC4 suites fail (100 of 300). Undo service alone: 100 fail.
- List rules module, 20 operator mutants against AC3: 14 killed; 2 type-only, killed by npm run check; 4 survive with no change over 292 public-API calls and the 99-case run (equivalent over that sweep).
- Page, 24 operator mutants against the card's unit tests: 20 killed; 4 survive with no change over the 99-case run and the focus/scroll probe.

For the accept question: nothing beyond the three differences above.

## Verify, Verify (tess, lead-rajat.manik), 2026-12-23

Verdict: ACCEPT. Main b2ee9d3, head 57291fa (pull request #26). Every criterion holds in the pipeline on the head; the side-by-side run against the old app finds only the three differences the person accepted on 2026-12-23 (RISC-Q143); 15 mutants of my own, all killed.

Checked source-blind: from the card's description, the person's answers (RISC-Q117, RISC-Q143), the criteria text AC1 to AC6 as the person took them, `.prime/facts.md`, the README, `ci.yml`, the pipeline logs and my own runs. I did not read the change's source beyond the lines my mutants edit. While opening the branch I saw the last two lines of this file by accident (an earlier Verify section); my results below are my own runs.

### Criteria

| Criterion | Test (in the pipeline) | Run on 57291fa | Result |
|---|---|---|---|
| AC1 the old 4 SAR register e2e tests pass; editor tests deferred | `e2e/sar.spec.ts` (byte-identical to risc-lab's, checked with `cmp`), 4 tests in `sar-list-desktop`; `tests/acceptance/RISC-58-AC1-*` (6 checks) | [51321838761](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51321838761) | pass |
| AC2 `/sar` smoke and phone rows; role guard investigator, officer, admin | `resilience.spec.ts` /sar, `ref-mobile.spec.ts` /sar (both byte-identical to the old specs), `shell-navigation.spec.ts` analyst row, `e2e/risc-58-sar-navigation.spec.ts` AC2 guards (5), `RISC-58-AC2-*` (5 checks) | 51321838761 | pass |
| AC3 the page's rules give the old results | `src/acceptance/risc-58/AC3-sar-list-rules.spec.ts`, 200 tests against `AC3-sar-list-golden.json` | 51321838761 | pass |
| AC4 the old requests; failure with Retry keeps filters; Clear empties | `AC4-page-requests` (58), `AC4-page-wiring` (18), `AC4-page-guards` (24), `e2e/risc-58-*` AC4 (8) | 51321838761 | pass |
| AC5 strict type check and style budget | pipeline step `npm run check`; `RISC-58-AC5-*` (3 checks) | 51321838761 | pass |
| AC6 existing tests unchanged and pass; new tests pass | `RISC-58-AC6-*` (2 checks); whole pipeline green | 51321838761 | pass |

Red run (new tests failing before the build): [50876094912](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50876094912) on 57c54b4, 256 unit tests of AC3 and AC4 failing.

AC6, my own check: against main the change adds test files and modifies no existing test file (only `playwright.config.ts` and `playwright.pages.config.ts`). Every test title main's pipeline ([51291809455](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51291809455)) ran, 310 e2e and 237 acceptance checks, is also run and passes on the head (329 e2e, 253 checks).

### Side-by-side (old risc-lab cba2465 against head 57291fa, through the browser)

- Real artifact: the old app (`ng serve`) and the head's production build, both signed in, driven by Playwright, read through the page (address, heading, status strip and its active mark, search box, jurisdiction and page-size selects, table headers with sort marks, every row's text, range label, Clear, error and empty states, horizontal scroll, scroll position, console errors). No masks.
- 95 cases: 67 addresses (the 48 of the golden file plus 19 of mine: page 999, pageSize 1000 and -5, an unknown sort, status FILED, a jurisdiction not in the list, a double-encoded search, no-match and unicode searches, and more), 20 user interaction sequences (each status twice, each jurisdiction, searches with spaces, plus, ampersand, emptied and no match, each sortable column twice, a non-sortable header, next and previous page, every page size, page 2 then a filter, Clear after filters, Back and Forward, row and id clicks, the cases link, scroll then next page), all requests failing then Retry, four roles and signed out, and two phone cases.
- The old app twice: 0 differences between its runs, so the comparison is steady.
- Differences, 3 groups, all accepted by the person in RISC-Q143: a search in the address as `q=a+b` stays as typed (old rewrote it to `q=a%20b`); with every request failing the old app logs one console error, the new none (screen identical); Next page keeps the scroll position (old jumped to the top), 4 cases. Same direction and width as accepted.
- A fourth case differed outside this change: an analyst sent away from `/sar` lands on a dashboard headed "Dashboard" (old: a greeting). Main shows the same, so the dashboard card owns it.
- Environment axis: the 67 addresses again under ar-EG with Asia/Kolkata and de-DE with America/Los_Angeles: only the accepted `q=a+b` difference.
- Main against head on what the change can also reach (the SAR detail placeholder for three ids, two cases, the cases list from the header link, the dashboard, Draft SAR from a case): 9 cases, 0 differences, no console errors.

### The golden file, checked as raw bytes

I regenerated `AC3-sar-list-golden.json` from the running old app by my own path: its real component, Router and HttpClient in the browser (`window.ng`), recording each `/api/sars` request's parameters and the address the old Router wrote, for every input the golden file names. Byte-identical to the committed file (sha256 999e0d6a...). One reading choice: for the two changes that leave the address as it is ("an update that changes nothing", "clear on the defaults") the old app sends no new request, and the golden file's request is the page's current one; I recorded it that way. No UI path reaches either change (Clear is hidden on the defaults; the selects fire no change for the same value).

### Sensitivity check (my own mutants, each undone after its run)

| Mutant | Test run | Result |
|---|---|---|
| M1 undo the change: main's page, service and `app.d.ts`, `sar-list.ts` removed | e2e sar-list projects; `e2e/risc-58-*` | killed: 6 of 6 old tests and 12 of 13 card e2e tests fail (the signed-out guard test stays green, as on main) |
| M2 page and pageSize lose the default fallback | AC3 | killed (10) |
| M3 dir accepts any case of "asc" | AC3 | killed (4) |
| M4 a filter change keeps the page | AC3 | killed (16) |
| M5 defaults written into the address | AC3 | killed (41) |
| M6 comma percent-encoded in the address | AC3 | killed (1) |
| M7 the status strip never toggles off | AC3 | killed (5) |
| M8 counts start at one | AC3 | killed (5) |
| M9 count request of 100, not 1000 | AC4 | killed (100) |
| M10 a newer list request no longer aborts the older | AC4 | killed (5) |
| M11 Retry does nothing | AC4 | killed (3) |
| M12 Clear keeps the filters | AC4 | killed (2) |
| M13 a stale (aborted) response is shown | AC4 | killed (2) |
| M14 the SAR role guard lets analysts in | e2e guards and shell navigation | killed (2: both analyst rows) |
| M15 the SAR role guard drops admin | e2e guards and shell navigation | killed (1: admin row) |

Baselines green before the mutants: AC3 200 of 200, AC4 100 of 100, e2e guards and shell navigation 27 of 27. No equivalent mutants.

### Gaps

None inside a criterion. Outside every criterion: none beyond the three accepted differences.

For the accept question: nothing
