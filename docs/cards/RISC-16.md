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
