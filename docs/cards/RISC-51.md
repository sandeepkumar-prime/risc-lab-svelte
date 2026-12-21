# RISC-51: Cases, case list page

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-18

### In one paragraph

Proceed with review. One slice: replace the `/cases` placeholder with the reference's case list (table and
board views, six filters, sorting and paging, all in the query string). Eight reference e2e specs need it; all
eight pass on the reference (RISC-6 baseline) and all eight fail on main today. Every building block is on main
already (components, mock back end, `toQuery`), so the change is one page, a pure helper beside it, the case
service's `list`, and the e2e config lines. About 300 lines of source.

### Where the application sits

- Target: `risc-lab-svelte`, SvelteKit with Svelte 5, branch `card/RISC-51` from main `f8d8224`.
- Reference (read only): `risc-lab` `cba2465`, `src/app/features/cases/case-list.component.{ts,html}` (126 + 104
  lines), `core/services/case.service.ts` `list()`, `core/utils/workflow.ts` (`CASE_STATUS_ORDER`, labels).

### Baseline (before the change)

- Pipeline on main `f8d8224`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50238095108,
  success (acceptance 91, unit 1668, e2e 96 + 31 + 16 as RISC-48's Assess counted on the same commit).
- The eight reference specs this card owns, run against main in a scratch copy (config `pw.r51.config.ts`,
  scratch only): **0 of 8 pass**. Each fails because `/cases` is a placeholder (no "Cases" heading, no
  search box, no Status select, no View group).

### Commands (the new app's own)

`npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/acceptance/*.test.mjs`;
`node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (three Playwright configs). The
pipeline (`.github/workflows/`) runs them in that order.

### Change map

- Lands in:
  - `src/routes/(app)/cases/+page.svelte`: the page (replaces the placeholder; document title `Cases · RiskGuard`).
  - `src/routes/(app)/cases/case-list.ts` (new): the old component's logic as pure functions, as
    `alerts/alert-list.ts` and `customers/customer-list.ts` do: `DEFAULTS`, `parseFilters`, `filtersToSearch`
    (defaults left out, page back to 1, Angular's query encoding), `clearSearch` (keeps only `view=board`),
    `listQuery` (board: status `active`, page 1, pageSize 200; "all" sends no status), `isOverdue`, `column`,
    `BOARD_COLUMNS`, `assigneeOptions(users)` (not analysts, not admins).
  - `src/lib/core/services/cases.ts`: `list(query, signal?)` over `api` and `toQuery`, the same line RISC-36 adds
    (in Verify): whichever merges second keeps one copy. RISC-48 (Build) edits the same file for the writes.
  - `playwright.pages.config.ts`: this card's titles, run in their own project(s) as RISC-47 did (RISC-16's and
    RISC-36's acceptance tests pin the top-level grep and the `test:e2e` script). RISC-48 edits this file too.
  - `playwright.config.ts` `deferredSpecs`: the "session survives a full page reload" and `/cases` phone lines are
    pinned by RISC-11's and RISC-15's acceptance tests; as RISC-29 and RISC-47 did, the lines stay and the
    page-spec run takes the specs.
- Uses, on main: `PageHeader`, `Icon`, `HasRole`, `Badge` (kind `case`, `dot`), `Avatar`, `SortHeader`,
  `Pagination`, `EmptyState`, `ErrorState`, `Skeleton`; `money`, `relativeTime`, `formatDate('MMM d')`;
  `referenceData.users()`; `CASE_STATUS_ORDER`, `CASE_STATUS_LABEL`.
- Mock back end (main, `src/lib/core/mock/mock-api.ts` line 396): `GET /api/cases` with `q`, `status`
  (`active`, one status, or a comma list), `priority`, `type`, `assignee` (`me`, `unassigned`, an id),
  `overdue`, `sort`, `dir`, `page`, `pageSize`. Unit-tested on main (`mock-api.alerts-cases.spec.ts`).
- Entry points: the sidebar "Cases" link; the account menu's "My active cases"
  (`/cases?assignee=me&status=active`); the dashboard and SAR pages' links (no card yet); a bookmarked address
  (sign-in returns to it, RISC-11). What runs it: the static build under `vite preview` (pipeline) or any static
  host; no job or scheduler. On success the list renders from the mock database in `localStorage` and every
  filter change rewrites the query string (one history entry each, as Angular's `navigate`). On failure the
  list shows the error state with "Try again", which reloads with the same filters; a rejected token sends the
  person to `/login?expired=1` (RISC-11). It writes nothing.

### The old app's gates

Already in `.prime/facts.md` (RISC-27): Karma/Jasmine `*.spec.ts`, Playwright `e2e/*.spec.ts`, TypeScript strict
with `strictTemplates`, no linting, coverage reported with no threshold. The reference has no unit spec for the
case list component; its behaviour is pinned by the five "Case list" e2e specs and the mock API's unit specs.

### Side-by-side

The reference's own e2e specs, run as black boxes against both apps:

| Spec (reference file) | Reference (RISC-6 baseline, `docs/cards/RISC-6-e2e-baseline.txt`) | Target main `f8d8224` |
|---|---|---|
| Case list: defaults to active cases in a table (`cases.spec.ts`) | pass | fail: no "Cases" heading |
| Case list: status filter covers every workflow state | pass | fail: no Status select (timeout) |
| Case list: search by case ID finds a single case | pass | fail: no search box (timeout) |
| Case list: board view groups cases into workflow columns | pass | fail: no View group (timeout) |
| Case list: analysts cannot open new cases from the list | pass | fail: no "Cases" heading |
| Authentication: the session survives a full page reload (`auth.spec.ts`) | pass | fail: no "Cases" heading |
| Smoke: every route renders without errors /cases (`resilience.spec.ts`) | pass | fail: no heading |
| Mobile layout: /cases has no horizontal page scroll (`mobile.spec.ts`) | pass | fail: no heading |

Input count 8, differences 8, one group (the page is not built). The specs check counts (25 active, 12 / 6 / 7 /
12 / 18 by status), so the request the page sends must match the old one; Plan adds a golden of the old
component's query rules for what the specs do not reach (type, priority, assignee, overdue, sort, page size,
clear filters).

Not this card's: "Role-based navigation every sidebar link…" (needs every page), the SAR page's "links to cases
awaiting a SAR decision" and the dashboard's links (those pages have no card yet).

### Other repositories

Only `risc-lab`, the reference, read only: nothing there changes. In this repository two cards in flight touch
the same files: RISC-36 (Verify) adds the same `cases.list`; RISC-48 (Build) edits `cases.ts` and
`playwright.pages.config.ts`. Text conflicts only, resolved by whichever merges second; no `blocks` link needed.

### Change readiness

`prime:change-readiness --intent` (card in `~/.readiness/risc-lab-svelte/changes/RISC-51-port-the-reference-cases-lis-2026-12-18.md`):
**proceed with review**. Its "no CI gate" reason is a false alarm: `.github/workflows/` runs the `ci` check
required on main. No codebase assessment of the target exists, so no area opinion.

### INVEST and slice (`prime:slicing`)

One outcome a person can try: open `/cases`, filter, sort, page, switch to the board. About 300 lines, one pull
request, under a day. The "Opening a case" page (`/cases/new`, three specs in `cases.spec.ts`) is a separate
outcome with value of its own and no card yet: proposed as a separate card, `follows` (independent of this one).
Until it lands the list's "New case" link opens the `/cases/new` placeholder (a known difference for Plan).

### Decisions a person will need (Plan)

1. Criteria (proposed default: as Plan writes them).
2. Known difference: "New case" opens the placeholder until the create page has a card (default: intended until then).
3. Separate card "Cases: open a new case page" (default: yes, a person creates it; command in the question).
4. Consequence: contained (client-side page over the mock back end; reads only).

Budget: $40 on the card; estimate $15 to $25 to Ready for review.

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-18

### In one paragraph

Port the old `CaseListComponent` as RISC-16 and RISC-29 ported their lists: the logic as pure functions in
`case-list.ts` beside the page, checked against a golden made by running the old component's own code, and the
page as thin markup over them. The reference's eight specs then run unchanged in the page-spec run.

### Design

- `case-list.ts`, from `case-list.component.ts` line by line:
  - `CaseFilters`, `DEFAULTS` (status `active`, sort `updatedAt` `desc`, page 1, pageSize 20, view `table`).
  - `parseFilters(params)`: as the old `parse`: `dir` is taken as written (the old code casts, it does not check),
    `page` and `pageSize` are `Number(v) || default`, `view` is `board` or `table`.
  - `filtersToSearch(filters, patch)`: the old `update`: page back to 1 unless the patch sets it, defaults left
    out, keys in `DEFAULTS` order, Angular's query encoding (the same `encodeQuery` as `alert-list.ts`).
  - `clearSearch(filters)`: `?view=board` in the board view, else ``.
  - `listQuery(filters)`: `{ ...filters, status, pageSize, page }` with the board's `active` / 200 / 1 and "all"
    sending no status; `view` stays in the request as the old code sends it (the mock ignores it).
  - `isOverdue(c, now)`, `column(items, status)`, `BOARD_COLUMNS`, `assigneeOptions(users)`, `STATUS_OPTIONS`
    (Active, the six statuses in `CASE_STATUS_ORDER` with their labels, All statuses), type and priority options.
- `cases.ts`: `list(query, signal?)`, identical to RISC-36's line.
- `+page.svelte`: the alert queue's URL pattern (`alerts/+page.svelte` lines 40 and 96 to 110), not a plain
  `goto`: filters from `page.state.caseSearch ?? page.url.search`, each change a shallow `goto` with
  `state: { caseSearch }` and a `pending` address so a second quick change builds on the first (a full `goto`
  re-runs the route and can lose a change made just before a reload); `caseSearch` added to `App.PageState` in
  `src/app.d.ts`. An effect loads on every filter change or retry, aborting the older request (the old
  `switchMap`). The Status select only in the table view (old html line 15; `cases.spec.ts` line 37 checks it).
  The assignee choices filter on role only (old line 36), not on `active` as the alert queue does; the old markup and classes (`segmented segmented--inline`, `toolbar`, `input-icon`,
  `table-wrap is-loading`, `board__*`, `hide-sm`, `hide-md`, `text-danger`), the "New case" link inside
  `HasRole` for investigator, compliance officer and admin. Search submits on Enter and on the `search` event.
  Skeleton (8 rows) only while there is no result; the error state replaces the list; empty state "No cases
  found" with "Clear filters".
- `playwright.pages.config.ts`: `caseListSpecs` (the eight titles, `/cases$` anchored) in a desktop project over `cases.spec.ts`,
  `auth.spec.ts` and `resilience.spec.ts` and a phone project over `ref-mobile.spec.ts`, each with its own grep,
  as RISC-47 did, named `case-list-desktop` and `case-list-phone` (not `desktop`, `mobile` or `case-detail-*`,
  which RISC-47's AC1 test pins). `playwright.config.ts` is not changed (its deferred lines are pinned by RISC-11's and RISC-15's
  tests).
- Old code for the golden: a script under `docs/cards/RISC-51-sbs/` runs the old `parse`, `update`, `clearFilters`,
  list-argument and `isOverdue` code (copied verbatim from `cba2465`, Angular's router replaced by recording the
  `queryParams` it is given, serialised with Angular's own `DefaultUrlSerializer` rules) over a table of inputs,
  and writes the golden JSON the unit test compares with.

### Roadmap (also the card's tasks)

1. Acceptance tests, one per criterion, committed first and failing (Test design).
2. `cases.list` and `case-list.ts` with the old rules; the golden from the old code; AC3 and AC4's unit tests pass.
3. The page: table, filters, sorting, paging, error, empty and loading states.
4. The board view and the "New case" link; the page-spec projects; AC1 and AC2 pass.
5. Full pipeline green; sensitivity check (break one rule, see a test fail); move to Ready for review.

### Known differences (the person's to categorise; my proposed category)

1. "New case" opens the `/cases/new` placeholder until a card ports the create page: **intended, until then**.
2. Each row's Subject link opens `/customers/<id>`, still the placeholder on main until Customer 360 (RISC-30,
   Offered) merges: **intended, until then**.
3. A `+` in the search box: the old app sent it unencoded (Angular's `HttpUrlEncodingCodec`) and its mock read
   it as a space, so "a+b" searched for "a b"; the new `toQuery` (RISC-24, shared with the alert and customer
   lists) sends `%2B` and the mock searches for "a+b". No case ID, title or customer name holds a `+` in the
   seed. Proposed: intended. **Answered (RISC-Q94): not intended; keep the old behaviour.** The page's `listQuery`
   sends the search with each `+` as a space, so the request reads as the old one did (raw `q=a+b`, decoded
   `a b`) and the shared `toQuery` is untouched; the address keeps the `+` as typed, as the old router did.

Found by the fresh reader (2 and 3); none other.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1: The reference's `e2e/cases.spec.ts` stays byte-identical to risc-lab `cba2465`, and the page-spec run
  passes its five "Case list" specs: "defaults to active cases in a table", "status filter covers every workflow
  state", "search by case ID finds a single case", "board view groups cases into workflow columns" and "analysts
  cannot open new cases from the list".
- AC2: The page-spec run passes, unchanged from the reference, "Authentication the session survives a full page
  reload" (`e2e/auth.spec.ts`), the smoke row "/cases" (`e2e/resilience.spec.ts`) and the phone spec "/cases has
  no horizontal page scroll" (`e2e/ref-mobile.spec.ts`, byte-identical to the reference's `e2e/mobile.spec.ts`).
- AC3: For the same address and the same filter change, the new page reads the same filters, sends the same list
  request (parameters and values) and writes the same address as the old component, including the board view
  (active, page 1, 200 per page), "All statuses" (no status), "Clear filters" and the return to page 1. Compared
  as the decoded parameter names and values, in order, of the request and of the address; the inputs include a
  space and a `+` in the search. Shown by a unit test against a golden made by running the old component's code
  (risc-lab `cba2465`) over the same inputs. (As answered in RISC-Q94: no exclusion; a typed `+` searches as the
  old app does.)
- AC4: The page's rules give what the old ones give: overdue (not closed, not SAR filed, due before now), the
  board's four columns and the cases in each, the assignee choices (every user but analysts and admins, an
  inactive one included, after "Anyone", "Assigned to me" and "Unassigned") and the "New case" link for investigators, compliance officers and
  admins only. Shown by unit tests.
- AC5:
  - `npm run check`, `npm run typecheck:e2e` and `npm run build` pass.
  - The existing tests are unchanged and pass, the build budgets among them.
  - The new tests pass.
  - The pipeline passes on the last commit.

**Reference gates** (`.prime/facts.md`):
- Type checking (reference `tsconfig.json`, strict, `strictTemplates`): AC5, through `npm run check` and
  `npm run typecheck:e2e`.
- Unit and e2e runners as RISC-7 set them (Vitest; `playwright.config.ts` and RISC-29's
  `playwright.pages.config.ts`): AC1 to AC5.
- Build budgets (reference `angular.json`: 4 kB of styles per component, 1.5 MB initial): AC5, through
  `tests/build/RISC-11-AC7-component-styles.test.mjs` and `e2e/risc-15-budget.spec.ts`.
- Linting: none in the reference, none here. Coverage thresholds: none in the reference (`karma.conf.js` only
  reports), none here.

**Proposed consequence:** contained. A read-only client-side page over the mock back end in `localStorage`: no
real data, money, security or other teams' code; no file matches the consequence paths.

### Separate card proposed

"Cases: open a new case page" (risc-lab-svelte): the reference's `case-create.component` at `/cases/new`; passes
`e2e/cases.spec.ts`'s three "Opening a case" specs and the `/cases/new` smoke row. Link: none (`follows` in the
sense of independent: neither waits on the other). Backlog is a person's stage, so the person makes it:
`relay card create RISC --title "Cases: open a new case page" --description "Port the reference's /cases/new page (case-create.component), keeping every user flow and UI: e2e/cases.spec.ts 'Opening a case' (3 specs) and the /cases/new smoke row."`

### Decisions I took (SA-3)

- `cases.list` is written as RISC-36's line, not imported from its branch: the card does not wait on RISC-36,
  and the merge keeps one copy.
- The golden is made from the old code run under Node with Angular's router replaced by a recorder, as RISC-29's
  date golden ran Angular's own `formatDate`: a checker can rerun it.
- The page-spec projects get their own grep, as RISC-47's, because RISC-16's and RISC-36's acceptance tests pin
  the top-level grep and the `test:e2e` script.

### Fresh reader (exit criterion)

Archie (fresh context, started by the card lead) read the design and criteria against the old code; five findings,
all resolved above:
1. Subject link opens the customer placeholder: Known difference 2.
2. `+` in a search decodes differently: Known difference 3.
3. AC3 did not say at which level it compares: now the decoded names and values, in order, with a space and a `+`
   in the inputs and the one exclusion named.
4. The page must use the alert queue's shallow-routing pattern (`caseSearch` in `App.PageState`): in the design.
5. Assignee choices filter on role only (AC4 now names an inactive user); Status select in the table view only: in
   the design. Also: the new projects' names and grep must not collide with RISC-47's pinned ones (design), and
   AC2 names `ref-mobile.spec.ts` as byte-identical to the reference's `mobile.spec.ts`.

### Answer and outcome (Plan), ripley (lead-rajat.manik), 2026-12-18

RISC-Q94, answered by rajat.manik on 2026-12-18 08:26 UTC:

1. Criteria AC1 to AC5: **agreed**, with AC3 as revised above (no exclusion for `+`). They are the person's
   criteria from here on; this section is their record (the card's description is not edited). Known differences
   1 and 2: **intended, until their pages land**. Known difference 3: **not intended**: a typed `+` must search as
   the old app does. Design change: `listQuery` maps `+` in `q` to a space (old request decoded as `a b`); the
   address and the search box keep the `+`. The AC3 golden includes `a+b` with no exclusion.
2. Separate card "Cases: open a new case page": **yes**; it exists as RISC-52 (created by the person, in Ready).
3. Consequence: **contained, one verifier**.

Consequence: contained (read-only client-side page over the in-browser mock back end; no real data, security, money or other teams' code)

Roadmap tasks on the card's checklist (Relay): 1 to 5 as the Roadmap above.

Fresh reader: Archie's five findings stand resolved; the person's answer changed only Known difference 3 and
AC3's exclusion, which the design now covers.

## Test design, Tess (tess, lead-rajat.manik), 2026-12-18

Written for the card lead (Ripley), before any build, on `card/RISC-51`. No page, `case-list.ts` or `cases.list` here.

### Finding first: Known difference 3 does not exist under the reference's Angular

The golden below is the old component run under the reference's own Angular (15.2.10, its `package-lock.json`). There,
`HttpUrlEncodingCodec` sends a typed `+` as `%2B` (Angular 14 dropped `+` from the characters it leaves raw; the
installed `@angular/common/fesm2020/http.mjs` keeps only `@ : $ , ; = ? /`), and the old mock reads
`req.params.get('q')` (the `HttpParams` object, `fake-backend.interceptor.ts` line 37), not the URL. So the old
app searched for `a+b` as typed: the old request is `q=a%2Bb`, decoded `a+b`. That is what the new shared `toQuery`
already sends. The Plan's premise ("Angular sent `+` raw, the mock read a space") is wrong, and the design change
"`listQuery` maps `+` to a space" would *break* AC3: the stand-in with that one change fails 3 tests (address
"q with a plus (%2B)", changes "search with a plus" and "search with a plus and a space"). The person's answer
(RISC-Q94: "a typed `+` must search as the old app does", no exclusion) and AC3's wording are kept as written: the
tests compare with what the old code does. For the lead to take to the person: drop the `+`-to-space mapping;
Known difference 3 is no difference.

### Criterion, test, where it runs

| Criterion | Test | Runs in |
|---|---|---|
| AC1 | `tests/acceptance/RISC-51-AC1-case-list-specs.test.mjs` (7 tests): `e2e/cases.spec.ts` blob `88a95283…` and its 22 titles; `caseListSpecs` declared, every line ends in `$`; projects `case-list-desktop` and `case-list-phone` select the five "Case list" specs and no "Opening a case", case-detail, `/cases/new` or `/cases/CS-02051` title; no other list (pageSpecs, alertQueueSpecs, caseDetailReadSpecs, onboardingSpecs, deferredSpecs) takes them; `cases.spec.ts` only in the desktop project; the top-level grep, the four existing projects and `test:e2e` stay. That the five pass: the pipeline's E2E step (observed). | `node --test` (pipeline "Acceptance") |
| AC2 | `tests/acceptance/RISC-51-AC2-auth-smoke-phone-specs.test.mjs` (4 tests): `auth.spec.ts`, `resilience.spec.ts`, `ref-mobile.spec.ts` byte for byte (blobs `6be7e164…`, `8936da6c…`, `23b25e72…`); the case-list projects select exactly the session test, the `/cases` smoke row and the `/cases` phone row out of every title of those three files; auth and resilience on desktop, the phone spec on the phone project; no other list takes them, the main run keeps the two deferred lines. That the three pass: the pipeline's E2E step (observed). | `node --test` |
| AC3 | `src/acceptance/risc-51/AC3-case-list-requests.spec.ts` (254): golden sanity (1), `DEFAULTS` (1), per address `parseFilters` and `listQuery` (64 + 64), per change the address written and the filters and request on it (62 + 62). `src/acceptance/risc-51/AC3-case-list-service.svelte.spec.ts` (127): `cases.list(listQuery(parseFilters(...)))` is one `GET /api/cases` whose decoded query equals the old request, for all 126 addresses (64 inputs + 62 addresses written), and the `AbortSignal` reaches `api.get`. | Vitest `server` (node); Vitest `client` (Chromium) |
| AC4 | `src/acceptance/risc-51/AC4-case-list-rules.spec.ts` (43): golden seed tied to this app's seed (1), `isOverdue` over 36 status x due-date rows and all 55 seeded cases (37), `BOARD_COLUMNS` (1), `column` over the seed for 7 statuses and an empty list (1), `assigneeOptions` over the seed users and one user per role active and inactive (2), `NEW_CASE_ROLES` (1). | Vitest `server` |
| AC5 | `tests/acceptance/RISC-51-AC5-tests-unchanged.test.mjs` (2): no test file changed or removed against main's tip; the six card test files present, every test (including `it.each`) named `AC<n> ...`. `npm run check`, `typecheck:e2e`, `build`, every test and the pipeline: observed on the last commit. | `node --test`; the pipeline |

Not shown by a test (observed instead): the assignee select's three fixed choices ("Anyone", "Assigned to me",
"Unassigned") before the users, and that the page puts its "New case" link behind `NEW_CASE_ROLES` (AC1's e2e shows
the analyst side only), and that the Status select shows in the table view only (AC1's "board view" spec reaches it):
page markup, read in Review and probed by Verify.

### The golden (AC3 and AC4)

`src/acceptance/risc-51/AC3-case-list-golden.json`, written by `docs/cards/RISC-51-sbs/build-golden.mjs`. It runs the
old `CaseListComponent` itself (transpiled from risc-lab `cba2465`, created with `new` and its real `ngOnInit`,
`update`, `clearFilters`, `isOverdue`, `column`, `users$`) inside a real Angular 15.2.10 injector: the real `Router`
(`provideRouter`, location mocks) writes the address, the real `HttpClient` with `HttpClientTestingBackend` records
the request the old `CaseService.list` / `toParams` / `HttpParams` builds. Nothing of Angular is stubbed. Inputs:
64 addresses (defaults, each filter and status, board view, `status=all`, empty values, repeated keys, odd `page`,
`pageSize` and `dir`, and `q` with a space as `%20` and as `+`, `%2B`, `&`, `=`, `@`, `:`, `/?`, `,;`, `$`, `%`, `#`,
unicode, an emoji), 62 filter changes (every patch the old template makes: view buttons, search, Status, Case type,
Priority, Assignee, Overdue, sort headers, page, page size; and "Clear filters" in table and board view), 91 overdue
inputs, 8 seed users and 8 role-table users. Per input: the parsed filters, the request's raw query and decoded
parameters in order, and for changes the address raw and decoded. The builder checks that the live component's
request after each change equals a fresh load of the written address.

Rerun (scratch folders only; nothing is installed in either repository):

```
mkdir -p <scratch>/ng && cd <scratch>/ng && npm init -y && npm i @angular/core@15.2.10 @angular/common@15.2.10 \
  @angular/router@15.2.10 @angular/compiler@15.2.10 @angular/platform-browser@15.2.10 rxjs@7.8.2 zone.js@0.12.0 typescript@4.9.5
node docs/cards/RISC-51-sbs/build-golden.mjs <risc-lab at cba2465> <scratch>/ng/node_modules <scratch>/out <golden.json>
```

Rerun twice into a fresh folder: byte-identical (sha256 `eeb270f3…c7e1db`).

### What the build must export (`src/routes/(app)/cases/case-list.ts`, `src/lib/core/services/cases.ts`)

As the Plan's design names them; the shapes are in `src/acceptance/risc-51/modules.ts`:

- `DEFAULTS: CaseFilters`; `CaseFilters` = `q, status, priority, type, assignee, overdue, sort, dir, page, pageSize, view` (that order; `dir` kept as written).
- `parseFilters(params: Pick<URLSearchParams, 'get'>): CaseFilters`
- `filtersToSearch(filters: CaseFilters, patch: Partial<CaseFilters>): string` (`''` or `'?a=b&...'`)
- `clearSearch(filters: CaseFilters): string`
- `listQuery(filters: CaseFilters): ListQuery` (its entries, with `undefined`, `null` and `''` left out, are the old request in order)
- `isOverdue(c: Pick<Case, 'status' | 'dueAt'>, now: number): boolean`
- `BOARD_COLUMNS: readonly string[]`
- `column<T extends Pick<Case, 'status'>>(items: readonly T[], status: string): T[]`
- `assigneeOptions(users: readonly User[]): User[]`
- `NEW_CASE_ROLES: readonly Role[]`
- `cases.list(query: ListQuery, signal?: AbortSignal)`: RISC-36's line (`api.get('/api/cases' + toQuery(query), signal ? { signal } : undefined)`).
- `playwright.pages.config.ts`: `export const caseListSpecs: RegExp[]` (the 8 titles, each ending `$`), projects
  `case-list-desktop` (`testMatch` `**/cases.spec.ts`, `**/auth.spec.ts`, `**/resilience.spec.ts`; `grep: caseListSpecs,`;
  `use: project('desktop').use`) and `case-list-phone` (`**/ref-mobile.spec.ts`; `grep: caseListSpecs,`; `use: project('mobile').use`).

### Step 3: each test can pass

A scratch copy of this commit with a stand-in `case-list.ts` (the old component's rules line by line, no `+`
mapping), RISC-36's `cases.ts` and the two projects above: RISC-51 AC1 and AC2 all pass, and RISC-11, 13, 15, 16, 29
and 47's acceptance tests still pass beside them (their AC5 diff checks need `.git`, absent from the copy); the three
Vitest files pass 424 of 424. Mutants of the stand-in (the sensitivity check Build should repeat on its own code):
`+` to space in `listQuery`: 3 AC3 tests fail; no page reset in `filtersToSearch`: 10; board page size 20: 10;
`sar_filed` counted as overdue: 3 AC4; inactive users dropped from `assigneeOptions`: 2 AC4; `status=all` sent: 2;
`page` parsed with `parseInt`: 4; `@` encoded as `%40` in the address: 0 (equivalent at the decoded level AC3 compares).

### Red run (this commit, local)

- `node --test tests/acceptance/RISC-51-*.test.mjs`: 14 tests, 7 pass (AC1 spec bytes and titles, the "no other run" checks, AC2 spec bytes and "no other run", AC5 x2), 7 fail, each with "playwright.pages.config.ts declares caseListSpecs" or "project case-list-desktop is declared".
- `npx vitest run src/acceptance/risc-51`: 424 tests, 2 pass (the golden's own sanity checks), 422 fail, every one with "/src/routes/(app)/cases/case-list.ts is missing (the RISC-51 port is not built yet)".
- Everything else: `node --test tests/acceptance/*.test.mjs` 105 tests, the 98 not this card's all pass; `npm run check` 0 errors, 0 warnings.
- `npm run typecheck:e2e`, `npm run build` and `tests/build` (2 of 2) pass. `npx vitest run` (every project): 1638 pass, 454 fail: the 422 above, and 32 of other cards' tests that timed out (5 s / 15 s) under the load of one full local run on this machine; those nine files rerun alone: 244 of 244 pass. The pipeline's run is the proof.
- The pipeline on this commit is read when the lead opens the draft pull request.

### The person's instruction (board note, rajat.manik, 2026-12-18 09:09 UTC), ripley

"A typed + is searched exactly as typed, as the old app does (Angular sends it as %2B). Follow Tess's AC3 tests at
30cb7f3; do NOT add any +-to-space mapping." This settles Tess's finding: the Plan's design line "`listQuery` maps
`+` in `q` to a space" and the matching text under Known difference 3 and Answer and outcome are **superseded**.
`listQuery` passes `q` as typed and the shared `toQuery` sends it as `%2B`; Known difference 3 is no difference.
AC3 is unchanged (no exclusion; compared with the old code's golden). Acked on the card.

### Red run in the pipeline, ripley

Draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/20. Pipeline on 3fec601 (tests as
30cb7f3, plus this card file): https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50263728483,
**failed** at "Acceptance checks": 113 tests, 106 pass, 7 fail, the 7 being RISC-51 AC1 (5) and AC2 (2), each for
the missing `caseListSpecs` and case-list projects. The pipeline stops at that step, so the AC3 and AC4 Vitest files
are not reached there; their red is Tess's local run above (422 of 424 fail, each for the missing `case-list.ts`).

## Build, the card lead (ripley, lead-rajat.manik), 2026-12-18

### In one paragraph

The `/cases` placeholder is replaced by the old case list: `case-list.ts` holds the old component's rules line by
line (no `+` mapping, per the person's note), `cases.list` is RISC-36's line, and `+page.svelte` is the old template
on the shared components with the alert queue's shallow-routing pattern (`caseSearch` in `App.PageState`).
`playwright.pages.config.ts` adds `caseListSpecs` and the `case-list-desktop` / `case-list-phone` projects. No test
was changed. Main (RISC-30) was merged in at f7d24dc so the branch is current; the merge was clean.

### Roadmap (tasks; Relay here has no `card task`, so they are kept here)

1. Acceptance tests first: done in Test design (30cb7f3).
2. `cases.list`, `case-list.ts`, AC3 and AC4: done, 4a18dd2 and c982410 (`dir` typed for `ListQuery`, value unchanged).
   Vitest `src/acceptance/risc-51`: 424 of 424 pass locally.
3. The page (table, filters, sorting, paging, error, empty, loading): done, 4a18dd2.
4. Board view, "New case" behind `NEW_CASE_ROLES`, the page-spec projects: done, 4a18dd2. The eight specs pass
   locally (`playwright test -c playwright.pages.config.ts --project case-list-desktop --project case-list-phone`).
5. Pipeline and sensitivity: below.

### Decisions I took (SA-3)

- `CASE_STATUS_ORDER` is repeated in `case-list.ts` (the six statuses of the old `utils/workflow.ts`) rather than
  added to `reference.ts`'s door, to keep the change to this page's files.
- The New case link is `href="/cases/new"` (the old relative `routerLink="new"`, same address).

### Sensitivity check (scratch copy of c982410, Vitest `server` project over `src/acceptance/risc-51`)

| Mutant in `case-list.ts` | Tests failing |
|---|---|
| `sar_filed` counted as overdue | 3 |
| board page size 20 | 10 |
| no page reset in `filtersToSearch` | 10 |
| `status=all` sent | 2 |
| analysts kept in `assigneeOptions` | 2 |

Each mutant is caught, with Tess's counts; the original was restored and the copy left in the scratch folder.

### Compared, Not compared, Known differences

- Compared: 64 addresses and 62 filter changes against the old component run under Angular 15.2.10 (filters read,
  request parameters and values in order, address written, decoded); 91 overdue inputs, the board columns over the
  55 seeded cases, the assignee choices over the seed users and a role table; plus the reference's 8 e2e specs.
- Not compared: the assignee select's three fixed choices, the Status select only in the table view and the "New
  case" link for the three roles are page markup, read in Review (AC1's e2e covers the analyst side). Encoding of
  `@` in the address is compared at the decoded level only (equivalent).
- Known differences (agreed, RISC-Q94): 1. "New case" opens the `/cases/new` placeholder until RISC-52; 2. the
  Subject link opens the customer page (RISC-30 has now merged, so it is the real Customer 360). Difference 3 does
  not exist: a typed `+` is searched as typed, as the old app did.

### Runs on the final commit

The commit that adds this section is the card's last; its pipeline run (every acceptance test: the node checks,
Vitest with AC3 and AC4, and the E2E step with the eight case-list specs) is linked from the Build done comment
on the card and shown on the pull request's checks. No acceptance test runs outside the pipeline.
Local runs on c982410: `node --test tests/acceptance/*.test.mjs` 113 of 113; `npm run check` 0 errors;
`typecheck:e2e`, `build`, `tests/build` 2 of 2 pass; Vitest `src/acceptance/risc-51` 424 of 424; the case-list
projects 8 of 8.

## Build, round 2 after review, the card lead (ripley, lead-rajat.manik), 2026-12-18

Review of 800e4ad (Scully, send back) and the person's board note (rajat.manik, 10:26 UTC: fix both findings, then
remove each guard of `cases/+page.svelte` one at a time and add a test for any removal nothing catches). No app
code changed; tests and the golden only.

### Finding 1: AC3 compared the address decoded only (080daac)

- `AC3-case-list-requests.spec.ts` now also asserts the address string itself: `?` + the golden's `address.raw`
  (or `''`). A `URLSearchParams` encoder in `toSearch` now fails 5 tests (it passed all before).
- The golden had no `,` `;` or `$` in a search, so dropping those lines of `encodeQuery` still passed. One change
  is added to `build-golden.mjs` ("search with a comma, a semicolon and a dollar sign", `a,b;c$d`) and the golden
  re-recorded from the old component under Angular 15.2.10: 63 changes; every earlier entry byte for byte the same
  (the JSON diff is additions only). The golden's own sanity test counts 63 and checks the new input.
- Sensitivity: each of the five `encodeQuery` replacements removed, one at a time: each fails 1 test.
- Not changed, said here: the list request's raw query string (`toQuery`, RISC-24's shared helper, URLSearchParams)
  differs from Angular's HttpParams encoding (space as `+`, `=` as `%3D`); 19 of the golden's requests differ raw
  and none decoded. The request never leaves the browser and the mock back end reads it decoded, so it is not
  observable; AC3's request check stays decoded. Changing `toQuery` belongs to its own card (RISC-24 / RISC-36).

### Finding 2 and the guard sweep (eb5e09c, 647f1bc)

`src/routes/(app)/cases/page.svelte.spec.ts` (10 tests, Chromium; the pattern of RISC-29's customer list page
test) renders the page over a stand-in `$app/state` (`page-state.svelte.ts`: reactive `url` and `state`), a stub
case service whose answers the test settles by hand (it counts its request on the app's loading counter as
`api.ts` does), and a `goto` whose navigations the test lands by hand.

| Guard removed from `+page.svelte` (one at a time) | Page tests failing |
|---|---|
| `if (controller.signal.aborted) return` on an answer | 2 |
| the same on a failure | 1 |
| `return () => controller.abort()` | 3 |
| the signal passed to `cases.list` | 1 |
| `untrack` around the request | 10 |
| `loading = true` at each load | 1 |
| `error = ''` at each load | 1 |
| `current()` building on the pending address | 2 |
| `pending` cleared when its navigation lands | 1 |
| clearing only when the landed navigation is the pending one | 1 |
| the search box's `search` listener | 1 |

Each of the eleven is caught. Before this round the review found the first three uncaught by the unit suite and
the case-list e2e; the other eight were not run against the old tests. The original file was restored after each (`cmp` checked).

### Runs on the final commit (local; the pipeline is linked from the done comment)

`npm run check` 0 errors; `typecheck:e2e`, `build` pass; `node --test tests/acceptance/*.test.mjs` 113 of 113;
Vitest `src/acceptance/risc-51` and `src/routes/(app)/cases` 539 of 539; the case-list e2e projects 8 of 8.

## Build, round 3 after review, the card lead (ripley, lead-rajat.manik), 2026-12-18

Review of 32ab86f (Scully, send back) and the person's decision (rajat.manik, board note: fix groups 1 and 2 in
full; in group 3 add tests only for controls a person operates, the overdue checkbox, the sort headers and the page
size; static display, the customer link, board column count, "Due " prefix and due-date format, is left to Verify's
side-by-side and is not sent back for). No app code changed; tests only, in `src/routes/(app)/cases/page.svelte.spec.ts`
(9 tests added, 19 in all; the reference users read is now set per test).

| Fault (reviewer's line in `+page.svelte` at 32ab86f) | Test that catches it | Page tests failing |
|---|---|---|
| :214 `loading && !result` made `loading` | the first load shows the skeleton; a reload over a shown table does not | 1 |
| :218 `!error && result` made `result` | a failed reload over a shown table hides the table and shows only the error | 1 |
| :81 no `loading = false` on error | a failed first load shows the error and no skeleton | 1 |
| :114 no `preventDefault` | submitting the search form stays on the page (default prevented) | 1 |
| :58 `users = list` without `assigneeOptions` | the assignee select offers every user but analysts and admins, in order | 1 |
| :206 overdue toggle always `'true'` | the overdue checkbox turns the filter on, and off again | 1 |
| :230-238 each of the 7 sort headers' `onsortchange` removed (7 faults, one at a time) | each sort header sorts by its column | 1 each (2 for Priority) |
| :269 page size sent as `page` | the rows-per-page select sets the page size and goes back to page 1 | 1 |

All 14 faults, applied one at a time to the page and the original restored after each (`cmp` checked), are caught.
Not tested, by the person's decision: the customer link path (:245), board column count (:278), "Due " (:286) and
the due-date format (:258).

### Runs on the final commit (local; the pipeline is linked from the done comment)

`npm run check` 0 errors; `node --test tests/acceptance/*.test.mjs` 113 of 113; Vitest `src/acceptance/risc-51`
and `src/routes/(app)/cases` 548 of 548. No app code changed in this round, so the e2e specs are the pipeline's
run on this commit (its E2E step runs the eight case-list specs).

## Build, round 4 after review, the card lead (ripley, lead-rajat.manik), 2026-12-18

Review of 8e7f1c1 (Scully, send back: the pager's next and previous at :268, Clear filters at :221) and the person's
instruction (rajat.manik, board note and the run's Note: fix both, then list every control a person operates on
`cases/+page.svelte` and make sure each has a test that fails when it is broken; static display stays out of scope).
No app code changed; tests only, 9 added to `src/routes/(app)/cases/page.svelte.spec.ts` (28 in all), in ac41418.

### Every control on the page, and the test that catches it broken

Each fault was applied to `+page.svelte` alone, the page tests run, and the file restored from git after each.

| Control | Fault | Test that catches it |
|---|---|---|
| View: Board | onclick made a no-op | the view switch (new) |
| View: Table | onclick made a no-op | the view switch (new) |
| New case | href `/cases`; shown to every role | New case links to /cases/new by role (new) |
| Search form | onsubmit removed (preventDefault: round 3) | submitting the search form |
| Search box's own search event | listener removed | the search box's own "search" event |
| Status select | onchange no-op | the selects (two new tests) |
| Case type select | onchange no-op | the selects (new) |
| Priority select | onchange no-op | the selects (new) |
| Assignee select | onchange no-op (options: round 3) | the selects (new) |
| Overdue only | always 'true' | the overdue checkbox |
| Try again | onretry removed | a failed load ... Try again loads the same filters |
| Clear filters | onclick removed; board not kept | Clear filters, two tests (new) |
| Sort headers (7) | onsortchange removed (round 3, Due re-run) | each sort header |
| Pager Previous / Next | onpagechange no-op; page off by one | the pager's Next and Previous (new) |
| Rows per page | onpagesizechange no-op | the rows-per-page select |
| Case link in a row; card on the board | href `/cases` | a case opens from its row; from its card (new) |

All 20 faults caught. Out of scope, by the person's decision: the customer link, board column count, "Due " and the
date format (static display, Verify's side-by-side).

### Main merged in (6592484)

Main gained RISC-36 after round 3, so AC5 (no existing test changed or removed, against main's tip) counted RISC-36's
tests as removed. Merged main in; one text conflict in `src/lib/core/services/cases.ts`, as Assess foresaw: both
sides held the same `list`, so main's version is kept with a line that this page reads it.

### Runs on the final commit (local; the pipeline is linked from the done comment)

`npm run check` 0 errors; `node --test tests/acceptance/*.test.mjs` 122 of 122; Vitest `src/acceptance/risc-51`,
`src/routes/(app)/cases` and `src/acceptance/risc-36` 586 of 587 together, the one a 5 s timeout loading the seed
module under this host's load (AC4 seed inputs); `src/acceptance/risc-51` alone 427 of 427, twice. E2E: the pipeline.

## Build, round 5 after review, the card lead (ripley, lead-sandeep.kumar), 2026-12-21

Review of 455d4e0 (Scully, send back: the filter controls show the address's state and nothing checks it). No app
code changed; tests only, 2 added to `src/routes/(app)/cases/page.svelte.spec.ts` (30 in all), in 84b0f56:
"a link with every filter set opens with each filter control showing it" (q, status, type, priority, assignee U2 from
the reference users, overdue) and "a link with the other values of each filter ... and no filter shows the defaults"
(all, kyc, low, unassigned; then a plain /cases shows active and empty controls). Acceptance tests unchanged.

### Sensitivity (each binding removed from `+page.svelte` alone, page tests run, file restored)

| Binding removed | Caught by |
|---|---|
| :155 search box `value={filters.q}` | both new tests |
| :160 status `value` | both new tests |
| :168 type `value` | both new tests |
| :177 priority `value` | both new tests |
| :190 assignee `value` | both new tests |
| :205 overdue `checked` | the first new test |

6 of 6 caught. Script: the scratch folder's `scripts/sensitivity.py`; output `sensitivity-r5.log`.

### Main merged in (b8262d0)

Main gained RISC-48 (case detail actions). Two conflicts, both kept from both sides: `playwright.pages.config.ts`
keeps `caseListSpecs` and RISC-48's `caseDetailActionSpecs` and all three projects (case-actions-desktop,
case-list-desktop, case-list-phone); `src/lib/core/services/cases.ts` is main's (the writes added) with the line that
this page reads the same `list`.

### Runs on the final commit (local; the pipeline is linked from the done comment)

`npm run check` 0 errors; `npm run typecheck:e2e` clean; `npm run build` done; `node --test tests/acceptance/*.test.mjs
tests/build/*.test.mjs` 131 of 131; `npm run test:unit` 2230 of 2230 (111 files). E2E: the pipeline.

## Verify, Verify (Tess), 2026-12-21

Verdict: ACCEPT. One verifier (the person's answer: contained, one verifier). Briefed from the card's description and
the person's answered question only (criteria AC1 to AC5 as that question names them; known differences 1 and 3
accepted, 2 refused: a typed `+` searches as the old app did), `.prime/facts.md` and the repositories' build files.
No `Note:` line was in my brief.

Pipeline on the latest commit `77e1dae` (pull request #20): CI run 50733277715, success
(https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50733277715).
Red run: 50263728483 on `3fec601` (and 50263876105 on `9c07f7b`): the AC1 and AC2 checks fail; the acceptance step
failed first, so the unit step with AC3 and AC4 was skipped in those runs (their sensitivity is shown by M2 to M9 below).

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 the five reference "Case list" specs pass unchanged | e2e/cases.spec.ts "Case list" x5 in case-list-desktop; tests/acceptance/RISC-51-AC1-case-list-specs.test.mjs | 50733277715 | pass (5/5, 8 acceptance checks) |
| AC2 the session, /cases smoke and /cases phone specs | e2e/auth.spec.ts:75, resilience.spec.ts:28 /cases, ref-mobile.spec.ts:28 /cases; RISC-51-AC2-auth-smoke-phone-specs.test.mjs | 50733277715 | pass (3/3, 4 checks) |
| AC3 same request and address as the old code, by golden | src/acceptance/risc-51/AC3-case-list-requests.spec.ts (256), AC3-case-list-service.svelte.spec.ts (128) | 50733277715 | pass |
| AC4 the old list rules | src/acceptance/risc-51/AC4-case-list-rules.spec.ts (43) | 50733277715 | pass |
| AC5 existing tests unchanged, pipeline green | tests/acceptance/RISC-51-AC5-tests-unchanged.test.mjs (2); whole pipeline | 50733277715 | pass; unit 2230/2230, e2e 115+49+16+19+15 |

Side by side (black box, fresh clones): old = risc-lab `cba2465` under `ng serve` in node:18 (Docker); new = `77e1dae`
built and served with `vite preview` on Node 24; same login, en-US, UTC, desktop 1440x900, mock latency 0.
Script `RISC-51-verify/sbs.mjs`: 134 steps (66 addresses: every status, empty/bogus/duplicate values, `+`, `%2B`,
`%20`, `%25`, `, ; $`, unicode, page 0/-1/abc/2.5/99, pageSize 0/7/10/50/100, dir/sort/view odd values, board with
filters, empty result; 68 interactions: search typed with `+`, space, `% é & = #`, `@ :`, cleared; every Status, Case
type, Priority and Assignee choice; overdue on/off; each sort header once and twice, a non-sortable header; next,
previous, rows per page; Board/Table; Clear filters in table and board; case, customer, board-card and New case
links; Back; analyst, officer and admin personas). Compared per step: address, h1, every control's value and options,
active view, table headers with sort state, every row's text, board columns, link targets, pagination, empty and error
state, "New case" shown, console errors. Nothing masked. Result: 2 fields differ.
- `/cases/new` (New case link): old shows "Open a new case", new a placeholder. Accepted (known difference: the links
  that open placeholders for now).
- Opening the address `/cases?q=a+b`: the old app rewrites the address bar to `q=a%20b`; the new one leaves `q=a+b`.
  Same filters and same results. Not caused by this card: the same happens on `/alerts`, `/customers` and `/cases/new`
  (`RISC-51-verify/plus.mjs`), pages this change does not touch; it is the old Router re-serialising every address. No
  answer names it; it is outside AC1 to AC5 (the page writes the same addresses, by golden and by the live check
  below). Named in the accept question and raised as a risk on the card.
The `+` the person kept (`plus.mjs`, with two seeded cases titled "Probe a+b wire" and "Probe a b wire"): typing
`a+b`, `+`, `Probe a+b`, `a b` and `a%2Bb`, then reloading, gives the same address, search box and rows in old and
new (a+b finds only the `+` case, a b only the space case).

Instrument: the golden `AC3-case-list-golden.json` regenerated by my own path, the live old app in a browser calling
its own CaseListComponent `update()`/`clearFilters()` (Angular dev `ng` hook), reading the address bar as raw bytes
(`golden-check.mjs`: 64 addresses + 63 changes, 127/127 identical: raw address, filters before and after) and wrapping
the old CaseService's HttpClient.get to read the HttpParams it built (`golden-requests.mjs`: 123 requests identical as
wire string and decoded pairs; 4 changes that leave the address unchanged make no request in the old app, and the
golden holds that address's request). No mask or normalisation found in the golden.

Sensitivity (`bin/prime-sensitivity`, copies under my scratch folder; records `RISC-51-verify/M*.json`): 9 mutants,
9 killed.
- M1 undo the change (page, rules, service line back to main): the reference "Case list" specs, /cases smoke and phone
  rows fail (baseline green locally).
- M2 board page size 200 to 100: AC3 fails. M3 "All statuses" sends a status: AC3. M4 no page reset on update: AC3.
- M5 SAR-filed counted overdue: AC4. M6 admins offered as assignees: AC4. M7 admin loses "New case": AC4.
- M8 address writes a typed `+` unencoded: AC3 "search with a plus". M9 request sends `+` as a space: AC3 "search with a plus".

Gaps and disclosure: to place M1 I generated the undo diff with `git diff`, and its output printed the change's
source to my screen (pages `+page.svelte`, `case-list.ts`, `page-state.svelte.ts`). That was after the side-by-side,
the golden checks and mutants M2 to M9 were run and their results recorded; nothing after it changed a verdict. M2 to
M9 were placed by grepping single lines of `case-list.ts` and `cases.ts`.
Standing answers used: SA-2 (existing tests unchanged), SA-4 (accept means accept and merge).
