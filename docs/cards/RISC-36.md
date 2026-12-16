# RISC-36: Alerts, alert investigation page (slice 2 of RISC-16)

Card: port the reference's alert investigation page at `/alerts/:id` (alert detail, notes, status changes, assign, escalate), keeping every user flow and UI. Brings into the harness the specs slice 1 leaves out (`docs/cards/RISC-16.md` on `card/RISC-16`, Plan, Known differences 2). Split agreed in RISC-Q62. Builds on RISC-16 slice 1.

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-16

### In one paragraph

One page in the reference (`alert-detail.component.{ts,html}`, 347 lines). The new app has almost everything under it: the mock back end answers every call the page makes, and `Tabs`, `Notes`, `Timeline`, `Modal`, `Badge`, `RiskScore`, `PageHeader`, `ErrorState`, `Skeleton`, `countryName`, `dateTime` and `statusLabel` are on main. What it still needs is the alert service and the reference-data fix from slice 1 (RISC-16, waiting in Ready for test design) and RISC-29's shared `formatDate` and page-spec run (RISC-29, Ready for review). The 22 reference specs that touch the page pass on the reference and all 22 fail on the new app's placeholder. It is one slice. One spec cannot pass in this card: escalating to a new case lands on `/cases/CS-02056`, and the case detail page has no card.

### Where the application sits

- New app: `risc-lab-svelte`, worktree `.prime/tmp/RISC-36/work` in the programme folder, on `card/RISC-36`, made from main `99ffe0c`.
- Reference (read only): `risc-lab` at `cba2465`.
  - `src/app/features/alerts/alert-detail.component.ts` (190 lines) and `.html` (157 lines).
  - Uses `AlertService` (get, assign, setStatus, addNote, escalate), `CaseService.list` (active cases of the customer, for "Add to existing case"), `ReferenceDataService.users$`, `ToastService`, `AuthService`.

### Baseline (before the change)

Main `99ffe0c`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49756048265 (success). `npm ci` and `npm run build` pass in the worktree (Node 24.22.1, `.nvmrc` 24). Test counts per command are as RISC-16's Assess recorded them, plus what RISC-27 and RISC-28 added; the pipeline run is the count of record.

### Commands (the new app's own)

`npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/acceptance/*.test.mjs`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (builds and previews on 4317 itself; with `BASE_URL` it uses a server started elsewhere). Pipeline: `.github/workflows/ci.yml`, job `ci`. After RISC-29 merges, `npm run test:e2e` also runs `playwright.pages.config.ts`.

### Change map

- Lands in:
  - `src/routes/(app)/alerts/[id]/+page.svelte`: the investigation page (replaces the placeholder).
  - possibly a small pure module beside it, `src/routes/(app)/alerts/[id]/alert-detail.ts` (reasons lists, tabs, totals, disposition text, escalate defaults and payload), unit tested without a browser, as RISC-29 and RISC-16 do.
  - `src/lib/core/services/cases.ts`: only `list(query)` over `api` (the page's one case call). The cases card extends it later.
  - `playwright.pages.config.ts` (RISC-29): the titles this card turns on.
- Uses, from slice 1 (RISC-16, not on main yet): `src/lib/core/services/alerts.ts` (get, assign, setStatus, addNote, escalate); `reference-data.ts` over `api.get`, so `/api/users` reaches the mock; `e2e/alerts.spec.ts` copied byte-identical.
- Uses, from RISC-29 (not on main yet): `formatDate(value, pattern)` in `src/lib/format.ts` for 'MMM d, y', 'MMM d, HH:mm' and 'MMM y' ('MMM d, y, HH:mm' is RISC-28's `dateTime`); `playwright.pages.config.ts` and `pageSpecs`.
- Uses, on main: `PageHeader` (crumbs, `badge` snippet), `Tabs`, `Notes`, `Timeline`, `Modal`, `Badge`, `RiskScore`, `Icon`, `Skeleton`, `ErrorState`; `money`, `flag`, `isPast`, `countryName`, `dateTime`, `statusLabel`; `auth`, `toast`, `errorMessage`.
- Mock back end (on main, `src/lib/core/mock/mock-api.ts`): `GET /api/alerts/:id` (276), `PATCH /api/alerts/:id` (286), `POST /api/alerts/:id/notes` (320), `POST /api/alerts/:id/escalate` (329), `GET /api/cases` (396).
- Entry points: a person opens `/alerts/:id` from the queue's ID link, global search, a notification (`link: /alerts/<id>`), the admin audit trail, or a bookmarked address (auth returns there after sign-in). What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. On success the page renders from the mock database in `localStorage`; a write (assign, close, escalate, note) changes it, toasts, and reloads the alert (escalate navigates to `/cases/<id>`). On failure: a read shows "Could not load alert" with the message and "Try again"; a write toasts "Action failed" (RISC-12's api) and leaves the page as it was, busy cleared; a rejected token sends the person to `/login?expired=1` (RISC-11).

### Change readiness

`prime:change-readiness --intent` with the page, `format.ts` and `playwright.config.ts`: **proceed with review**. Its reasons "no CI gate" and "area not known" are false alarms here: `ci.yml` job `ci` is the required check on main, and no codebase assessment exists for the worktree. Card: `/root/.readiness/risc-lab-svelte/changes/port-the-alert-investigation-page-al-2026-12-16.md`.

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The reference's specs that open or drill into `/alerts/:id`, copied unchanged as scratch files and run against the new app's main build (`vite preview` on 4416, `BASE_URL`); the reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all pass.

| Spec file | Titles | Reference `cba2465` | New app `99ffe0c` |
|---|---|---|---|
| `alerts.spec.ts` | 12 "Alert investigation" + "clicking an alert ID opens its detail page" | 13 pass | 13 fail |
| `auth.spec.ts` | "returns to the originally requested page after sign-in" | pass | fail |
| `mobile.spec.ts` | "/alerts/AL-00051 has no horizontal page scroll", "alert triage is possible on a phone" | 2 pass | 2 fail |
| `resilience.spec.ts` | Smoke "/alerts/AL-00051"; Persistence "work survives a reload…", "turning persistence off…", "every browser context starts…" | 4 pass | 4 fail |
| `admin.spec.ts` | Audit trail "records sign-ins…"; System "reset discards all changes…" | 2 pass | 2 fail |

Input count 22, differences 22, one group: the placeholder page has none of the feature (13 click timeouts, 8 "element not found", for example "Alert investigation › shows why the alert fired…": no heading "AL-00051"). Log: `.prime/tmp/RISC-36/logs/sbs-new.log` in the programme folder; the scratch specs and config were removed and are not committed.

Which card each belongs to:
- **This card (18):** the 12 investigation specs except "escalating to a new case…", "clicking an alert ID…", auth "originally requested", both mobile, resilience Smoke "/alerts/AL-00051", Persistence "work survives…" and "turning persistence off…".
- **Slice 1 (RISC-16):** "every browser context starts from the same pristine dataset" needs only the queue; RISC-16's plan does not list it, so this card takes it if slice 1 has not.
- **Not this card:** "escalating to a new case creates it and navigates there" checks the new case's heading and title on `/cases/CS-02056` (case detail page, no card). Admin "Audit trail…" and "reset discards…" need `/admin/audit` and `/admin/system` (admin pages, no card).

### INVEST and slice (`prime:slicing`)

One slice: one page a person can try, about 330 lines of Svelte plus a 15-line case `list`, under the 400-line limit; four roadmap steps. Not independent: it needs RISC-16 (alert service, reference-data fix, the spec file) and RISC-29 (`formatDate`, page-spec run) on main before Test design.

### Decisions for Plan (each with my default)

1. Order: Plan now; Test design and Build start once RISC-16 slice 1 and RISC-29 are merged (default yes).
2. "Escalating to a new case…" stays out of the harness until the case detail page has a card; the page still escalates and navigates (default yes). A person creates a cases card.
3. Case list for "Add to existing case": a `cases.ts` with `list` only, here (default), rather than waiting for a cases card.
4. Consequence: contained (client-side page over the mock back end).
