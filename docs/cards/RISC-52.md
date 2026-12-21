# RISC-52: Cases, open a new case page

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-21

### In one paragraph

Proceed with review. One slice: replace the `/cases/new` placeholder with the reference's "Open a new case" form
(customer search, linking the customer's open alerts, title, type, priority, investigator, summary, validation,
create, the discard-changes guard, and the `?customerId=` preset the customer profile's "Open case" uses). Five
reference e2e specs need it; all five pass on the reference (RISC-6 baseline) and all five fail on main today.
Every building block is on main (route guard, `confirmLeave`, mock `POST /api/cases`, customer and alert `list`,
`PageHeader`, `Badge`, `RiskScore`, `Icon`, `clickOutside`, `autofocus`, `money`, `countryName`), so the change
is one page, a pure helper beside it, the case service's `create`, and a Playwright project. About 300 lines.

### Where the application sits

- Target: `risc-lab-svelte`, SvelteKit with Svelte 5, branch `card/RISC-52` from main `ead3dc0`.
- Reference (read only): `risc-lab` `cba2465`, `src/app/features/cases/case-create.component.{ts,html}` (120 + 89
  lines), `cases.module.ts` (route `new`: RoleGuard investigator / compliance_officer / admin, PendingChangesGuard,
  title `New case · RiskGuard`), `core/services/case.service.ts` `create()` (`POST /api/cases`).

### Baseline (before the change)

- Pipeline on main `ead3dc0`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50739537626,
  success: acceptance (node) 129 + build 2, unit (Vitest) 2230 in 111 files, e2e 115 + 49 + 16 + 19 + 15 (the five
  Playwright configs of `npm run test:e2e`).
- The five reference specs this card owns, run against main in a scratch config (`pw.r52.config.ts`, scratch only,
  deleted; log `sbs-main.log` in the lead's scratch folder): **0 of 5 pass**.

### Commands (the new app's own)

`npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/acceptance/*.test.mjs`;
`node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (five Playwright configs). The
pipeline (`.github/workflows/`) runs them in that order. Node 24 (`.nvmrc`).

### Change map

- Lands in:
  - `src/routes/(app)/cases/new/+page.svelte`: the page (replaces the placeholder; heading "Open a new case",
    crumbs Cases / New case, document title `New case · RiskGuard`). `+page.ts` (role guard) is on main already.
  - `src/routes/(app)/cases/new/case-create.ts` (new): the old component's rules as pure functions, as
    `case-list.ts` and `customer-list.ts` do: defaults (type `aml`, priority `medium`), `fromCustomer(c)` (priority
    = risk level, type `sanctions` on a sanctions hit else `aml`, alert ids cleared, title prefilled
    `"<name> – "` only when empty), `errors(form)` (customer required; title 8 to 120; summary at least 20),
    `linkedAmount`, `investigators(users)` (active investigators and compliance officers), `toRequest(form)`
    (drops the search text, `assigneeId` undefined for the team queue), the search rule (under 2 characters, or
    the chosen customer's name, asks nothing; else `customers.list({ q, pageSize: 6 })`, 250 ms debounce, newest
    wins, a failure shows no suggestions).
  - `src/lib/core/services/cases.ts`: `create(req)`: `POST /api/cases` with the old body.
  - `playwright.pages.config.ts`: a `caseCreateSpecs` list and a `case-create-desktop` project, as RISC-47, -48
    and -51 did (their acceptance tests pin their own projects' greps and the `test:e2e` script, so this card adds a
    project and changes none). `playwright.config.ts` `deferredSpecs` is pinned by RISC-11/15's tests: unchanged.
- Uses, on main: `confirmLeave` (`lib/core/guards/confirm-leave.ts`, "Discard unsaved changes?"), `requireRole`,
  `customers.list` / `customers.profile`, `alerts.list` (`customerId`, `status: 'open'`, `pageSize: 50`),
  `referenceData.users()`, `toast`, `goto`; components `PageHeader`, `Badge`, `RiskScore`, `Icon`; actions
  `clickOutside`, `autofocus`; `money`, `countryName`.
- Mock back end (main, `src/lib/core/mock/mock-api.ts` line 428): `POST /api/cases` (role check, `createCase`:
  next id `CS-02056` on the seed data, SLA due date from priority, linked alerts' transactions and total, timeline
  "Case created from …" or "Case created manually"). Already ported and unit-tested; this card changes nothing there.
- Entry points: the case list's "New case" link (RISC-51, on main); the customer profile's "Open case" button
  (`/cases/new?customerId=<id>`, RISC-30, on main); a typed or bookmarked address (sign-in returns to it, RISC-11).
  What runs it: the static build under `vite preview` (pipeline) or any static host; no job or scheduler. On
  success `POST /api/cases` writes the case into the mock database in `localStorage`, toasts "Case created" with
  "<id> has been opened.", and opens `/cases/<id>` (RISC-47's page). On failure the button comes back from
  "Creating…" and the form stays as typed (the error toast is `api`'s, RISC-11); a rejected token sends the person
  to `/login?expired=1`. An analyst is refused by the route guard before the page loads.

### The old app's gates

Already in `.prime/facts.md` (RISC-27). The reference has no unit spec for `case-create.component`; its behaviour
is pinned by the three "Opening a case" e2e specs, the `/cases/new` smoke row, the profile's "Open case" spec and
the mock API's unit specs. There is no `/cases/new` row in the reference's `mobile.spec.ts`.

### Side-by-side

The reference's own e2e specs, run as black boxes against both apps:

| Spec (reference file) | Reference (RISC-6 baseline, `docs/cards/RISC-6-e2e-baseline.txt`) | Target main `ead3dc0` |
|---|---|---|
| Opening a case: validates required fields before creating (`cases.spec.ts`) | pass | fail: no "Open a new case" heading |
| Opening a case: creates a case for a customer with linked open alerts | pass | fail: no customer search (timeout) |
| Opening a case: warns before discarding a half-filled form | pass | fail: no "Title *" field (timeout) |
| Smoke: every route renders without errors /cases/new (`resilience.spec.ts`) | pass | fail: no heading |
| Customer 360: investigators can open a case directly from the profile (`customers.spec.ts`) | pass | fail: placeholder does not show the customer |

Input count 5, differences 5, one group (the page is not built). The create spec checks the new id (`CS-02056`),
the toast and the linked alert on the detail page, so the request body must match the old one. Plan adds a golden
of the old component's rules for what the specs do not reach: type and priority from the chosen customer, the title
prefill, "Change" clearing the alerts, the investigator list, the linked amount, the search's 2-character and
same-name rules, the team-queue body, and the discard guard after a successful create (the old `saved` flag).

### Other repositories

Only `risc-lab`, the reference, read only: nothing there changes. In this repository RISC-53 (Transactions, in
Plan) will likely add its own project to `playwright.pages.config.ts`: a text conflict only, resolved by whichever
merges second; no `blocks` link needed.

### Change readiness

`prime:change-readiness --intent` (card in `~/.readiness/risc-lab-svelte/changes/RISC-52-port-the-reference-s-cases-n-2026-12-21.md`):
**proceed with review**. Its "no CI gate" reason is a false alarm: `.github/workflows/` runs the `ci` check
required on main. No codebase assessment of the target exists, so no area opinion.

### INVEST and slice (`prime:slicing`)

One outcome a person can try: open a case for a customer, with or without linked alerts, from the list or the
profile. About 300 lines, one pull request, under a day; no part has value of its own. The profile's "Open case"
spec (left out of RISC-30's run until this page exists) belongs here: it checks this page. No separate card.

### Decisions a person will need (Plan)

1. Criteria (proposed default: as Plan writes them).
2. The profile spec "investigators can open a case directly from the profile" runs in this card's project
   (default: yes; RISC-30's run keeps leaving it out, so its pinned test is unchanged).
3. Consequence: contained (client-side page over the mock back end; one write, to the mock database).

Budget: $40 on the card; estimate $15 to $25 to Ready for review.
