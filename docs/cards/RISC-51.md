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
