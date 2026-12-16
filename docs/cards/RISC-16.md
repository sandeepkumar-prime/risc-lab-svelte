# RISC-16: Alerts feature

Card: port the reference's alerts feature (alert service, alert queue, alert detail) to the new app, keeping every user flow and UI. Takes the alert service merged in from RISC-9. Slice of RISC-1.

## Assess, the card lead (lead-rajat.manik), 2026-12-15

### In one paragraph

The feature is two pages and one service in the reference (about 650 lines of Angular code and template). The new app already has everything under them except four shared parts that other open cards are building: the mock back end answers every alert call (ported by RISC-8, its unit spec passes), the shell routes `/alerts` and `/alerts/:id` to placeholders (RISC-15), and most UI components exist. The 25 reference alert specs pass on the reference and all 25 fail on the new app today. The card is too big for one slice: I propose two, the queue first, then the detail page.

### Where the application sits

- New app: `risc-lab-svelte`, worktree `.prime/tmp/RISC-16/work` on `card/RISC-16`, made from main `eaaa682`.
- Reference (read only): `risc-lab` at `cba2465`, `/mnt/d/projects/AI-Labs/prime-plugin-test/risc/risc-lab`.
  - `src/app/core/services/alert.service.ts` (38 lines): list, get, assign, setStatus, bulkAssign, addNote, escalate over `/api/alerts`.
  - `src/app/features/alerts/alert-list.component.{ts,html}` (271 lines): the queue.
  - `src/app/features/alerts/alert-detail.component.{ts,html}` (347 lines): the investigation page.
  - `alerts.module.ts`: routes `''` and `':id'`.

### Baseline (before the change)

Main `eaaa682`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49481987791 (success): acceptance checks 51 pass, build output 2 pass, unit 969 pass (55 files), e2e 80 pass. `npm ci` and `npm run build` pass locally in the worktree (Node 24, `.nvmrc`).

### Commands (the new app's own)

`npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/acceptance/*.test.mjs`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (builds and previews on 4317 itself; with `BASE_URL` it uses a server started elsewhere). The pipeline is `.github/workflows/ci.yml`, job `ci`, in that order.

### Change map

- Lands in:
  - new `src/lib/core/services/alerts.ts`: the alert service over `api` (`src/lib/core/http/api.ts`), promise based like `dashboard.ts`; `toParams` from `http-params.ts`.
  - `src/routes/(app)/alerts/+page.svelte`: the queue (replaces the placeholder).
  - `src/routes/(app)/alerts/[id]/+page.svelte`: the detail page (replaces the placeholder).
  - `playwright.config.ts`: the alerts lines of `deferredSpecs` go, each in the slice that turns its spec on.
  - new `e2e/alerts.spec.ts`: the reference's, byte-identical (as RISC-11 and RISC-15 did).
- Uses, existing on main: `PageHeader`, `Icon`, `EmptyState`, `ErrorState`, `Skeleton`, `SortHeader`, `Pagination`, `Modal`, `Avatar`, `RiskScore`, `Tabs`; `money`, `relativeTime`, `flag`, `isPast` (`src/lib/format.ts`); `SCENARIO_LABEL` (`core/utils/workflow.ts`); reference data users, toast, auth (`core/services`); query-string state through SvelteKit `goto` and `page.url`.
- Uses, not on main yet (dependencies):
  - `statusLabel`: RISC-27 (Offered, awaiting a person's accept and merge).
  - `Badge`, `countryName`, `Notes`, `Timeline`, `withLoadState`, `dateTime` ('MMM d, y, HH:mm'): RISC-28 (Build).
  - Date formats 'medium', 'MMM d', 'MMM d, y', 'MMM d, HH:mm', 'MMM y': no card owns them; risk RISC-33 asks whether RISC-29 builds the shared formatter (open, default yes).
  - Case list for "add to existing case" (detail page only): no case service on main; the detail calls `GET /api/cases?customerId=&status=active&pageSize=50` itself, or the cases card's service if it lands first.
- Entry points: a person opens `/alerts` (sidebar, dashboard KPI, account menu "My open alerts", rule editor "View alerts") or `/alerts/:id` (queue, search, notifications). What runs it: the static build served by `vite preview` (pipeline) or any static host; there is no job or scheduler. On success a page renders from the mock API kept in `localStorage`; a write (assign, close, escalate, note, bulk assign) changes the mock database and toasts; on failure a read shows the error state with "Try again", a write toasts "Action failed" (RISC-12's api) and leaves the page as it was; a rejected token sends the person to `/login?expired=1` (RISC-11).
- Tests: `src/lib/core/mock/mock-api.alerts-cases.spec.ts` already covers the back end; this card adds the reference e2e spec and its own acceptance tests.

### Change readiness

`prime:change-readiness --intent` with the three files: **proceed with review**. Its reasons "no CI gate" and "area not known" are because the worktree folder is named `work` and no codebase assessment exists for it; the repository has the `ci` pipeline required on main. Card: `/root/.readiness/work/changes/port-alerts-feature-pages-and-servic-2026-12-15.md`.

### The old app's gates

In `.prime/facts.md` (Reference gates, written by RISC-27's Assess); nothing new to add.

### Side-by-side

The reference's `e2e/alerts.spec.ts`, unchanged, run against each app (desktop project):

| | Reference `cba2465` | New app main `eaaa682` |
|---|---|---|
| Alert queue (13) | 13 pass (RISC-6 baseline, `docs/cards/RISC-6-e2e-baseline.txt`) | 13 fail |
| Alert investigation (12) | 12 pass | 12 fail |

Input count 25, differences 25, one group: the placeholder page has none of the feature (16 "element not found", 8 click timeouts, 1 select timeout; for example "Alert queue › filters by scenario": the Status combobox is not there). Log: `.prime/tmp/RISC-16/logs/sbs-alerts-new.log` in the programme folder. Also tied to this card in `playwright.config.ts` `deferredSpecs`: auth "returns to the originally requested page after sign-in" and "a token the API rejects ends the session and explains why"; mobile "/alerts has no horizontal page scroll", "/alerts/AL-00051 has no horizontal page scroll", "alert triage is possible on a phone". The dashboard, rules, cases and customers specs that drill into the queue stay with their own cards.

### INVEST and slices (`prime:slicing`)

Not one slice: about 600 lines of Svelte against the 400-line limit, two pages a person can each try, and four dependencies on open cards. Proposed split, one component at a time, each leaving main working:

1. **RISC-16, alert queue** (this card): the alert service (all seven calls, since RISC-9 merged it here) and `/alerts`: filters and search kept in the URL, sorting, paging, the empty and error states, select and select-all of open alerts, bulk assign; the detail route stays a placeholder. Turns on the 13 queue specs, auth "a token the API rejects…" and mobile "/alerts has no horizontal page scroll". About 300 lines. Needs `statusLabel` (RISC-27) and `Badge` (RISC-28), and the 'medium' and 'MMM d' dates.
2. **New card, alert investigation**: `/alerts/:id`: overview, transactions, notes and history tabs, customer panel, assign to me and reassign, close as false or true positive, escalate to a new or existing case. Turns on the 12 investigation specs, auth "returns to the originally requested page…", mobile "/alerts/AL-00051…" and "alert triage is possible on a phone". About 330 lines. Needs RISC-28's `Notes`, `Timeline`, `countryName`, `dateTime`.

### First slice: open questions (each with my default)

- Build order: Plan and Test design go ahead now; Build starts once RISC-27 and RISC-28 are on main (default), rather than copying `Badge` or `statusLabel` here.
- Dates: the queue needs 'medium' (row title) and 'MMM d' (due). Default: reuse the shared formatter if RISC-29 has merged it when Build starts; otherwise add the two formats beside RISC-28's `dateTime` in `src/lib/format.ts`, the one place RISC-33's option 1 names, so no page writes its own.
- Consequence: contained (client-side pages over the mock back end; no real data, money, security or other teams' code).

### Decisions for Plan (each with my default)

1. The split above: two cards, the queue here first (default yes).
2. Build waits for RISC-27 and RISC-28 to merge (default yes).
3. Criteria for slice 1, written in Plan.
4. Consequence: contained.

### Checkpoint (2026-12-15, after Assess)

- Learned: see above. The side-by-side ran the reference spec copied in as a scratch file against `vite preview` on port 4416 with `BASE_URL`; the file was removed and is not committed.
- Decided: none beyond the defaults proposed for Plan.
- Open: Plan is full (RISC-29, limit 1), so the card waits in Ready to plan, released. RISC-27 (Offered) and RISC-28 (Build) are not on main; RISC-33 is open.
- Next: a card lead takes the card into Plan when it has room: design and roadmap for slice 1, a fresh reader, then one question (split, criteria with the reference gates, build order and dates, consequence contained).

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-16

Resumed from the Assess checkpoint when Plan had room. Main merged into `card/RISC-16` (now with RISC-27's `statusLabel`). RISC-28 (`Badge`, `withLoadState`) is in Offered, not merged; RISC-29 (Build) carries a shared `formatDate(value, pattern)` in `src/lib/format.ts`, the old `date` pipe, which is RISC-33's option 1.

This plan is for slice 1, the alert queue. Slice 2 (the investigation page) gets its own card once a person agrees the split.

### Design

- **Service** `src/lib/core/services/alerts.ts`: the reference's `AlertService`, all seven calls (`list`, `get`, `assign`, `setStatus`, `bulkAssign`, `addNote`, `escalate`) over RISC-11's `api` with `toQuery` from `http-params.ts`, promise based like `dashboard.ts`. Same URLs, methods and bodies as `alert.service.ts`. Slice 2 uses the other five calls.
- **Filters as pure code** `src/lib/features/alerts/alert-filters.ts`: `DEFAULTS` (status `open`, sort `createdAt`, dir `desc`, page 1, pageSize 20), `parseFilters(URLSearchParams)`, `filtersToSearch(next)` (a value equal to its default is left out of the URL, and any change other than the page resets page to 1), `toListQuery` (`all` sends no status), `activeFilterCount`, `selectableIds` (only `new` and `in_review`), `isOverdue`. The same rules as `alert-list.component.ts`, unit tested without a browser.
- **Page** `src/routes/(app)/alerts/+page.svelte` replaces the placeholder: the same markup, classes and texts as `alert-list.component.html`, since RISC-14's stylesheet styles them and the specs find elements by role, label and text. State comes from `page.url` (`$app/state`). A change of filter, sort, page or page size calls `goto('?' + search, { keepFocus: true, noScroll: true })`. Refresh and "Try again" reload without changing the URL. The load reads with `$effect` on the URL and a refresh counter, and a newer load replaces an older one, as `switchMap` did. Keep the old rows while loading, with `is-loading` on the table. Selection is a `SvelteSet`. It drops the ids that are no longer on the page after each load. Bulk assign uses `Modal` with the users from `referenceData.users()` (active, not admin) and calls `alerts.bulkAssign`. It shows the toast "Alerts reassigned" / "N alert(s) updated.", clears the selection, closes the modal and reloads. On an error it only clears busy, because the api has already shown "Action failed". Components: `PageHeader`, `Icon`, `ErrorState`, `Skeleton`, `EmptyState`, `SortHeader`, `Pagination`, `Avatar`, `Modal`, `Badge` (RISC-28). Formatting: `money`, `relativeTime`, `statusLabel`; the created-at title 'medium' and the due 'MMM d' through the shared `formatDate` (RISC-29). The page writes no date code of its own.
- **Detail route** `/alerts/[id]` stays a placeholder until slice 2. A row's ID link still goes to `/alerts/AL-…`.
- **E2E** `e2e/alerts.spec.ts` is the reference's, byte-identical. In `playwright.config.ts`, `deferredSpecs` loses the alerts lines this slice turns on: auth "a token the API rejects…" and mobile "/alerts has no horizontal page scroll". It gains, by title and tagged with slice 2, the 12 "Alert investigation" specs and the queue's "clicking an alert ID opens its detail page", which needs the detail page's `AL-00051` heading (Known differences 2). Auth "returns to the originally requested page…", mobile "/alerts/AL-00051…" and "alert triage is possible on a phone" stay deferred and are tagged with slice 2.
- **Acceptance checks** `tests/acceptance/RISC-16-ACn-*.test.mjs`, the pattern RISC-11 to RISC-27 used: the spec matches the reference byte for byte, the deferred list matches exactly, and the existing tests are unchanged against main's tip.

### Roadmap

1. Test design: copy `e2e/alerts.spec.ts`; edit `deferredSpecs` as above; unit specs for `alert-filters.ts` and `alerts.ts` (URLs, methods, bodies through a stubbed `api`); acceptance checks named `RISC-16-ACn-…`; draft pull request; pipeline red on the new tests.
2. `alerts.ts` and `alert-filters.ts`, unit specs green.
3. The queue page: toolbar, filters in the URL, table, sorting, paging, the empty, error and loading states.
4. Selection, select-all of open alerts, bulk assign modal.
5. All commands and the pipeline green on the last commit; sensitivity check; ready for review.

Build waits until RISC-28 (`Badge`) and RISC-29 (`formatDate`) are on main (Question item 3).

### Known differences (the person's to categorise; my proposed category)

1. **`/alerts/:id` stays a placeholder** until slice 2. Proposed: **outside the agreed inputs** of this slice.
2. **Not run by the harness until slice 2**: the 12 "Alert investigation" specs, the queue's "clicking an alert ID opens its detail page" (the link and URL work in slice 1, but the spec checks the detail page's heading), auth "returns to the originally requested page after sign-in", mobile "/alerts/AL-00051 has no horizontal page scroll" and "alert triage is possible on a phone". Each is deferred by title and names slice 2.

Nothing else differs as a person sees it. The query-string keys and defaults, texts, labels, toasts, columns, the select-all rule and the overdue rule are the reference's.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1 The reference's `e2e/alerts.spec.ts` is in the app with content unchanged from risc-lab `cba2465`. In the pipeline, its 12 "Alert queue" specs other than "clicking an alert ID opens its detail page" pass, and so do auth "a token the API rejects ends the session and explains why" and mobile "/alerts has no horizontal page scroll". The specs named in Known differences 2 are left out by title, each naming the investigation card.
- AC2 The alert queue at `/alerts` keeps the reference's behaviour. Search and the status, priority, scenario and assignee filters live in the URL, survive a reload, and can be cleared with a count. It sorts by column header and pages with a choice of page size. It shows the reference's loading, empty ("No alerts match these filters") and error ("Try again") states. Rows show the same columns, badges, amounts, assignee, created time and due date, or "Overdue". Refresh reloads.
- AC3 Only open alerts (new, in review) can be selected, singly or all on the page. Bulk assign sets the chosen analyst, or unassigns, for every selected alert, toasts "Alerts reassigned" with the count, clears the selection and reloads. A failed bulk assign leaves the selection and the page as they were.
- AC4 The alert service makes the reference's seven calls (list, get, assign, set status, bulk assign, add note, escalate) with the same methods, URLs and bodies.
- AC5 `npm run check`, `npm run typecheck:e2e` and `npm run build` pass. The existing tests are unchanged and pass. The new tests pass. The pipeline passes on the last commit.

Reference gates (`.prime/facts.md`):
- Type checking (reference `tsconfig.json`, strict, `strictTemplates`): in AC5, through `npm run check` (svelte-check) and `npm run typecheck:e2e`.
- Unit and e2e runners: as RISC-7 set them (Vitest, Playwright `playwright.config.ts`), in AC1 and AC5.
- Linting: none in the reference, none here.
- Coverage thresholds: none in the reference (`karma.conf.js` only reports), none here.

Proposed consequence: contained (a client-side page over the mock back end in `localStorage`: no real data, money, security or other teams' code).

### Decisions I took (SA-3)

- Filter rules in a pure module, so they are unit tested apart from the page and slice 2 does not need them.
- All seven service calls in this slice, as Assess proposed (the service came whole from RISC-9). The unit tests cover all seven now.
- Acceptance test names `RISC-16-ACn-…`, as earlier cards.
