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
