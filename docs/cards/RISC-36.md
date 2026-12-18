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

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-16

Planned on main `99ffe0c` and on RISC-16's design (its card file, Plan) and RISC-29's branch, which this card builds on. Test design starts by merging main once both are merged, and checks the names below against what landed.

### Design

**Service calls.** The page uses slice 1's `src/lib/core/services/alerts.ts` (`get`, `assign`, `setStatus`, `addNote`, `escalate`; same URLs, methods and bodies as `alert.service.ts`). New `src/lib/core/services/cases.ts` holds only `list(query, signal?)`, `GET /api/cases` with `toQuery`, as `case.service.ts` `list` does; the cases card adds the rest. Users come from `referenceData.users()` after slice 1's fix.

**Rules as pure code.** `src/routes/(app)/alerts/[id]/alert-detail.ts`, unit tested without a browser, holds what the component computes:
- `FP_REASONS` (5) and `TP_REASONS` (3), the reference's texts;
- `isOpen(alert)` (`new` or `in_review`);
- `detailTabs(alert)`: Overview, Transactions (count), Notes (count), History (count of timeline), ids `overview`, `transactions`, `notes`, `timeline`;
- `activityTotals(transactions)`: inflow, outflow, distinct counterparty countries in first-seen order;
- `disposition(reason, comment)`: `reason – comment` when the trimmed comment is not empty, else `reason`;
- `escalateDefaults(alert, customerCases)`: mode `existing` when the customer has active cases else `new`, first case id, title `customer – rule`, summary `<rule> triggered on <n> transaction(s) totalling $<rounded, en-US grouping>.`, no assignee;
- `escalatePayload(state)`: `{ caseId }` or `{ title, summary, assigneeId | undefined }`;
- `investigatorOptions(users)` (active, not admin, not analyst, "name · team") and `assigneeOptions(users)` (active, not admin).

**Page.** `src/routes/(app)/alerts/[id]/+page.svelte` replaces the placeholder, with the reference's markup, classes and texts (RISC-14's stylesheet styles them; the specs find by role, label and text):
- Load: an `$effect` on `page.params.id` and a reload counter (incremented only when an alert has loaded). Skeleton (6 rows, 60 px) only while there is no alert or the id changed; on error "Could not load alert" with the api message and "Try again". After the alert, `cases.list({ customerId, status: 'active', pageSize: 50 })`, its failure ignored. A newer load aborts an older one (`signal`), as `switchMap` did.
- Header: `PageHeader` title the id, subtitle `rule · customer`, crumbs Alerts › id, badge `Badge kind="alert"`. When open: "Assign to me" (hidden when already the assignee), "Close as false positive", "Close as true positive", "Escalate to case", all disabled while busy. With a case: link "Open case <id>" to `/cases/<id>`.
- Tabs: Overview (score, priority badge, scenario label, amount, generated `dateTime`, SLA due `formatDate 'MMM d, y'` red when open and past; "Why this alert fired" callout with rule params as `toLocaleString('en-US', {maximumFractionDigits: 3})`, Angular's `number`; activity summary; disposition banner), Transactions (date 'MMM d, HH:mm', id, description, channel upper case, counterparty with flag, signed amount), Notes (`Notes`, read-only when not open; a new note is appended to the list without a reload, as the reference does), History (`Timeline`).
- Side: Customer card (Profile link, `RiskScore` 56, name, id · type · segment, risk badge "<level> risk", PEP and Sanctions hit badges, country with flag and name, industry, expected volume "/mo", KYC badge, customer since 'MMM y', "Screen against watchlists" to `/screening?name=&country=`); Assignment select `aria-label="Assignee"`, "Unassigned" plus `assigneeOptions`, disabled when not open or busy; change calls `assign(id or null)`.
- Writes: assign toasts "Assignment updated" and reloads; close (modal titled by kind, "Disposition reason *" select, "Rationale (recommended)" textarea with the reference placeholder, Cancel, "Close alert"/"Closing…" disabled while busy or no reason) toasts "Alert closed" with the disposition and reloads; escalate (modal "Escalate to investigation", segmented "Create new case" / "Add to existing case (n)" disabled with no cases, "Case title *", "Summary", "Assign investigator" with "Leave in team queue", or "Active cases for this customer"; "Escalate"/"Escalating…" disabled while busy, title blank or no case) toasts "Alert escalated" / "Linked to case <id>" and goes to `/cases/<id>`. A failed write only clears busy: the api has toasted "Action failed".
- Document title: `<svelte:head><title>Alerts · RiskGuard</title></svelte:head>`. The reference's detail route inherits its parent's title (`app-routing.module.ts:18`), and RISC-15's `e2e/risc-15-routes.spec.ts:30` expects it; today only the placeholder sets it.
- Retry, as the reference: "Try again" and a reload refetch the alert only when one has loaded (`alert-detail.component.ts:90-92`), so on an unknown alert "Try again" does nothing; after a failed reload of a loaded alert the error state shows above the alert, which stays. No known difference.
- Texts: the score reads `N / 100`; a debit amount is signed with U+2212 `−`, a credit with `+`; the disposition banner shows whenever the alert has a disposition. `alert-detail.ts` unit specs pin these.

**E2E.** Slice 1 copies `e2e/alerts.spec.ts` and lists only queue titles in `pageSpecs`. This card adds to `pageSpecs` the 18 titles of the Assess table ("This card") and Persistence "every browser context starts from the same pristine dataset", which RISC-16's agreed AC1 does not take (19 titles), in the projects RISC-29 set (desktop `alerts.spec.ts`, `auth.spec.ts`, `resilience.spec.ts`; mobile `ref-mobile.spec.ts`), adding `alerts.spec.ts` and `auth.spec.ts` to the desktop `testMatch` if slice 1 has not. `auth.spec.ts` is already in the app; its "originally requested" title stays in `deferredSpecs` (pinned by RISC-11 and RISC-15, SA-2) and runs in the page-spec run instead. `playwright.config.ts` is not touched.

**The card's own e2e.** `e2e/risc-36-investigation.spec.ts` covers what the reference specs do not: add to an existing case (an alert whose customer has an active case), the investigator list, the overview's values (score, SLA due red when past with a fixed clock, rule params, inflow and outflow, countries, disposition banner), the transactions columns, the customer card's values and links, read-only notes on a closed alert. A failed write keeping the page and dialog cannot be injected through the mock's settings (read once at start, `mock-db.service.ts:24`; after a reload the read fails too), so it is a Vitest browser component spec of the page with `alerts` mocked (`vi.mock`) to reject each write: busy clears, the dialog and its values stay, no navigation.

**Acceptance checks.** `tests/acceptance/RISC-36-ACn-*.test.mjs`: `pageSpecs` includes the AC1 titles (includes, not exactly, so later cards can add theirs); `e2e/alerts.spec.ts` still matches the reference; the existing tests are unchanged against main's tip.

**Conflict with RISC-29's acceptance test (question item 2).** On `card/RISC-29`, `tests/acceptance/RISC-29-AC2-phone-and-smoke-specs.test.mjs:43-47` asserts that the smoke and phone rows select only `/customers` and that `OTHER_RESILIENCE` (the Persistence titles among them) selects none. Once merged it is an existing test, so adding this card's titles fails it, and SA-2 forbids changing it. RISC-16 slice 1 hits the same with its phone `/alerts` row. Proposed: this card narrows RISC-29-AC2 to "its own titles are selected" (`includes`), a person-agreed exception to SA-2; or RISC-29 is narrowed before it merges.

### Roadmap

1. Test design (after RISC-16 and RISC-29 merge): merge main; add the `pageSpecs` titles; unit specs for `alert-detail.ts` and `cases.ts`; `e2e/risc-36-investigation.spec.ts`; acceptance checks; draft pull request, pipeline red on the new tests.
2. `cases.ts` and `alert-detail.ts`; unit specs green.
3. The page: load, header actions, tabs, customer and assignment panels.
4. The close and escalate dialogs, notes.
5. All commands and the pipeline green on the last commit; sensitivity check; ready for review.

### Known differences (the person's to categorise; my proposed category)

1. "Alert investigation › escalating to a new case creates it and navigates there" does not run: after escalating, it checks the new case's heading and title on `/cases/CS-02056`, the case detail page, which has no card. The page escalates and navigates there; the placeholder shows. Proposed: **outside the agreed inputs** until a cases card exists.
2. Admin "Audit trail › records sign-ins and business actions" and "System & mock API › reset discards all changes and reseeds" do not run: they need `/admin/audit` and `/admin/system`. Proposed: **outside the agreed inputs**, with the admin card.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1: The pipeline's page-spec run passes these 19 specs, unchanged from risc-lab `cba2465`: the 11 "Alert investigation" specs other than "escalating to a new case…"; "Alert queue › clicking an alert ID opens its detail page"; auth "returns to the originally requested page after sign-in"; mobile "/alerts/AL-00051 has no horizontal page scroll" and "alert triage is possible on a phone"; resilience Smoke "/alerts/AL-00051" and Persistence "work survives a reload and a new sign-in", "turning persistence off keeps changes in memory only" and "every browser context starts from the same pristine dataset". Known differences 1 and 2 do not run.
- AC2: At `/alerts/:id` a person sees the reference's overview (score, priority, scenario, amount, generated time, SLA due in red when an open alert is past due, why the alert fired with the rule's parameters, inflow, outflow and countries, the disposition when there is one; the score as "N / 100"), transactions, notes and history tabs with counts, and the customer panel with its badges, details and links.
- AC3: On an open alert a person can assign to themselves or anyone (or unassign), close as false or true positive with the kind's own reasons and an optional rationale, and escalate to a new case (title required, summary, investigator) or to an active case of the same customer; each toasts as the reference does, and a failed action leaves the page and dialog as they were. A closed or escalated alert offers none of these and its notes are read-only; an escalated one links to its case.
- AC4: `npm run check`, `npm run typecheck:e2e` and `npm run build` pass; the existing tests are unchanged and pass, the build budgets among them; the new tests pass; the pipeline passes on the last commit.

**Reference gates** (`.prime/facts.md`): type checking (AC4 through `npm run check` and `npm run typecheck:e2e`); unit and e2e runners as RISC-7 and RISC-29 set them (AC1, AC4); build budgets (AC4, RISC-11's component-styles check and `e2e/risc-15-budget.spec.ts`); linting none; coverage thresholds none.

**Proposed consequence:** contained. A client-side page over the mock back end in `localStorage`: no real data, money, security or other teams' code.

### Decisions I took (SA-3)

- Rules in a pure module beside the page, as RISC-16 and RISC-29 do.
- A `cases.ts` with `list` only, here, so "Add to existing case" works without waiting for a cases card.
- RISC-29's page-spec run, not `deferredSpecs` (SA-2).
- Acceptance test names `RISC-36-ACn-…`.

### Fresh reader (exit criterion)

Archie (prime:archie) read the design with fresh context on 2026-12-16. His six findings and how each was resolved:

1. **Document title.** The detail route inherits "Alerts · RiskGuard", which `e2e/risc-15-routes.spec.ts:30` checks. Resolved: the page sets it (Design, Page).
2. **RISC-29-AC2 pins `pageSpecs` to `/customers` only.** Verified (`RISC-29-AC2-phone-and-smoke-specs.test.mjs:43-47`). Answered: question item 2; this card's own check uses "includes". RISC-16 slice 1 has the same conflict; noted for its lead.
3. **"every browser context starts…" ran in no card.** Resolved: added to AC1 (19 titles).
4. **Retry differs from the reference.** Resolved: the page keeps the reference's behaviour; no known difference.
5. **Failed-write e2e not buildable through the mock's settings.** Resolved: a component spec with `alerts` mocked to reject.
6. **Texts.** Resolved: `−` sign, "N / 100", the disposition banner whenever set; AC2 reworded.

### Answer (RISC-Q65, rajat.manik, 2026-12-17)

1. Criteria: **AC1 to AC4 agreed** as under "Proposed criteria"; Known differences 1 and 2 are **outside the agreed inputs**.
2. **No exception to SA-2** (Sandeep's decision on RISC-29): RISC-29-AC2 stays unchanged. This card adds **its own page-spec run and config** beside `playwright.pages.config.ts`, as RISC-29 did.
3. Test design and Build **wait for RISC-16 slice 1 to merge** (RISC-29 is on main, `b59a62d`). Consequence **contained, one verifier**.

### Design change from the answer (item 2), 2026-12-17

Replaces "E2E" and the first point of "Acceptance checks" above; the rest of the design stands.

**E2E, this card's own run.** New `playwright.alert-detail.config.ts`, built like `playwright.pages.config.ts` (spreads `playwright.config.ts`, takes its `desktop` and `mobile` projects' `use`): `export const alertDetailSpecs: RegExp[]` with the 19 AC1 titles, `grep: alertDetailSpecs`, `grepInvert: undefined`, `outputDir: 'test-results/alert-detail'`, report folder `playwright-report/alert-detail`; projects desktop `testMatch: ['**/alerts.spec.ts', '**/auth.spec.ts', '**/resilience.spec.ts']`, mobile `['**/ref-mobile.spec.ts']`. `package.json` `test:e2e` gains `&& playwright test -c playwright.alert-detail.config.ts` at its end. `playwright.config.ts` and `playwright.pages.config.ts` are not touched; `ci.yml` is not touched (its "E2E tests" step runs `npm run test:e2e`).

Checked against the existing pins (on `card/RISC-16` `1acea93`, which merges first, and main `b59a62d`):
- RISC-29-AC1/AC2 and RISC-16-AC1 `e2eRunsBothConfigs`: the script still starts `playwright test` without `-c`, still includes `playwright test -c playwright.pages.config.ts`, and has no `||`. Holds.
- RISC-16-AC1 "the pages run selects none of the tests that wait for slice 2": holds only because this card's titles stay out of `playwright.pages.config.ts`. A further reason for the own config.
- RISC-29-AC2 (`pageSpecs` is RISC-29's rows only) and RISC-16-AC1 (`grep: [...pageSpecs, ...alertQueueSpecs]`): untouched.
- AC5 (`test:e2e` starts `playwright test`, installs no browsers) and AC6 (pipeline step order): hold.

**Acceptance checks** (`tests/acceptance/RISC-36-ACn-*.test.mjs`): `alertDetailSpecs` selects exactly the 19 AC1 titles and none of Known differences 1 and 2; neither `pageSpecs` nor `alertQueueSpecs` selects any of them; the new config's projects run the four spec files as above, and the main config runs none of `alerts.spec.ts`'s investigation titles; `test:e2e` runs the main, pages and alert-detail configs in that order with `&&`; `e2e/alerts.spec.ts` matches the reference blob; the existing tests are unchanged against main's tip. Whether the 19 pass is the pipeline's "E2E tests" step.

Fresh reader: this change follows the person's answer word for word and touches only the run's wiring; I checked it against every existing pin above rather than start a second reader.

### Plan, exit

- Numbered criteria agreed by a person: AC1 to AC4, RISC-Q65 item 1.
- Design and roadmap on this branch; the answer's change recorded above.
- Fresh reader's six findings resolved (above).
- Next: Ready for test design. Test design starts only when RISC-16 slice 1 is merged to main (RISC-16 is in Build, pull request #15): merge main, then roadmap step 1 with the config above.

## Checkpoint, the card lead (ripley), 2026-12-17

- Learned: RISC-16 was accepted with merge (RISC-Q83, 15:55) and sits in Offered, but pull request #15 is still open at `5145a0a` (not merged; waited 9 minutes for a state change, none). Main is `4f6489c` and has no `alerts.ts`.
- Decision: RISC-Q65 item 3 has Test design wait for slice 1 on main, so no Test design work started; no claim taken. Added the `RISC-16 blocks RISC-36` link on the board, as agreed by that answer, so runs stop picking this card before RISC-16 is done; a person removes it if merge lands before RISC-16 is done.
- Open items: none beyond the wait.
- Next step: once #15 is merged, merge main into `card/RISC-36`, recheck the names in "Design change from the answer" against what landed, then roadmap step 1 (Test design).
- Waits on: RISC-16 (pull request #15 merge).

## Test design, the card lead (tess for ripley), 2026-12-17

RISC-16 is merged (main `904b871`); main was merged into `card/RISC-36` at `da159b9`. The names in "Design change from the answer" match what landed: `alerts.ts` (seven calls), `playwright.pages.config.ts` with `pageSpecs` and `alertQueueSpecs`, `playwright.onboarding.config.ts` (RISC-13, added since Plan; `test:e2e` now runs it third). Tests committed in `0ce8d72` and `0fbce07`, before any build.

### Tests, by criterion

| Criterion | Tests |
|---|---|
| AC1 | `playwright.alert-detail.config.ts` (`alertDetailSpecs`, the 19 titles; desktop `alerts`, `auth`, `resilience`; mobile `ref-mobile`), last in `npm run test:e2e`. `tests/acceptance/RISC-36-AC1-alert-detail-specs.test.mjs` (7): the alerts spec's blob, every title exists in the spec files, exactly the 19 selected and no neighbour, none of Known differences 1 and 2, `pageSpecs`/`alertQueueSpecs`/`onboardingSpecs` select none and the main run leaves them out, the projects, the `test:e2e` string. |
| AC2 | `src/acceptance/risc-36/AC2-AC3-alert-detail-rules.spec.ts` (tabs, totals); `e2e/risc-36-investigation.spec.ts` (9 AC2 tests: overview values and "N / 100", SLA due red only when open and past, rule and parameters, inflow/outflow/countries, disposition banner, tab counts, every transaction cell with `+`/`−`, customer card values and links, PEP and sanctions badges). |
| AC3 | The same rules spec (reasons, `isOpen`, disposition, escalate defaults and payload, both user lists); `AC3-case-requests.svelte.spec.ts` (`cases.list` request, signal); `AC3-failed-writes.svelte.spec.ts` (Chromium, 7: assign to me, assignment panel, close FP and TP, escalate new and existing, note; each write held then rejected); 8 AC3 tests in the e2e file (assignment list and unassign, "Assign to me" hidden when mine, close reasons and "reason – rationale", "Add to existing case (0)" and defaults, investigator list, escalate new with investigator, escalate to an existing case, closed alert read-only). |
| AC4 | `tests/acceptance/RISC-36-AC4-tests-unchanged.test.mjs` (no test on main changed or removed; the six card files present, every test named `AC1`–`AC4`), plus the pipeline. |

### The contract the tests set for Build

- `src/routes/(app)/alerts/[id]/alert-detail.ts` exports `FP_REASONS`, `TP_REASONS`, `isOpen(alert | null | undefined)`, `detailTabs(alert)` → `{ id, label, count? }[]`, `activityTotals(tx)` → `{ inflow, outflow, countries }`, `disposition(reason, comment)`, `escalateDefaults(alert, customerCases)` → `{ mode, caseId, title, summary, assigneeId: '' }`, `escalatePayload(state)` → `{ caseId }` or `{ title, summary, assigneeId | undefined }`, `assigneeOptions(users)` and `investigatorOptions(users)` → `{ id, label }[]`. Shapes in `src/acceptance/risc-36/modules.ts`.
- `src/lib/core/services/cases.ts` exports `cases.list(query, signal?)`.
- The page reads the id from `$app/state` `page.params.id`, navigates with `goto` from `$app/navigation`, and writes through the `alerts` object of `src/lib/core/services/alerts.ts` (the component spec replaces that module).
- The reference's markup and classes, which the e2e finds: `.kv-grid > div` with a `span` label and `strong` value; `.callout` with `strong`, `p`, `.chip`; `.flag[title]`; `.banner` "Disposition: …"; the Customer `section.card` with `.profile-mini`, `RiskScore` size 56, `dl` `dt`/`dd`; dialog fields as `label` with `.field__label`; `.segmented` buttons with `is-active`; busy labels "Closing…", "Escalating…" and Notes' "Saving…". No sessionStorage hooks.

### Showing each test can pass (step 3)

- Stand-ins of `alert-detail.ts` and `cases.ts`, written from `alert-detail.component.ts` and `case.service.ts`: the 21 rules and request tests pass (`logs/standin-unit.log`). Removed, not committed.
- AC1 file: a config with one title removed, then one pattern widened to `/Alert investigation/`, fails the selection checks; the real config passes.
- E2E and component specs: no page to run against; each assertion was read against `alert-detail.component.html` and the mock (`mock-api.ts`, `seed.ts`). Their set-up and data picks ran in the red runs below: sign-in, reading the stored database, and choosing alerts by what they must show (an open past-due one, a closed one with notes, one whose customer has an active case) all resolve.

### Red before the build (worktree at `0fbce07`; logs in `.prime/tmp/RISC-36/logs/` in the programme folder)

- Node acceptance: 89 of 89 pass, the card's AC1 (7) and AC4 (2) included (`red-node-acceptance.log`). `npm run check` and `npm run typecheck:e2e` pass (`red-check.log`, `red-typecheck-e2e.log`).
- Unit, card specs: 28 of 28 fail: 18 "`alert-detail.ts` is missing", 3 "`cases.ts` is missing", 7 "timed out waiting for the page of AL-…" (the placeholder) (`red-unit-risc36.log`).
- E2E, `e2e/risc-36-investigation.spec.ts`: 17 of 17 fail, each waiting for the `AL-…` heading or a triage button (`red-e2e-card.log`).
- E2E, alert-detail run: 18 fail for the placeholder (no heading, no buttons, no h1 on the phone); 1 passes, Persistence "every browser context starts from the same pristine dataset", which needs only RISC-16's queue. It stays as AC1 proof (`red-e2e-alert-detail.log`).
- Pipeline on `0fbce07` (draft PR https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/17), run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50110312550: acceptance checks, check, type check e2e, build and build output pass; unit tests fail with exactly the 28 card specs, for the reasons above (1339 others pass, 88 files); E2E is skipped after the unit step, so the e2e red is the worktree runs above.

### Decisions I took (SA-3)

- **Field names the Plan left open:** the escalate state is `{ mode, caseId, title, summary, assigneeId }` (the old `escalate*` fields), user options are `{ id, label }`, and `isOpen` accepts no alert, as the old getter did.
- **"N / 100" and the `−` sign are pinned in the e2e**, on the rendered page, not by extra exports in `alert-detail.ts`, so the module keeps the Plan's list.
- **No fixed clock** for "SLA due in red": the mock seeds from the current time, so a fixed clock moves the data too. The test picks from the stored database an open alert a day past due, one due in more than a day and a closed past-due one.
- **The component spec holds each write, then rejects it**, so it sees busy while the request runs and then cleared. The real `api` would also toast "Action failed"; the spec does not check that toast (RISC-12's).
- **The e2e reads the stored database with polling**, because the mock saves 300 ms after a change. Country names come from the mock's `reference-data.ts` (the reference's own list).
- `e2e/risc-36-investigation.spec.ts` runs in the main run's desktop project, as RISC-16's own spec does.

### Checkpoint (2026-12-17, after Test design)

- **Next step:** Build, roadmap steps 2 to 5: make these tests pass without changing them; the pipeline green on the last commit; sensitivity check; then Ready for review.
- **Open:** none.

## Build, the card lead (engie for ripley), 2026-12-17

Roadmap steps 2 to 5 built on `card/RISC-36`, the tests unchanged. Code commits: `ba7bff5` (step 2), `391b949` and `e4e8d17` (steps 3 and 4). This section's commit changes only this file. Logs in `.prime/tmp/RISC-36/logs/` in the programme folder.

### What was built

- `src/lib/core/services/cases.ts` (12 lines): `cases.list(query, signal?)`, `GET /api/cases` with `toQuery`, as `case.service.ts` `list`.
- `src/routes/(app)/alerts/[id]/alert-detail.ts` (94 lines): the exports `modules.ts` names, plus `screeningLink` (Angular's query encoding) and `ruleNumber` (the `number` pipe, en-US, up to 3 decimals).
- `src/routes/(app)/alerts/[id]/+page.svelte` (369 lines, replaces the placeholder): load by `page.params.id` (a newer load wins; the case list gets the load's `signal`), skeleton, "Could not load alert" with "Try again" (reloads only a loaded alert, as the reference), header actions, the four tabs, customer and assignment panels, close and escalate dialogs, notes appended without a reload, `<title>Alerts · RiskGuard</title>`. A failed write only clears busy.
- `src/lib/components/Tabs.svelte` (2 lines): the space before a tab's count is drawn only when there is a count (see Decisions).
- Lines: 474 added, 6 removed, over the roughly 400 the plan set: the page keeps the reference's 157-line template one element per line, as the other ported pages do.

### Build exit criteria

| Criterion | How it holds |
|---|---|
| Acceptance tests pass unchanged on the last commit | Pipeline on `e4e8d17`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50114601491, success, every step (acceptance checks, check, type check e2e, build, build output, unit tests, E2E tests). The run on this section's commit is in the lead's report and the pull request's checks. |
| `node --test tests/acceptance/*.test.mjs` | 89 of 89 pass (`build-node-acceptance.log`). |
| `node --test tests/build/*.test.mjs` (after `npm run build`) | 2 of 2 pass (`build-node-build.log`, `build-build.log`). |
| `npm run check`, `npm run typecheck:e2e`, `npm run build` | exit 0, 0 errors and 0 warnings (`build-check.log`, `build-typecheck-e2e.log`, `build-build.log`). |
| `npm run test:unit` | The card's 28 specs pass (`build-unit-risc36.log`). Whole suite in the pipeline: pass. Whole suite locally: 1348 of 1367; the 19 that fail are RISC-24's loading-bar timing specs and one RISC-29 date spec, timeouts on this WSL machine under the full run; the same files alone pass 54 of 54 (`build-unit-timing-files-alone.log`); the full local run before the build (`5089cac`, scratch clone) fails the same RISC-24 timing specs and more (`unit-full-at-5089cac-before-build.log`), so they are this machine, not the change. |
| `npm run test:e2e`, four runs | 113 + 23 + 16 + 19 = 171 of 171 pass, against `vite preview` on 4317 with `BASE_URL` (`build-e2e-all.log`). The card's own spec 17 of 17; the 19 AC1 reference specs 19 of 19. Two earlier local attempts are kept: the pages run's web server timed out at 120 s (`build-e2e-all-webserver-timeout.log`), and a run under load had 3 timeouts that passed on rerun (`build-e2e-all-run2.log`, `build-e2e-rerun-3-failed-files.log`). |

### Sensitivity check (scratch clone, not the worktree)

- **A. Disposition banner removed** from the page: the card e2e fails 2 of 17, "AC2 a closed alert shows its disposition…" and "AC3 the close dialogs offer the old reasons… records 'reason – rationale'" (`sens-A-no-banner-card-e2e.log`). The 19 reference specs still pass (`sens-A-no-banner-alert-detail.log`): no reference spec reads the banner, so the card's e2e is what guards it.
- **B. A failed escalation navigates** (`goto('/alerts')` in the error path): `AC3-failed-writes.svelte.spec.ts` fails 2 of 7, both escalate tests, on `expect(goto).not.toHaveBeenCalled()` (`sens-B-failed-escalate-navigates.log`).

### Decisions I took (SA-3)

- **Tabs' trailing space.** The card's e2e reads the tab names as `/^Overview$/`; Tabs drew `{label}` then a space, so a tab without a count read "Overview ". Fixed in the component (space only before a count); the rendered tabs and `Tabs.svelte.spec.ts` are unchanged. Not a known difference: the space was invisible.
- **Latest load wins** through one `AbortController` for every load (route change, "Try again", reload after a write), and the controller's signal goes to `cases.list`. `alerts.get` takes no signal, so an older answer is dropped on arrival.
- **Users** from `referenceData.users()` once on mount; `assigneeOptions` and `investigatorOptions` filter them.
- **Screening link** with Angular's query encoding, as `alert-list.ts` does.
- Local e2e against a preview started once, with `BASE_URL`, because the per-config web server was slow to rebuild here.

### For the pull request

**Compared.** The 19 reference specs of AC1, unchanged from risc-lab `cba2465`, run against the new page (19 of 19 pass), plus the card's 17 e2e tests, 7 failed-write component tests and 21 rule and request tests that check the page's texts, values, requests and dialogs against the reference component.

**Not compared.** No mask. Outputs the specs do not read: pixel layout, and the toasts' wording beyond their titles and the disposition and "Linked to case" lines.

**Known differences.** 1: "escalating to a new case creates it and navigates there" does not run (it checks the case detail page, no card yet). 2: Admin "Audit trail" and "System reset" do not run (admin pages). Both outside the agreed inputs (RISC-Q65).

## Verify, Verify (Tess, verifier 1 of 1), 2026-12-18

Verdict: **SEND BACK to Ready to build.** One user-visible difference from the old page that no answer accepts.

Checked source-blind: I did not read the change, this file's earlier sections, the builder's comments, the PR description or the journal. Sources: the card's description, the person's answers to the Plan question (criteria AC1 to AC4 agreed; Known differences 1 and 2 outside the agreed inputs; no exception to SA-2, the card adds its own run and config), `.prime/facts.md`, the repository's tests and configs, the built artifacts, and my own runs in `.prime/tmp/RISC-36/verifier-1/`. No `Note:` line was in my brief.

### Pipeline on the latest commit (73ba786)

| Criterion | Tests | Run | Result |
|---|---|---|---|
| AC1 the 19 reference specs pass | `playwright.alert-detail.config.ts` (alerts, auth, resilience, phone), `tests/acceptance/RISC-36-AC1-alert-detail-specs.test.mjs` | [50126954607](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50126954607) | 19/19 passed; 7/7 AC1 checks passed |
| AC2 the page shows what the old one shows | `e2e/risc-36-investigation.spec.ts` AC2 (9), `src/acceptance/risc-36/AC2-AC3-alert-detail-rules.spec.ts` | same run | passed (main e2e 113/113, unit 1367/1367) |
| AC3 the actions behave as the old ones | `e2e/risc-36-investigation.spec.ts` AC3 (8), `AC3-failed-writes.svelte.spec.ts` (7), `AC3-case-requests.svelte.spec.ts` (3) | same run | passed |
| AC4 no existing test changed | `tests/acceptance/RISC-36-AC4-tests-unchanged.test.mjs` | same run | 2/2 passed |

Red runs: [50110312550](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50110312550) (0fbce07) and [50111964897](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50111964897) (5089cac): the card's unit tests 28 failed (AC2, AC3). The e2e step never ran red in the pipeline because the unit step stopped it first; my own undo run (below) shows the e2e tests red without the page.

Reference specs `e2e/alerts.spec.ts`, `auth.spec.ts`, `resilience.spec.ts`, `ref-mobile.spec.ts` are byte-identical to risc-lab cba2465 (`cmp`). The 19 selected titles exclude exactly "escalating to a new case creates it and navigates there" (Known difference 1).

### Side-by-side (old risc-lab cba2465 production build against this head's build)

- The 19 reference specs and the card's 17 e2e tests run against the **old** app: 19/19 and 16/17. The one failure is the card's own "AC2 the tabs carry the counts" test: the old tabs' text content has leading and trailing spaces; tab boxes are identical in size and position on both, so the difference is not visible (group B).
- Sweep: every alert of the seed (249) plus three unknown ids, as four personas (analyst, investigator, compliance officer, admin), 1,008 page loads per environment, in two environments: UTC/en-US and Pacific/Kiritimati/ar-EG, clock fixed at 2026-12-18T12:00Z. Compared per page: the visible text of `<main>`, its accessibility snapshot, the tabs' text content, the document title, the URL and page errors. No mask beyond removing trailing spaces before a line break in the visible text. Not compared: the content of the Transactions, Notes and History tabs (only the Overview tab is open on load) and the actions; those are covered by the reference specs and the card's tests, run against both apps above.
- Result, both environments the same: 12 records identical on every field (the unknown ids); 996 differ only in group B; 240 (60 alerts with two or more counterparty countries, times four personas) also differ in group A. No other difference.

**Group A (finding, not accepted by any answer):** in "Counterparty countries" the old page shows a space between one country and the next flag; the new page has none, so the country code touches the next flag. Example AL-00006: old `🇧🇾 BY 🇩🇪 DE`, new `🇧🇾 BY🇩🇪 DE`; old first chip 38 px wide, new 34 px. Screenshots `shot-ref-countries.png`, `shot-head-countries.png` in my scratch folder. Direction: different; source: the change; reach: user-visible, 60 of 249 alerts. Inside AC2 (the activity summary). The card's AC2 test compares each chip's trimmed text, so it cannot see the gap.

**Group B (equivalent, no action):** tab buttons' text content lacks the old leading and trailing spaces; rendered size and position are identical.

### Sensitivity check

- Undo mutant (head with the page and `Tabs.svelte` back to main's): 18/19 reference specs fail; "Persistence every browser context starts from the same pristine dataset" passes, as it does not depend on the page (equivalent). The card's 17 e2e tests: 17/17 fail.
- Mutants of the built page bundle (`_app/immutable/nodes/12.*.js`), run with both e2e sets: score shown as "N/100" - killed by AC2 overview; SLA never red - killed by AC2 SLA; rationale joined without the blank check - killed by AC3 close dialogs; escalate always opens on "new case" - killed by AC3 existing case; counterparty countries sorted - survived the e2e tests (the picked alert's countries are already in order) but killed by the unit test `AC2-AC3-alert-detail-rules.spec.ts` with the same edit in the source (`prime-sensitivity`, record `sens-countries-order.json`).

### For the builder

Restore the space between counterparty country chips in the activity summary so AL-00006 reads `🇧🇾 BY 🇩🇪 DE` as in the old page, and add a test that would see it (for example the cell's whole text, not each chip trimmed).

## Build after Verify's send-back, the card lead (ripley), 2026-12-18

Verify's group A finding, fixed; group B needs no action (Verify: equivalent). Logs in `.prime/tmp/RISC-36/logs/rebuild-*.log` in the programme folder.

- **Cause.** The old template writes each chip as `{{ c | flag }} {{ c }} ` (`alert-detail.component.html:47`); Angular keeps the trailing space inside the span. Svelte drops whitespace at the end of an element's content, so `{code} </span>` lost it.
- **Test first** (`6e9e673`): new `e2e/risc-36-investigation.spec.ts` test "AC2 the counterparty countries cell reads as the old one…", which compares the cell's whole `textContent` with `"<flag> <code> "` per country. On `73ba786`: fails, `"🇮🇷 IR🇲🇲 MM"` against `"🇮🇷 IR 🇲🇲 MM "` (`rebuild-new-test-red-head.log`). On the old app (risc-lab `cba2465` build, Verify's `ref/dist`): passes (`rebuild-new-test-old-app.log`). No existing test changed.
- **Fix** (`ce708e2`): `{code}{' '}</span>` in `src/routes/(app)/alerts/[id]/+page.svelte`, one line.
- **After the fix**, local: `npm run check`, `npm run typecheck:e2e`, `npm run build` exit 0; node acceptance 89 of 89; card unit specs 28 of 28; card e2e 18 of 18; the 19 AC1 reference specs 19 of 19 (against `vite preview` with `BASE_URL`). The pipeline on the last commit is the record (the done comment and the pull request's checks).

## Build after the blind reviewer's send-back, the card lead (ripley), 2026-12-18

Finding: the id-change reload and the stale-response guard in `src/routes/(app)/alerts/[id]/+page.svelte` (`fetchAlert`, the `$effect` on `page.params.id`) had no test. Fixed with a test only, as the brief's note asked: no application code changed, no existing test changed. Logs in `.prime/tmp/RISC-36/logs/` in the programme folder; runs in Playwright's image `v1.65.2-noble` (this host lacks Chromium's libraries).

- **New test** `src/acceptance/risc-36/AC2-id-change.svelte.spec.ts` (browser project `client`, AC2: at `/alerts/:id` a person sees that alert; the old component's `paramMap.pipe(switchMap(...))`). The alert service's `get` is wrapped so the test can hold a read by id. Test 1 holds the read of AL-00051, changes `page.params.id` to AL-00006, waits for AL-00006's heading, then lets AL-00051's response through and checks the heading is still AL-00006 and AL-00051 appears nowhere. Test 2 changes the id after the first alert has shown. Both pass on the page as it is (`idchange-head.log`).
- **Sensitivity, both mutations by hand** in a scratch worktree at `e3d3baf` plus the new test (`.prime/tmp/RISC-36/sens`):
  - guard removed (`if (controller.signal.aborted) return;` before `alert = a;` deleted): test 1 fails, heading "AL-00051 New" after AL-00051 answered (`sens-no-aborted-guard.log`). Killed.
  - id dependency removed (`const id = untrack(() => page.params.id ?? '');` in the `$effect`): both tests fail, AL-00006 never loads (`sens-no-id-dependency.log`). Killed.
- **Local after the change:** `npm run check` 0 errors (`final-check.log`); card unit specs 30 of 30 (28 + 2) (`final-card-unit.log`). The pipeline on the last commit is the record.
- The new file is not in AC4's `CARD_TESTS` list; that list is an existing card test and stays unchanged (SA-2). Its names start with `AC2`.
- **Merge of main** (`dd626e4`, main `f8d8224`): after the push the pull request was in conflict (RISC-47 merged its case detail page), so GitHub started no pipeline. One conflict, `src/lib/core/services/cases.ts`, both sides added the file: resolved by keeping both calls, this card's `list` and RISC-47's `get`, unchanged. No other file needed a hand. Local on the merge: `npm run check` and `npm run typecheck:e2e` exit 0; `vitest --run` 1692 of 1698, the 6 failures 5-second timeouts in three server files under load, which pass when run alone (`merge-unit.log`, `merge-unit-rerun-timeouts.log`). Node acceptance needs `git ls-remote origin`, which this host cannot reach by SSH; the pipeline runs it.

## Verify, Verify (Tess, one verifier), 2026-12-18

Source-blind: I read the criteria (the Plan's "Proposed criteria" lines only, as the person agreed them in RISC-Q65) and the person's answers, not this file's other sections, the builder's comments, commit bodies or the pull request description. No `Note:` line was in my brief. No lessons file for me exists.

**Pipeline.** Pull request 17, head `6e77c28` (contains main `f8d8224`). Green run on the head: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50242012006 (acceptance checks, check, typecheck, build, build tests, unit 96 files / 1698 tests, e2e main 114, pages 31, onboarding 16, alert-detail 19, all passed). Red run with the tests first: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50110312550 on `0fbce07` (the RISC-36 unit specs fail: AC2 tabs, AC3 close and escalate rules).

| Criterion | Test(s) | Run on head | Result |
|---|---|---|---|
| AC1 | `playwright.alert-detail.config.ts` run (19 reference specs); `tests/acceptance/RISC-36-AC1-alert-detail-specs.test.mjs` | 50242012006 | 19 of 19 passed; selection test passes. I compared `e2e/alerts.spec.ts`, `auth.spec.ts`, `resilience.spec.ts` and `ref-mobile.spec.ts` with risc-lab `cba2465` (`mobile.spec.ts`) with `cmp`: identical bytes. Known differences 1 and 2 not run, as agreed. |
| AC2 | `src/acceptance/risc-36/AC2-*.spec.ts`, AC2 tests in `e2e/risc-36-investigation.spec.ts` | 50242012006 | passed |
| AC3 | `src/acceptance/risc-36/AC3-*.spec.ts`, `AC2-AC3-alert-detail-rules.spec.ts`, AC3 tests in `e2e/risc-36-investigation.spec.ts` | 50242012006 | passed |
| AC4 | `tests/acceptance/RISC-36-AC4-tests-unchanged.test.mjs`; pipeline steps check, typecheck:e2e, build, build tests | 50242012006 | passed |

**Side-by-side, reference against head.** Fresh clones in my scratch folder: risc-lab `cba2465` (built with `ng build`) and card/RISC-36 `6e77c28` (`npm run build`), each served statically; my own Playwright scripts, clock fixed at 2026-12-18T09:00Z, mock latency 0.
- Read sweep: every alert AL-00001 to AL-00249 plus AL-99999, AL-00000 and `al-00051` (252 inputs). For each: page title, the `main` region's text and accessibility tree, each tab (Transactions, Notes, History), and the three action dialogs where offered (108 open alerts). Two environments: analyst, UTC, en-US; and compliance officer, Pacific/Kiritimati, ar-EG. Result: 0 of 252 differ in each, raw strings, no mask. Instrument check: the same reference run under the two environments differs on 249 of 252, and a first trial without the fixed clock showed a one-minute "Generated" difference, so the comparison sees changes.
- Write flows, fresh browser each (16): assign to me, reassign, unassign, close as false positive with reason and rationale, close as true positive without rationale, escalate to a new case (padded title, summary, investigator), escalate to an existing case (AL-00005), add a note, notes on a closed alert, failed assign, failed reassign, failed close, failed escalation, failed note (failure injection through the mock's own failure rate), officer view, "Try again" on an unknown alert. Compared: URL, toasts, heading, open dialog, `main` accessibility tree, and the alert's record in the mock database. 0 of 16 differ.
- Main (`f8d8224`) at `/alerts/:id` shows the placeholder "Alerts arrives with its own card (RISC-16)."; the head replaces it with the page above.

**Sensitivity check** (`prime-sensitivity` on fresh copies of the head; the tests: RISC-36 unit specs, the alert-detail run, `e2e/risc-36-investigation.spec.ts`; baseline green):
- M1 page undone to main's placeholder: KILLED.
- M2 "Assignment updated" toast text changed: KILLED. M3 "Alert closed": KILLED. M4 "Alert escalated": KILLED. M5 score "/ 100" to "/100": KILLED.
- M6 "Action failed" renamed: SURVIVED, equivalent (the text is only in a comment; the toast comes from the request layer). Replaced by M6b, busy left set after a failed assignment: KILLED.
- M7 rationale no longer trimmed in the disposition: KILLED. M8 escalate dialog always opens on "Create new case": KILLED. M9 empty investigator sent instead of none: KILLED.
Recipes and verdicts: `.prime/tmp/RISC-36/verifier-1/r2/sens/*.result.json`.

**Verdict.** Every criterion holds on the head; no difference from the reference over the inputs above. Not tested by me: escalating to a new case's landing on the case page beyond its heading (Known difference 1, outside this card), the admin specs (Known difference 2), mobile beyond the two reference phone specs.

**Verdict, final: SEND BACK to Ready to build.** While I verified, main moved to `001a3ed` (RISC-30's pull request 16 merged), and pull request 17 now conflicts with it in `package.json` (`git merge-tree --write-tree origin/main HEAD`: CONFLICT (content) in package.json). GitHub runs no pipeline on a conflicting pull request, so my commit `77d07e0` has no run and the exit criterion "every criterion's test passed in the pipeline on the latest commit" cannot hold. The criteria themselves held on `6e77c28` (above). Builder: merge main, keep both cards' `test:e2e` runs, push, and the pipeline must be green on the merge; the next Verify reruns the pipeline read and the side-by-side on that head.

## Verify, Verify (Tess, verifier 1, rerun), 2026-12-18

Verdict: SEND BACK to Ready to build. The exit criterion "every criterion's test passed in the pipeline on the latest commit" does not hold.

- Pull request #17 (https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/17) head is `3d95eba`; GitHub reports it CONFLICTING with `main` (`001a3ed`), and it has no check run on the head. The last pipeline run on the branch is https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50242012006 on `6e77c28`, an earlier commit, so it is not proof for the head.
- Reproduction, in a fresh clone: `git merge --no-commit --no-ff origin/main` on `card/RISC-36` gives `CONFLICT (content): Merge conflict in package.json`. The `test:e2e` script on the branch appends `playwright test -c playwright.alert-detail.config.ts`; `main` appends `playwright test -c playwright.profile.config.ts` to the same line.
- Builder: merge `main` into `card/RISC-36`, keep both config runs in `test:e2e` (no existing test or config changed, per SA-2), push, and let the pipeline run on the new head.
- Per-criterion table (AC1 to AC4): not judged. With no pipeline result on the head and an unknown merged state, a side-by-side run and mutants on this head would be spent on a commit that cannot merge; they belong to the next Verify.
- Not read: the builder's sections of this file, commit bodies, PR description, builder comments. Commit subject lines seen in `git log` named a previous Verify verdict; this verdict rests only on the PR state, the run list and the trial merge above. No `Note:` line was in the brief.
- Scratch: `.prime/tmp/RISC-36/verifier-1/run2-head`.

## Build after Verify's second send-back, the card lead (ripley), 2026-12-18

- Merged `origin/main` (`001a3ed`, RISC-30's profile page) into `card/RISC-36` as `e2719c9`. One conflict, `package.json` `test:e2e`: resolved by keeping both runs, `... && playwright test -c playwright.onboarding.config.ts && playwright test -c playwright.alert-detail.config.ts && playwright test -c playwright.profile.config.ts`. `src/lib/core/reference.ts` merged by itself. No test file touched.
- Node acceptance on `e2719c9` (`node --test tests/acceptance/*.test.mjs`, log `.prime/tmp/RISC-36/logs/merge-main-acceptance.log`): 107 of 108 pass. The one failure is this card's own test `tests/acceptance/RISC-36-AC1-alert-detail-specs.test.mjs:146` ("AC1 npm run test:e2e runs the main, pages, onboarding and alert-detail configs in that order, each required"), which asserts the whole `test:e2e` string with `assert.equal`.
- **Why it cannot be built round:** RISC-30's existing helper (`tests/acceptance/risc30-profile.mjs:23-26`, on main, SA-2) requires `test:e2e` to contain `&& playwright test -c playwright.profile.config.ts`; this card's AC1 test requires the string to be exactly the four runs. No `test:e2e` satisfies both, so one test file must change. `stage-build.md` step 3: a test that looks wrong goes to the person, not edited.
- **Proposed (default):** change only that one assertion in this card's test to check order and `&&` (main first, then pages, onboarding, alert-detail, each joined by `&&`, no `||` or `;`), allowing runs after it, as RISC-30's and RISC-13's checks do. Its name stays. RISC-30's tests stay unchanged.
- Pushed `e2719c9` so the pull request no longer conflicts; its pipeline is expected to fail at "Acceptance checks" on that one test. Card parked in Build with the question.

## Checkpoint, the card lead (ripley), 2026-12-18

- Learned: the merge is done and pushed (`e2719c9`); only the AC1 `test:e2e` equality fails.
- Open: the person's answer on changing that assertion.
- Next step: on "OK", edit line 148-151 of `RISC-36-AC1-alert-detail-specs.test.mjs` to an ordered regex check, commit, push, wait for a green pipeline on the head, rerun node acceptance locally, record the run, then `prime-done` to Ready for review with `--release`.
- Waits on: no card.

## Build after RISC-Q96's answer, the card lead (ripley), 2026-12-18

- sandeep.kumar answered RISC-Q96 item 1: "Loosen this card's AC1 check (default accepted)".
- Changed only the assertion of `tests/acceptance/RISC-36-AC1-alert-detail-specs.test.mjs` test "AC1 npm run test:e2e runs the main, pages, onboarding and alert-detail configs in that order, each required" (name unchanged): `test:e2e` must equal the four runs or start with them followed by ` && `, and contain no `||` or `;`. Dropping, reordering or making optional any of the four still fails it. No other test and no application code changed.
- Node acceptance on the worktree (`node --test tests/acceptance/*.test.mjs`, log `.prime/tmp/RISC-36/logs/ac1-loosened-acceptance.log` in the programme folder): 108 of 108 pass.
- Pipeline on the pushed head `6227aaf`: run 50280635885, success, every step. PR #17 ready (not draft), mergeable.
- Build's exit criteria hold. The move to Ready for review was refused: that stage is full (2 of 2, RISC-48 and RISC-51).

## Checkpoint, the card lead (ripley), 2026-12-18, after RISC-Q96

- Learned: Build is finished on `6227aaf` (pipeline green, 108 of 108 node acceptance checks locally).
- Open: only the move; Ready for review was full when I tried.
- Next step: when Ready for review has room, move RISC-36 there (no further code). If main moves first, merge it in and check the pipeline again.
- Waits on: no card; a free slot in Ready for review.

## Verify (Tess, third run): every criterion holds

Source-blind, one verifier. Checked commit `234de20` (PR #17 head) against main `001a3ed` and the reference risc-lab `cba2465`. The criteria were read from the person's answers (RISC-Q65 item 1, RISC-Q96) and the test names, not from this file. No `Note:` line was in the brief.

### Pipeline

- Run on `234de20`: [50281712801](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50281712801), success. Acceptance 108/108, build output 2/2, unit 1717/1717 (99 files), e2e: main 115, pages 31, onboarding 16, alert-detail 19, profile 15, all passed, no flaky or skipped.
- Red run (tests committed before the code): [50110312550](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50110312550) on `0fbce07`, unit step failed on the card's AC2/AC3 specs (3 files failed). Its e2e step was skipped, so the e2e red is my own run below (M0).

| Criterion | Test | Run on `234de20` | Result |
|---|---|---|---|
| AC1 19 reference specs pass | `tests/acceptance/RISC-36-AC1-alert-detail-specs.test.mjs` (7 checks); the 19 titles in `playwright.alert-detail.config.ts` | 50281712801, Acceptance checks and E2E tests (19 passed) | pass |
| AC2 page shows what the old one showed | `src/acceptance/risc-36/AC2-AC3-alert-detail-rules.spec.ts`, `AC2-id-change.svelte.spec.ts`, `e2e/risc-36-investigation.spec.ts` AC2 rows | 50281712801, Unit tests and E2E tests | pass |
| AC3 user flows (assign, close, escalate, notes, failed writes) | `AC2-AC3-alert-detail-rules.spec.ts`, `AC3-case-requests.svelte.spec.ts`, `AC3-failed-writes.svelte.spec.ts`, e2e AC3 rows | 50281712801, Unit tests and E2E tests | pass |
| AC4 existing tests unchanged, pipeline green | `tests/acceptance/RISC-36-AC4-tests-unchanged.test.mjs` and the whole run | 50281712801 | pass |

The AC1 check of `test:e2e` matches the person's RISC-Q96 answer: the four runs in order joined by `&&`, more may follow, no `||` or `;`.

### Side-by-side (reference production build in node:18 against this head's build, each served statically)

- Inputs: all 249 seeded alerts plus 5 edge ids (`AL-99999`, `AL-00000`, `al-00051`, `AL-00051%20`, `garbage`), every tab of each: 255 inputs. Captured: the page text (raw, whitespace not collapsed), h1, title, buttons with disabled state, selects with options and values, links with targets, inputs, dialogs, toasts, tabs with selection.
- Environments: en-US/UTC and ar-EG/America/New_York. 0 of 255 differ in each.
- Flows, each in a fresh browser: assign to me, reassign, unassign, close false positive (last reason, rationale with spaces), close true positive (blank rationale), cancel, add note (blank, then multi-line with spaces) on 8 alerts of every status and assignee kind: 80 runs, 0 differ, mock database state after each included.
- Escalation: open, new case, new case with investigator, existing case, blank title, on 7 alerts (no case, active case in pending_review, investigating and escalated, closed and SAR-filed cases): 35 runs, 0 differ, cases created and alert state included.
- Load under failure injection (failureRate 1): same error state in both.
- Masks and normalisations: none. Same fixed clock (2026-12-18T10:00Z) on both sides; the two public APIs aborted on both sides.
- Instrument check: the same comparer on the reference against itself across the two environments reports 250 of 255 differing (the time zone), so it sees differences.
- Not compared side by side: failed writes (the mock reads its failure setting at start-up, so a write cannot fail after a good load from outside the app; the admin page that toggles it is outside this card). They are covered by `AC3-failed-writes.svelte.spec.ts`, which M0 kills.
- Main against head: main has no investigation page; M0 runs the card's tests on main's page.

### Sensitivity (my own mutants, in a scratch copy)

| Mutant | Test that failed | Verdict |
|---|---|---|
| M0 page, Tabs and cases service back to main's | alert-detail run 18 of 19 failed; `risc-36-investigation.spec.ts` 18 of 18 failed; unit 12 of 30 failed (id-change, case-requests, failed-writes) | killed |
| M1 `in_review` no longer open for triage | AC3 new and in_review are open... | killed |
| M2 admins kept in the assignment list | AC3 the assignment list offers every active user but admins... | killed |
| M3 analysts kept in the investigator list | AC3 the investigator list offers active users who are neither admins nor analysts... | killed |
| M4 rationale not trimmed in the disposition | AC3 the disposition is "reason – rationale" with the rationale trimmed... | killed |
| M5 alert-detail run dropped from `test:e2e` | AC1 npm run test:e2e runs the main, pages, onboarding and alert-detail configs... | killed |
| M6 alert-detail run made optional (`|| true`) | same AC1 check | killed |
| M7 an existing test file changed and committed | AC4 no existing test is changed or removed | killed |


### Outside the criteria

- With failure injection set after the page loaded, escalation then opens the case detail page (main's, not this change), where the reference shows an Edit button and "Start investigation" enabled and this build disables it. Not caused by this card; the case page has no card yet.

Verdict: every criterion holds; to Offered.
