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

I resumed from the Assess checkpoint when Plan had room and merged main into `card/RISC-16`, so the branch now has RISC-27's `statusLabel`. Two other cards matter here:

- RISC-28 has `Badge` and is in Offered, not merged.
- RISC-29 is in Build. It carries a shared `formatDate(value, pattern)` in `src/lib/format.ts`, the old `date` pipe (RISC-33's option 1). It also adds the second Playwright run for page specs (`playwright.pages.config.ts`, `pageSpecs`).

This plan is for slice 1, the alert queue. Slice 2 (the investigation page) becomes its own card once a person agrees the split.

### Design

**Service.** `src/lib/core/services/alerts.ts` ports the reference's `AlertService`, all seven calls: `list`, `get`, `assign`, `setStatus`, `bulkAssign`, `addNote`, `escalate`.
- It goes over RISC-11's `api` with `toQuery` from `http-params.ts`, and is promise based like `dashboard.ts`.
- It uses the same URLs, methods and bodies as `alert.service.ts`.
- `list` takes an optional `signal`, so a newer load aborts an older one, as `switchMap` did and as `dashboard.search` does.
- Slice 2 uses the other five calls.

**Reference data reaches the mock.** `src/lib/core/services/reference-data.ts:123` builds the service with plain `fetch`, so `/api/users` never reaches the mock API. Under `vite preview` it gets `index.html` and the user list comes back empty. The fix: `createReferenceData(api.get)`, as the comment there intended. RISC-12's tests build their own instance with their own `get`, so they are unaffected.

**Filters as pure code.** `src/routes/(app)/alerts/alert-list.ts` follows RISC-29's `customer-list.ts` convention. It holds the same rules as `alert-list.component.ts` and is unit tested without a browser:
- `DEFAULTS`: status `open`, sort `createdAt`, dir `desc`, page 1, pageSize 20.
- `parseFilters(URLSearchParams)`.
- `filtersToSearch(next)`: a value equal to its default is left out of the URL, and any change other than the page resets page to 1.
- `toListQuery`: `all` sends no status.
- `activeFilterCount`, `selectableIds` (only `new` and `in_review`) and `isOverdue`.

**Page.** `src/routes/(app)/alerts/+page.svelte` replaces the placeholder. It keeps the same markup, classes and texts as `alert-list.component.html`, because RISC-14's stylesheet styles them and the specs find elements by role, label and text.
- **Title:** `<svelte:head><title>Alerts · RiskGuard</title>`, which RISC-15's title spec expects.
- **URL state:**
  - State comes from `page.url`.
  - A change of filter, sort, page or page size calls `goto(pathname + search, { keepFocus: true, noScroll: true })`.
  - "Clear (n)" and "Clear filters" go to the bare `/alerts`. That also drops sort and paging, as the reference's `queryParams: {}` did.
  - The page never rewrites the URL it is opened with. For example, "My open alerts" keeps `status=open&assignee=me`.
- **Search:** it updates `q` on submit and on the input's native `search` event (Enter, or the clear button).
- **Loading:**
  - Refresh and "Try again" reload without changing the URL.
  - The load is an `$effect` on the URL and a refresh counter.
  - The old rows stay while loading, with `is-loading` on the table.
  - The skeleton shows only before the first result.
  - The error state shows the api's message with "Try again".
- **Assignee filter:** "Anyone", "Assigned to me", "Unassigned", then the active users who are not admins, by name.
- **Selection:** a `SvelteSet`. After each load it drops the ids that are no longer on the page.
- **Bulk assign:** a `Modal` with "— Unassign —" and the same users shown as "name · team", calling `alerts.bulkAssign`.
  - On success: toast "Alerts reassigned" / "N alert(s) updated.", clear the selection, close the modal and reload.
  - On error: only clear busy. The api has already toasted "Action failed", and the modal and selection stay.
- **Components:** `PageHeader`, `Icon`, `ErrorState`, `Skeleton`, `EmptyState`, `SortHeader`, `Pagination`, `Avatar`, `Modal`, and `Badge` from RISC-28.
- **Formatting:** `money`, `relativeTime` and `statusLabel`. The created-at title ('medium') and the due date ('MMM d') go through the shared `formatDate` from RISC-29. The page writes no date code of its own.

**Detail route.** `/alerts/[id]` stays a placeholder until slice 2. A row's ID link still goes to `/alerts/AL-…`.

**E2E.**
- `e2e/alerts.spec.ts` is the reference's, byte-identical.
- `playwright.config.ts`'s `deferredSpecs` is not touched. RISC-15's and RISC-11's acceptance checks pin it, and SA-2 keeps them unchanged.
- I use RISC-29's mechanism instead:
  - `e2e/alerts.spec.ts` goes in the desktop `testIgnore`.
  - Its 12 queue titles (all but "clicking an alert ID opens its detail page") go in `pageSpecs` of `playwright.pages.config.ts`.
  - So do auth "a token the API rejects ends the session and explains why" and mobile "/alerts has no horizontal page scroll", the mobile one in the mobile project.
- Every other alerts title is not run until slice 2.

**The card's own e2e.** `e2e/risc-16-queue.spec.ts` covers what the reference specs do not:
- the loading skeleton and `is-loading`;
- the error state and "Try again", by failure injection through the mock's settings;
- Refresh;
- the columns and badges: customer risk "X risk", the rule code with its scenario label, the score line, the customer link;
- "Overdue" against the 'MMM d' due date, and the 'medium' title, with a fixed clock;
- unassign;
- a failed bulk assign keeping the selection and the modal.

**Acceptance checks.** `tests/acceptance/RISC-16-ACn-*.test.mjs`, the pattern of earlier cards:
- the spec matches the reference byte for byte;
- `pageSpecs` holds exactly the titles named in AC1;
- the existing tests are unchanged against main's tip.

### Roadmap

1. Test design:
   - copy `e2e/alerts.spec.ts`;
   - add the `testIgnore` entry and the `pageSpecs` titles;
   - write unit specs for `alert-list.ts` and `alerts.ts` (URLs, methods and bodies through a stubbed `api`) and for the reference-data wiring;
   - write `e2e/risc-16-queue.spec.ts`;
   - write the acceptance checks;
   - open the draft pull request; the pipeline goes red on the new tests.
2. `reference-data.ts` goes over `api.get`; `alerts.ts` and `alert-list.ts`; the unit specs go green.
3. The queue page: toolbar, filters in the URL, table, sorting, paging, and the empty, error and loading states.
4. Selection, select-all of open alerts, and the bulk assign modal.
5. All commands and the pipeline green on the last commit; sensitivity check; ready for review.

**Order:**
- Test design needs RISC-29 merged for `playwright.pages.config.ts`. It reuses that config and does not invent another.
- Build also needs RISC-28 (`Badge`) merged.
- RISC-28 and RISC-29 both change `src/lib/format.ts`. Whichever merges second resolves the conflict.
- Until both are on main, the card waits in Ready for test design (Question item 3).

### Known differences (the person's to categorise; my proposed category)

1. **`/alerts/:id` stays a placeholder** until slice 2. Proposed: **outside the agreed inputs** of this slice.
2. **Not run by the harness until slice 2:**
   - the 12 "Alert investigation" specs;
   - the queue's "clicking an alert ID opens its detail page". The link and URL work in slice 1, but the spec checks the detail page's heading.
   - auth "returns to the originally requested page after sign-in";
   - mobile "/alerts/AL-00051 has no horizontal page scroll";
   - mobile "alert triage is possible on a phone".

Nothing else differs as a person sees it. The query-string keys and defaults, texts, labels, toasts, columns, the select-all rule and the overdue rule are the reference's.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1: The reference's `e2e/alerts.spec.ts` is in the app with content unchanged from risc-lab `cba2465`. The pipeline's page-spec run passes these specs:
  - its "Alert queue" specs except "clicking an alert ID opens its detail page";
  - auth "a token the API rejects ends the session and explains why";
  - mobile "/alerts has no horizontal page scroll".

  The specs listed in Known differences 2 do not run until slice 2 of RISC-16.
- AC2: At `/alerts`:
  - search and the status, priority, scenario and assignee filters live in the URL, survive a reload, and clear with a count;
  - "Clear filters" returns to the bare address;
  - column headers sort the list, and paging offers a choice of page size;
  - a skeleton shows on the first load; an error shows its message and "Try again"; an empty result shows "No alerts match these filters";
  - Refresh reloads;
  - rows show the reference's columns: the ID with its score, the customer with its risk badge, the rule with its scenario, priority, amount, status, assignee or "Unassigned", the created time with the full date as its title, and the due date as 'MMM d', or "Overdue" for an open alert past due.
- AC3: Only open alerts (new, in review) can be selected, singly or all on the page. Bulk assign:
  - sets the chosen analyst, or unassigns, for every selected alert;
  - then toasts "Alerts reassigned" with the count, clears the selection and reloads;
  - if it fails, the selection and the dialog stay as they were.
- AC4: The alert service makes the reference's seven calls (list, get, assign, set status, bulk assign, add note, escalate) with the same methods, URLs and bodies. The users offered in the assignee lists come from the app's API, as in the reference.
- AC5:
  - `npm run check`, `npm run typecheck:e2e` and `npm run build` pass.
  - The existing tests are unchanged and pass, the build budgets among them.
  - The new tests pass.
  - The pipeline passes on the last commit.

**Reference gates** (`.prime/facts.md`):
- Type checking (reference `tsconfig.json`, strict, `strictTemplates`): AC5, through `npm run check` and `npm run typecheck:e2e`.
- Unit and e2e runners as RISC-7 set them (Vitest; Playwright `playwright.config.ts` and RISC-29's `playwright.pages.config.ts`): AC1 and AC5.
- Build budgets (reference `angular.json`: 4 kB of styles per component, 1.5 MB initial): AC5, through RISC-11's `tests/build/RISC-11-AC7-component-styles.test.mjs` and `e2e/risc-15-budget.spec.ts`.
- Linting: none in the reference, none here.
- Coverage thresholds: none in the reference (`karma.conf.js` only reports), none here.

**Proposed consequence:** contained. This is a client-side page over the mock back end in `localStorage`: no real data, money, security or other teams' code.

### Decisions I took (SA-3)

- **Filter rules in a pure module beside the page**, as RISC-29 does, so they are unit tested apart from the page.
- **All seven service calls in this slice**, as Assess proposed, because the service came whole from RISC-9.
- **RISC-29's page-spec run, not a change to `deferredSpecs`**, because SA-2 keeps the existing tests unchanged.
- **The reference-data wiring fix in this card.** It is two lines, and the queue is the first page that reads `users()`.
- **Acceptance test names `RISC-16-ACn-…`.**

### Fresh reader (exit criterion)

Archie (prime:archie) read the design with fresh context on 2026-12-16. Each of his 13 findings and how it was resolved:

1. **Editing `deferredSpecs` breaks RISC-15-AC1 and RISC-11-AC1.** Resolved: RISC-29's page-spec run; `deferredSpecs` is not touched; the order depends on RISC-29.
2. **`referenceData.users()` uses plain `fetch`, so the user lists would be empty.** Resolved: roadmap step 2, covered by AC4 and a unit spec.
3. **Assignee filter options.** Resolved in the design.
4. **Clear goes to the bare path.** Resolved in the design and AC2.
5. **Native `search` event.** Resolved in the design.
6. **Document title.** Resolved in the design.
7. **The page must not rewrite the URL it is opened with.** Resolved in the design.
8. **Parts of AC2 and AC3 had no tests, and AC2 was too broad.** Resolved: AC2 now lists the points a person sees, and `e2e/risc-16-queue.spec.ts` covers what the reference specs do not.
9. **AC1 named a card that does not exist.** Resolved: AC1 says "slice 2 of RISC-16". The new card is created once the split is agreed.
10. **Build budgets.** Resolved: listed under Reference gates, covered by AC5.
11. **Dependencies.** Resolved under Order.
12. **File placement.** Resolved: `src/routes/(app)/alerts/alert-list.ts`.
13. **Stale loads.** Resolved: `list` takes a `signal`.

He confirmed the spec titles and their slices.

### Question

One question with three items plus the consequence mark:
1. The criteria AC1 to AC5.
2. The split into two cards, with Known differences 1 and 2.
3. The build order: wait for RISC-28 and RISC-29 to merge.
4. Consequence: contained.

### Answer (RISC-Q62, rajat.manik, 2026-12-16)

Every default was accepted:
1. **Criteria:** AC1 to AC5 as written under "Proposed criteria" are now the card's criteria, reference gates included.
2. **Split:** two cards. This card is the alert queue (slice 1). Known differences 1 and 2 are outside this slice.
3. **Order and consequence:** Test design and Build wait until RISC-28 and RISC-29 are merged. Consequence: contained, one verifier.

### After the answer (card lead, 2026-12-16)

- **Plan's exit criteria hold:** the criteria were agreed by a person (RISC-Q62); the design and roadmap are on this branch; the fresh reader's findings are resolved.
- **Gap: the card's description does not carry AC1 to AC5.** Agents may not edit the description. The criteria live here and in the answer. A person may paste them into the description.
- **Slice 2 card not created.** Relay refuses an agent creating a card in Ready (`enter: person`). A person creates it, with this text:
  - Title: "Alerts: alert investigation page (slice 2 of RISC-16)"
  - Description: "Slice of RISC-16: port the reference's alert investigation page at /alerts/:id (alert detail, notes, status changes, assign, escalate), keeping every user flow and UI. Brings into the harness the specs slice 1 leaves out (docs/cards/RISC-16.md, Plan, Known differences 2). Split agreed in RISC-Q62. Builds on RISC-16 slice 1."
- **main merged into the branch** after RISC-28 merged (PR #12), so `Badge` is here.
- **RISC-29 is still in Build**, so Test design cannot start (it needs `playwright.pages.config.ts` and `formatDate`). The card waits in Ready for test design.

### Checkpoint (2026-12-16, after Plan)

- **Next step:** when RISC-29 is merged, a card lead takes the card into Test design. First merge main into `card/RISC-16`, then follow Roadmap step 1.
- **Open items:** the slice 2 card (a person's); the criteria in the description (a person's, optional).

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-17

RISC-28 and RISC-29 are merged (main `b59a62d`). I merged main into `card/RISC-16` (`13e4d88`); the three conflicts (`.gitattributes`, `playwright.config.ts`, `src/lib/format.ts`) took main's side, since the branch had changed only this file. Reference clone at `cba2465`: `.prime/tmp/RISC-16/ref` in the programme folder.

### Tests, by criterion

| Criterion | Tests |
|---|---|
| AC1 | `e2e/alerts.spec.ts` (the reference's, blob `21358375…`, `-text` in `.gitattributes`), run by `playwright.pages.config.ts` through its new `alertQueueSpecs` list: the 12 queue titles, auth "a token the API rejects…", mobile "/alerts has no horizontal page scroll". `tests/acceptance/RISC-16-AC1-alert-queue-specs.test.mjs` checks the bytes, that exactly those titles are selected and none of Known differences 2, and which project runs each file. |
| AC2 | `src/acceptance/risc-16/AC2-AC3-alert-list-rules.spec.ts` (node: defaults, parse, `filtersToSearch`, clear count, "All statuses", overdue) and `e2e/risc-16-queue.spec.ts` (title, every column of 20 rows against the mock database, assignee options, opened address kept, Clear (n), the `search` event, skeleton and `is-loading`, Refresh, error and Try again). |
| AC3 | The same two files: `selectableIds`; disabled boxes and select-all, selection dropped after a load, the bulk dialog's options and toast, unassign, a failed bulk assign keeping selection and dialog. |
| AC4 | `src/acceptance/risc-16/AC4-alert-requests.svelte.spec.ts` (Chromium): the seven calls' method, path, query and body on `api`, the list's `signal`, and `referenceData.users()` answering with the mock's `/api/users`. |
| AC5 | `tests/acceptance/RISC-16-AC5-tests-unchanged.test.mjs` (no test on main changed or removed; every card test named `ACn …`), plus the pipeline itself. |

The contract the tests set for Build (from the Plan design): `src/lib/core/services/alerts.ts` exports `alerts` with the seven calls, `list(query, signal?)`; `src/routes/(app)/alerts/alert-list.ts` exports `DEFAULTS`, `parseFilters`, `filtersToSearch(filters, patch)` (returns `?…` or `''`), `toListQuery`, `activeFilterCount`, `selectableIds`, `isOverdue(alert, now?)`. Failures in e2e are injected through the mock's failure rate with `Math.random` held from `sessionStorage` (`risc16.random`), so the test picks which request fails.

### Red before the build (stand-in runs in the worktree, `13e4d88` plus these tests)

- Node acceptance: all pass (72), the card's AC1 and AC5 file checks included, RISC-29's AC1 and AC2 unchanged and passing.
- Unit, card specs: 21 of 21 fail: 20 "…is missing (the RISC-16 port is not built yet)", and the users test fails on `index.html` parsed as JSON, the reference-data bug the design names. Log `.prime/tmp/RISC-16/unit-risc16.log`.
- E2E, `e2e/risc-16-queue.spec.ts`: 14 of 14 fail. Log `e2e-card-red.log`.
- E2E, pages run: 13 fail (12 queue titles and the /alerts phone check); 10 pass (RISC-29's 9, and auth "a token the API rejects…", which already holds because the shell rejects the token before the placeholder renders; it stays as AC1 proof that the page keeps it). Log `e2e-pages-red.log`.
- `npm run check` and `npm run typecheck:e2e` pass.
- The pipeline on `e1f3f61` (draft PR https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/15), run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49998530358: acceptance checks, check, type check e2e, build and build output pass; unit tests fail with exactly the 21 card specs (81 other files pass); E2E is skipped after the unit step, so the e2e red is the stand-in run above.

### Decisions I took (SA-3)

- **The queue titles go in a second list, `alertQueueSpecs`, beside `pageSpecs`.** RISC-29's `RISC-29-AC2-phone-and-smoke-specs.test.mjs` asserts that `pageSpecs` selects the /customers phone row and "no other row"; adding `/alerts` there would break it, and SA-2 keeps it unchanged. Its check now reads as "RISC-29's rows only". Raised as a risk on the card, since every later page card meets it.
- `auth.spec.ts` added to the pages run's desktop `testMatch`; only the titles in the two lists run there, so the main run's own auth tests are not run twice.

### Checkpoint (2026-12-17, after Test design)

- **Next step:** Build, Roadmap steps 2 to 5. Make the tests above pass without changing them; the pipeline green on the last commit; sensitivity check; then Ready for review.
- **Open:** the slice 2 card and the criteria in the description (a person's, optional, from Plan).
- **Stopped here** at half the context budget, by the charter: a fresh card lead takes Build.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-17

Roadmap steps 2 to 4 are built in commit `b8e0047`:
- `src/lib/core/services/alerts.ts`: the seven calls.
- `src/routes/(app)/alerts/alert-list.ts`: the old component's rules.
- `src/routes/(app)/alerts/+page.svelte`: the queue.
- `reference-data.ts` now goes over `api.get`. It reaches the bundled countries through `core/reference.ts`, so svelte-check can follow the page.
- `app.d.ts` gains `App.PageState.alertSearch`.

No test file was changed.

### Runs on `b8e0047` (stand-in, in the worktree; logs in `.prime/tmp/RISC-16/` in the programme folder)

- `npm run check`, `npm run typecheck:e2e` and `npm run build` pass.
- Node acceptance and build checks: 74 of 74 pass (`build-node-tests.log`).
- Unit: 1279 of 1279 pass in 83 files, the card's 21 among them (`build-unit.log`).
- E2E pages run: 23 of 23 pass. That is AC1's 12 queue titles, auth "a token the API rejects…", mobile "/alerts has no horizontal page scroll", and RISC-29's rows (`build-e2e-pages.log`). "Filters survive a reload" passed 20 of 20 repeats (`build-e2e-reload.log`).
- E2E main run: 93 pass and **1 fails**: `e2e/risc-16-queue.spec.ts` "AC3 closed and escalated alerts cannot be selected, and select-all takes only the open ones on the page" (`build-e2e-main.log`).

### The failing test is wrong about the data, not the page

The test opens `/alerts?status=all` and expects page 1 to hold both open and closed or escalated alerts (`expect(open.length).toBeLessThan(ids.length)`). In the mock database, the 20 newest alerts are all open: 14 new and 6 in review. The page shows exactly what the API answers in the reference's default order (newest first), so no correct page can pass that line.

I ran a scratch copy of the same test with only the address changed, to `/alerts?status=all&page=5`. It passes: closed and escalated boxes are disabled, and select-all takes only the open ones. The copy is `.prime/tmp/RISC-16/scratch-ac3-page5.spec.ts` and its log is `scratch-ac3.log`. Changing an acceptance test is a person's decision (the stage-build charter, step 3), so it is asked.

### Decisions I took (SA-3)

- **Filter changes are shallow navigations.**
  - `goto(…, { shallow: true, state: { alertSearch } })`, with the filters read from `page.state.alertSearch`, else `page.url`.
  - The reason: a full `goto` re-runs the route's loaders and writes the address about 20 ms after the click. The reference spec reloads right after clicking Next page, and it failed 3 to 6 times in 10.
  - The old `router.navigate([], { queryParams })` ran no guard again either.
  - Back, Forward and the sidebar's Alerts link were checked in a scratch spec, which passed (`scratch-back-forward.spec.ts`).
- **A change made while another is on its way builds on the pending address.** For example, a filter and then Next page.
- **A failed users read leaves the assignee lists with their fixed options**, as the old async pipe did.

### Not done yet

- The sensitivity check (step 4).
- Pushing, then reading the pipeline on the last commit.
- Marking the pull request ready.

All three wait on the answer about the test.

### Checkpoint (2026-12-17, Build, parked)

- **Learned:** the page passes every card and reference test except the one AC3 test, whose premise fails on the mock data. In this worktree, run Playwright as `npx --prefix <work> playwright test -c <work>/playwright.config.ts`. `npm run test:e2e` through `--prefix` loads two copies of Playwright, because of the `Prime`/`prime` path case.
- **Open:** the person's answer on the AC3 test.
- **Next step:** act on the answer.
  - If a person corrects the test's address (the default), rerun everything on the last commit.
  - Run the sensitivity check: remove the `isSelectable` guard in a scratch copy, and the AC3 tests should fail.
  - Push, read the pipeline, `gh pr ready 15`, then move the card to Ready for review.

## Build, after RISC-Q76 (ripley, lead-rajat.manik), 2026-12-17

**The answer:** RISC-Q76, item 1, default taken: change only the address of the AC3 select-all test to `/alerts?status=all&page=5`. Done in `b454116`, one line in `e2e/risc-16-queue.spec.ts`. No other test changed; AC5's check still passes, since the card's own spec is not on main.

### Runs on the final code commit `b454116`

Pipeline: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50013315103 (success).

| Step | Result |
|---|---|
| Node acceptance checks (`tests/acceptance`) | 72 of 72 pass |
| check, typecheck:e2e, build | pass |
| Build checks (`tests/build`) | 2 of 2 pass |
| Unit (vitest) | 1279 of 1279 pass, 83 files, the card's 21 among them |
| E2E main run | 94 of 94 pass, `risc-16-queue.spec.ts:196` (the changed AC3 test) among them |
| E2E pages run | 23 of 23 pass |

The run on `1acea93` (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50004123871) failed only that AC3 test, 93 passed.

Locally on this machine, check, typecheck, build and the node checks pass. The unit run gave 16 timeouts (timing specs of RISC-24, cold first tests of RISC-16 and RISC-29 files) on a slow WSL `/mnt/d` disk, against 1279 of 1279 in the pipeline. The pipeline is the record.

### Sensitivity check (roadmap step 5), in copies under `.prime/tmp/RISC-16/sens/`

- `selectableIds` and `isSelectable` made to accept every status: unit "AC3 the selectable alerts on a page are the new and in-review ones, in page order" fails. **KILLED** (`sens/sensitivity.json`).
- `isSelectable` alone made to return true: e2e "AC3 closed and escalated alerts cannot be selected, and select-all takes only the open ones on the page" fails. **KILLED** (`sens/sensitivity-e2e.json`).

Both baselines passed on the unmodified copy.

### Pull request

#15 is marked ready, and its description carries Compared, Not compared and Known differences.

## Build, after the blind review (ripley, lead-sandeep.kumar), 2026-12-17

The blind reviewer sent the card back on `f90f5ca` with two guards that no test caught. Both are now covered by tests in a new file, `e2e/risc-16-review.spec.ts` (commit `30e4d1a`). The page code did not change. No existing test changed, the card's own acceptance tests included.

The tests control the mock's latency. It is `min + Math.random() * (max - min)`, with min 0 and max 3000 ms, and `Math.random` is held from sessionStorage. So the test decides which request is slow.

| Finding | Test | Sensitivity check (copy under `.prime/tmp/RISC-16/sens/`) |
|---|---|---|
| 1. A newer load cancels an older one (`+page.svelte` :78, :81) | "AC2 a newer load replaces an older one still on its way, whose answer never shows". It starts a slow load for priority critical, then a fast one for high, and waits past the slow answer. | I dropped the `signal` and both `aborted` checks. The test fails because the list shows "1–20 of 53" (critical), where it expects "of 47". **KILLED** (`sens/sensitivity-stale.json`, logs in `sens/stale/`). |
| 2. Assign is disabled and reads "Assigning…" while the request runs (`+page.svelte` :336) | "AC3 the bulk dialog's Assign button is disabled and reads "Assigning…" while the request runs" | I removed `disabled={bulkBusy}` and the label. The test fails because the "Assigning…" button is not found. **KILLED** (`sens/sensitivity-busy.json`, logs in `sens/busy/`). |

Both baselines passed on the unmodified copy. In the copies, `node_modules` was linked from the worktree.

**Why a new file:** the card's acceptance test files stay byte for byte as Test design committed them (SA-2). AC5's check lists those files, and it is not changed either. The new tests' names start with the criterion they serve.

**Reviewer's remark on the criteria:** the description does not hold the criteria text. AC1 to AC5 are in this file under Plan, "Proposed criteria", and the person agreed them in RISC-Q62. Copying them into the description is a person's edit.

### Runs on the final commit

The last code commit is `30e4d1a`. Its pipeline run is https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50032759176 (success, no retries). Log summary: `.prime/tmp/RISC-16/run-30e4d1a.log`.

| Step | Result |
|---|---|
| Acceptance checks | 72 of 72 |
| svelte-check | 0 errors |
| Build output | 2 of 2 |
| Unit | 1279 of 1279, 83 files |
| E2E main run | 96 of 96, the two new tests among them |
| E2E pages run | 23 of 23 |

The docs commit after it changes only this file, and its run is linked from the card's comment.

### Reply to the reviewer

Posted on the card as "Reply from the card lead, to the blind reviewer".

## Build, after the second blind review (ripley, lead-rajat.manik), 2026-12-17

The blind reviewer sent the card back on `6bce175` with one finding: with `|| null` removed at `+page.svelte:151`, "— Unassign —" sends `{"assigneeId":""}` and every test stays green. The person also asked on the card for a test that the bulk dialog's Cancel closes it without assigning (acked on the card).

Both are covered by a new browser unit test file, `src/routes/(app)/alerts/page.svelte.spec.ts`, with a stand-in for `$app/state` beside it (`page-state.svelte.ts`, not imported by the app). Commit `72f5b2d`. The page renders on the real alert service, request layer and mock back end, and `api.post` is watched, calling through, so the test sees the body the page sends. The page code and every existing test are unchanged (SA-2); the card's acceptance test files are byte for byte as Test design committed them.

| Finding | Test | Sensitivity check (copy under `.prime/tmp/RISC-16/sens/r2/`) |
|---|---|---|
| 1. Unassign sends null (`+page.svelte:151`) | "AC3 "— Unassign —" in the bulk dialog sends assigneeId null, as the old page did, not an empty string" (and "AC3 an analyst chosen in the bulk dialog is sent by id") | `bulkAssignee || null` replaced by `bulkAssignee as string \| null`: the test fails, it receives `"assigneeId":""`. **KILLED** (`r2/null.log`) |
| Person's comment: Cancel assigns nothing | "AC3 the bulk dialog's Cancel closes it without assigning, and the selection stays" | Cancel wired to `bulkAssign`: the test fails, one bulk-assign request is sent. **KILLED** (`r2/cancel.log`) |

Both other tests in the file passed in each copy, so each mutant is caught by its own test only.

### Runs on the final commit

The last code commit is `72f5b2d`. Its pipeline run is https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50050372166 (success). Log: `.prime/tmp/RISC-16/run-72f5b2d.log`.

| Step | Result |
|---|---|
| Acceptance checks | 72 of 72 |
| Build output | 2 of 2 |
| Unit | 1282 of 1282, 84 files (the three new tests among them) |
| E2E main run | 96 of 96 |
| E2E pages run | 23 of 23 |

Locally on the same commit: `npm run check` 0 errors; the new file 3 of 3 (`.prime/tmp/RISC-16/logs/r4-*.log`).

### Reply to the reviewer

Posted on the card as "Reply from the card lead, to the blind reviewer".

## Build, after the third blind review (ripley, lead-sandeep.kumar), 2026-12-17

The blind reviewer sent the card back on `b2ca98d` with six guards in `+page.svelte` that no test noticed when removed. The person had already answered RISC-Q78 (issue RISC-45) with option 1: the lead fixes the findings and the card goes back to review.

Each finding now has a test in a new browser unit file, `src/routes/(app)/alerts/page-review3.svelte.spec.ts` (commit `9d5b717`). Its `goto` stand-in writes the shallow navigation's state, as SvelteKit's does, so a filter change reaches the page. I added one more test from my own sweep of the same kind of guard: the priority, scenario and assignee lists show a reloaded address's values (commit `a00c9a1`). The card's acceptance test files and every existing test are unchanged (SA-2). The page code is unchanged apart from one import line (see "Merge of main" below).

| Finding | Test | Guard removed in a copy (records in `docs/cards/RISC-16-sensitivity-r3/`) |
|---|---|---|
| 1. `:181 value={filters.q}` | "AC2 a reloaded address with ?q= shows that text in the search box", "AC2 Clear empties the search box of the text that was searched" | both fail: **KILLED** (`sensitivity-q.json`) |
| 2. `:185 value={filters.status}` | "AC2 a reloaded address with ?status=all shows "All statuses" in the status list" | **KILLED** (`sensitivity-status.json`) |
| 3. `:249 !error && result` | "AC2 a failed Refresh shows the error without the table it had before" | **KILLED** (`sensitivity-error.json`) |
| 4. `:326 onclose` | "AC3 Escape, the backdrop and the X each close the bulk dialog without assigning" | **KILLED** (`sensitivity-onclose.json`) |
| 5. `:266 disabled={!selectable.length}` | "AC3 select-all is disabled when no alert on the page is open" | **KILLED** (`sensitivity-selectall.json`) |
| 6. `:282 class:is-selected` | "AC3 a selected row is marked, and unmarked when it is cleared" | **KILLED** (`sensitivity-isselected.json`) |
| Own sweep: `value={filters.priority/scenario/assignee}` | "AC2 a reloaded address shows its priority, scenario and assignee in their lists" | each of the three: **KILLED** (`sensitivity-priority.json`, `-scenario.json`, `-assignee.json`) |

Each check first passed on the unmodified copy (prime-sensitivity baseline).

### Merge of main, and an import cycle it exposed

Pull request 15 had a conflict with main after RISC-13 merged (PR 14), and GitHub ran no pipeline on `a00c9a1`. I merged `origin/main` into the branch (`1f5df9f`), keeping both sides in `.gitattributes` and `playwright.config.ts` (alerts and onboarding specs both ignored by the desktop project) and taking main's `package.json` and `src/lib/core/reference.ts`.

The pipeline on `1f5df9f` hung in Unit tests and was cancelled (run 50072154228). Cause: main's `reference.ts` now loads `services/reference-data.ts` eagerly, and this card had made that service import `../reference` and `../http/api` (which imports `reference.ts`). RISC-13's onboarding specs mock `reference.ts` with `importOriginal`, so the original module's load reached the mocked one and waited on itself. Fix (`7acc072`): the service imports the bundled countries directly again (as before this card) and loads `api.ts` lazily; the alert page takes `referenceData` through `reference.ts`, whose type now lists `users()`. Locally on `7acc072`: `npm run check` 0 errors; unit 1339 of 1339 in 88 files (`.prime/tmp/RISC-16/unit-merge.log`).

### Runs on the final commit

The last code commit is `7acc072`. Its pipeline run is https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50078222050 (success). Log: `.prime/tmp/RISC-16/run-7acc072.log`.

| Step | Result |
|---|---|
| Acceptance checks | 80 of 80 (RISC-13's merged in), build output 2 of 2 |
| Unit | 1339 of 1339, 88 files (the eight new tests among them) |
| E2E main run | 96 of 96 |
| E2E pages run | 23 of 23 |
| E2E onboarding run (RISC-13, from main) | 16 of 16 |

Since the reviewed head `b2ca98d`, the only RISC-16 changes are the new test file, the import fix in three files, and this section; `e2e/alerts.spec.ts` and the card's acceptance test files are unchanged.

### Reply to the reviewer

Posted on the card as "Reply from the card lead, to the blind reviewer".


## Verify, Verify (Tess, first and only verifier), 2026-12-17

Blind check of pull request #15 at `65d06ab`. Briefed from the card's description, the person's two answered questions, `.prime/facts.md`, the README and build files. I read no card file section, builder comment, commit body, PR description or builder folder. Lessons file: none exists. My brief had no `Note:` line.

Source exposure, said plainly: to build mutants I grepped single lines of `alert-list.ts`, `alerts.ts` and `+page.svelte`. One `git diff` I meant to send to a file printed the whole page diff to my screen. I read it only after the side-by-side run below had finished, and that run does not depend on it.

### Criteria, tests and runs

The green run is pipeline [50079470709](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50079470709) on `65d06ab`: acceptance 80/80, build output 2/2, unit 1339/1339 in 88 files, e2e 96 + 23 + 16 passed. The red run is [49998530358](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49998530358) on `e1f3f61`, where the tests went in first. In it the new AC2, AC3 and AC4 unit tests fail.

| Criterion | Tests (pipeline, `65d06ab`) | Result |
|---|---|---|
| AC1 | `e2e/alerts.spec.ts` matches risc-lab `cba2465` byte for byte (I compared it with `cmp` against the reference blob). The page-spec run passed all 12 "Alert queue" tests except the one that opens the detail page, plus auth "a token the API rejects…" and mobile "/alerts has no horizontal page scroll". | pass |
| AC2 | `src/acceptance/risc-16/AC2-AC3-alert-list-rules.spec.ts` (AC2 tests), `e2e/risc-16-queue.spec.ts` AC2 tests, `e2e/risc-16-review.spec.ts` AC2 test, reference "Alert queue" specs | pass |
| AC3 | AC3 tests in the same unit file, `e2e/risc-16-queue.spec.ts` AC3 tests (including the page-5 address the person accepted in their answer), `e2e/risc-16-review.spec.ts` AC3 test | pass |
| AC4 | `src/acceptance/risc-16/AC4-alert-requests.svelte.spec.ts` (10 tests). I checked what it expects against the reference `alert.service.ts`: all seven methods, URLs and bodies match. | pass |
| AC5 | Check, typecheck:e2e and build steps are green. No existing test file is in the PR's changed files. The build budgets (`tests/build`, `e2e/risc-15-budget.spec.ts`) pass. `tests/acceptance/RISC-16-AC1…` and `RISC-16-AC5…` pass. | pass |

### Side by side, reference against head

I built the reference (risc-lab `cba2465`, Node 18, `ng build`) and head (`65d06ab`, Node 24, `vite build`) in fresh clones and served each statically. The analyst signed in on both, and the clock was fixed to the same instant (`scripts/sbs.mjs`).
- Inputs: 227 `/alerts` addresses. They cover every status (plus an unknown one), every priority, scenario and assignee (unknown ones too), 9 searches, 8 sort keys × asc/desc/invalid, page sizes and pages (0, negative, non-numbers, past the end) and pairwise mixes.
- Compared: the heading, every filter select's value and options, the range label, the Clear/Try again buttons, the table headers, every row's cell text, title attributes, overdue marking, checkbox disabled state and label, link targets, select-all state, empty state, error text and the address after load.
- Actions: select 3 rows and bulk assign to Daniel Okafor (bar count, dialog text and options, toast, page after), then select all and unassign. After those, the mock store's alerts (id, status, assignee), sorting by a header twice, and the priority filter through the UI.
- Environments: UTC/en-US and Pacific/Auckland/de-DE.
- Result: all 227 inputs are identical in both environments, and so are the actions. Nothing was masked. Text was compared after collapsing whitespace.
- My own first run read the store too early. Both apps write the mock store a moment after an action, so I added a 3 s wait. The probe `scripts/probe-persist*.mjs` shows both apps behave the same here.

### Sensitivity (my own mutants, `prime-sensitivity`)

| Mutant | Test run | Verdict |
|---|---|---|
| Undo: restore main's placeholder `/alerts` page | page-spec "Alert queue" run | KILLED |
| Selectable loosened (any status but closed_fp) | unit AC3 | KILLED |
| Overdue for any status | unit AC2 | KILLED |
| Bulk-assign body keys reordered | unit AC4 bulkAssign | KILLED |
| setStatus body keys reordered | unit AC4 setStatus | KILLED |
| Filter count ignores status | unit AC2 | KILLED |
| Toast without the count | e2e "toasts the count" (unit: survived) | KILLED |
| Failed bulk assign clears selection and closes dialog | e2e "keeps the selection and the dialog" (unit: survived) | KILLED |
| Assignee lists include admins | e2e "…not admins" (unit: survived) | KILLED |

Every mutant fails a test that runs in the pipeline. The recipes and verdicts are in my scratch folder, `.prime/tmp/RISC-16/verifier-1/out/`.

### Gaps
- Inside the criteria: none.
- Outside them: the detail page and the other five service calls are only reachable from slice 2, so the side-by-side run could not use them through the UI. AC4's unit test covers their requests.
