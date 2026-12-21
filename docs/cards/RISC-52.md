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

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-21

### In one paragraph

Port the old `CaseCreateComponent` as RISC-51 ported the list and RISC-13 the onboarding form: the rules as pure
functions in `case-create.ts` beside the page, the page as thin markup over them with the onboarding page's
touched / dirty pattern and `confirmLeave`. The reference's five specs then run unchanged in a project of their own.

### Design

- `case-create.ts`, from `case-create.component.ts` line by line:
  - `CaseForm` (`customerId`, `title`, `type`, `priority`, `assigneeId`, `summary`, `alertIds`) and `DEFAULTS`
    (type `aml`, priority `medium`, the rest empty).
  - `fromCustomer(form, c)`: the old `selectCustomer` patch: `customerId`, priority = `c.riskLevel`, type
    `sanctions` when `c.sanctionsHit` else `aml`, `alertIds` emptied, and `title` = `"<name> – "` (en dash) only
    when the title is empty.
  - `cleared(form)`: the old `clearCustomer` (`customerId` and `alertIds` emptied; type, priority and title kept).
  - `toggle(ids, id)`, `linkedAmount(openAlerts, ids)`.
  - `errors(form)`: `customerId` required; `title` required, 8 to 120 characters (Angular's `minLength` /
    `maxLength` count the raw value, spaces included, and `required` fails only on the empty string); `summary`
    required and at least 20. `shown(field)` = invalid and (touched or dirty), as the old `invalid()`; the customer
    message also when the customer is touched and none is chosen.
  - `toRequest(form)`: the old submit body: every field but the search text, `assigneeId` left out (undefined)
    for "Team queue".
  - `investigators(users)`: active users whose role is investigator or compliance officer, in the order given.
  - `searchFor(q, chosenName)`: `null` (ask nothing, no suggestions) when `q.trim()` is under 2 characters or `q`
    is the chosen customer's name; else the query `{ q, pageSize: 6 }`.
- `cases.ts`: `create(req)`: `api.post<Case>('/api/cases', req)`, and the `CreateCaseRequest` type from the old
  service.
- `+page.svelte`: the old markup and classes (`form-layout`, `card`, `field typeahead`, `input-icon`,
  `dropdown dropdown--inline`, `dropdown__item`, `selected-entity`, `check-row`, `form-row`, `field__hint`,
  `form-actions`). The search input with `use:autofocus`; the dropdown closes on `use:clickOutside`; the search
  waits 250 ms after the last keystroke, skips an unchanged value, and a newer search cancels an older one (the old
  `debounceTime`, `distinctUntilChanged`, `switchMap`); a failed search shows no suggestions. `dirty` is set by any
  edit the person makes (typing in any field, a select, an alert checkbox), never by the page's own patches (the
  preset, the title prefill), and never unset, as Angular's form `dirty`. `confirmLeave(() => dirty && !saved)`.
  `?customerId=` is read once on load: `customers.profile(id)` then `fromCustomer`; a failure leaves the empty form
  and shows nothing, as the old unhandled error did. On submit with errors: every field touched, nothing sent. On
  success `saved`, toast success "Case created" / "<id> has been opened.", `goto('/cases/<id>')`; on failure the
  button comes back (the error toast is `api`'s). The button reads "Creating…" and is disabled while sending.
- What sets `dirty` (fresh reader, finding 2; old ts lines 20, 77-91): typing in the search box (it is a form
  control, `customerSearch`), the title, the summary, the three selects and ticking an alert. Choosing a suggestion,
  "Change", the `?customerId=` preset and the title prefill are the page's own patches and do not. So preset, then
  "Change", then leaving asks nothing, as in the old app. The search input and the checkboxes carry a `name` so the
  onboarding page's catch-all `oninput`/`onchange` counts them.
- When the customer message shows (finding 1): `customerId` has no input, so it is never dirty and only "Create
  case" touches it (old ts 106). The message shows after "Create case" with no customer, and again after "Change"
  until a customer is chosen. Leaving the search box touches nothing. Title and summary messages show once the
  field is touched (blurred) or edited, or after "Create case".
- Open alerts (finding 3; old ts 79, 84, html 32): on each choice of customer, the preset included,
  `alerts.list({ customerId, status: 'open', pageSize: 50 })`; "Change" empties the list; a failed load shows "This
  customer has no open alerts." and no toast (reads do not toast, `api.ts` line 69).
- Markup the design keeps (finding 4): the title input's `maxlength="120"` (so the 120 limit's message cannot
  show by typing); the summary hint "N characters (min 20)", counting every character; the label "Link open alerts
  (N selected · <amount>)" (`money`); the chosen customer's `RiskScore`, name, id, industry and country by name
  (`countryName`); each suggestion's risk badge, name, id and country code. `+page.ts` (role guard) and the
  document title `New case · RiskGuard` stay as on main.
- `playwright.pages.config.ts`: `caseCreateSpecs` (the three "Opening a case" titles, the `/cases\/new$` smoke row,
  the profile's "investigators can open a case directly from the profile") in one project `case-create-desktop`
  over `cases.spec.ts`, `resilience.spec.ts` and `customers.spec.ts`, with its own grep, as RISC-47, -48 and -51
  did. The name must not collide with any pinned project (`desktop`, `mobile`, `case-detail-*`, `case-actions-*`,
  `case-list-*`). No phone project: the reference has no `/cases/new` phone row.

### Roadmap (also the card's tasks)

1. Acceptance tests, one per criterion, committed first and failing (Test design).
2. `cases.create` and `case-create.ts` with the old rules; AC3 and AC4's unit tests pass.
3. The page: subject (search, chosen customer, alerts), details, validation, create; the preset.
4. The leave guard and the e2e project; AC1, AC2 and AC5 pass.
5. Full pipeline green; sensitivity check (break one rule, see a test fail); move to Ready for review.

### Known differences (the person's to categorise; my proposed category)

1. Choosing a second customer quickly while the first one's open alerts are still loading: the old page showed
   whichever answer came back last, so it could list the first customer's alerts under the second. The new page
   keeps only the newest answer. No spec reaches it; it needs a change of customer within one request. Proposed:
   **intended** (the alerts listed are always the chosen customer's).

None other found: the list, detail and profile pages it links to are all on main.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1: The reference's `e2e/cases.spec.ts` stays byte-identical to risc-lab `cba2465`, and the new case-create run
  passes its three "Opening a case" specs: "validates required fields before creating", "creates a case for a
  customer with linked open alerts" and "warns before discarding a half-filled form".
- AC2: The same run passes, unchanged from the reference, the smoke row "/cases/new" (`e2e/resilience.spec.ts`)
  and "Customer 360 investigators can open a case directly from the profile" (`e2e/customers.spec.ts`).
- AC3: For the same choices, the page sends the same create request as the old component: `POST /api/cases` with
  the same fields and values (`customerId`, `title`, `type`, `priority`, `summary`, `alertIds`, and `assigneeId`
  only when an investigator is chosen; never the search text), and sends nothing while any rule fails; pressing
  "Create case" then shows every failing message. Shown by unit tests with expected values from the old
  component's code (risc-lab `cba2465`).
- AC4: The page's rules give what the old ones give:
  - choosing a customer sets the priority to its risk level and the type to Sanctions on a sanctions hit (else
    AML), empties the linked alerts, prefills the title "<name> – " only when it is empty, and loads that
    customer's open alerts (up to 50); "Change" clears the customer and its alerts; a failed alert load shows "This
    customer has no open alerts.";
  - the investigator choices are the active investigators and compliance officers after "Team queue"; the linked
    count and amount;
  - the three validation messages and when they show: title and summary once touched or edited; the customer once
    "Create case" is pressed, and again after "Change" until a customer is chosen;
  - the customer search: nothing asked under two characters or when the text is the chosen customer's name; at
    most six asked for; asked 250 ms after the last keystroke, not again for an unchanged text; only the newest
    answer shown; a failed search shows no suggestions;
  - `?customerId=` preselects that customer.
  Shown by unit or component tests (fake timers for the search).
- AC5: Leaving the page asks "Discard unsaved changes?" ("Cancel" stays with the form as typed, "Discard changes"
  leaves) after the person typed in any field (the customer search included), changed a select or ticked an
  alert. It asks nothing with no such edit (choosing a suggestion, "Change", the `?customerId=` preset and the
  title prefill are not edits), and nothing after the case is created. Shown by component tests (the e2e spec in
  AC1 covers one path).
- AC6:
  - `npm run check`, `npm run typecheck:e2e` and `npm run build` pass.
  - The existing tests are unchanged and pass, the build budgets among them.
  - The new tests pass.
  - The pipeline passes on the last commit.

**Reference gates** (`.prime/facts.md`):
- Type checking (reference `tsconfig.json`, strict, `strictTemplates`): AC6, through `npm run check` and
  `npm run typecheck:e2e`.
- Unit and e2e runners as RISC-7 set them (Vitest; `playwright.config.ts` and RISC-29's
  `playwright.pages.config.ts`): AC1 to AC6.
- Build budgets (reference `angular.json`: 4 kB of styles per component, 1.5 MB initial): AC6, through
  `tests/build/RISC-11-AC7-component-styles.test.mjs` and `e2e/risc-15-budget.spec.ts`.
- Linting: none in the reference, none here. Coverage thresholds: none in the reference (`karma.conf.js` only
  reports), none here.

**Proposed consequence:** contained. A client-side page over the mock back end in `localStorage`: its one write
goes to the in-browser mock database; no real data, money, security or other teams' code; no file matches the
consequence paths.

### Decisions I took (SA-3)

- The rules live in `case-create.ts` as pure functions, as `case-list.ts` and `customers/onboard` did, so AC3 and
  AC4 are unit tests and the page stays markup.
- The form's dirty and touched flags follow the onboarding page's pattern (RISC-13), which the person accepted.
- The e2e specs get their own project and grep, because RISC-16's, -36's, -47's, -48's and -51's acceptance tests
  pin the other projects' greps and the `test:e2e` script. RISC-30's profile run keeps leaving out the profile spec
  (its AC1 test pins that); this card's project runs it.

### Fresh reader (exit criterion)

Archie (fresh context, started by the card lead) read the design and criteria against the old code; six findings,
all resolved above, none a new known difference:
1. The customer message shows only after "Create case" (and after "Change"): design and AC4.
2. What sets `dirty` listed exactly (the search box and checkboxes count; patches do not): design and AC5.
3. Loading the open alerts, "Change" emptying them, a failed load: design and AC4.
4. Markup kept: `maxlength`, the summary hint, the alerts label, the chosen customer's details, `+page.ts` and the
   title: design.
5. AC3 reworded: nothing is sent while any rule fails, not only while a message shows.
6. The search timing (250 ms, unchanged text, newest wins, chosen name, failure): AC4.
Checked with no finding: validators, the request body, after-save, prefill and preset, the leave guard's wording,
Known difference 1, and the config change against every pinned acceptance test (SA-2).

### The person's answer (RISC-Q105, 2026-12-21, defaults accepted)

1. Criteria AC1 to AC6 as proposed above are the person's criteria; Known difference 1 is **intended**.
2. The profile spec "investigators can open a case directly from the profile" runs in this card's
   `case-create-desktop` project.
3. Consequence agreed as below.

Consequence: contained (client-side page over the in-browser mock back end; no real data, money, security or other teams' code)

## Test design, the card lead (ripley, lead-rajat.manik), 2026-12-21

Tests committed before any build: `dbd034f`. Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/22.

| Criterion | Test | How |
|---|---|---|
| AC1 | `tests/acceptance/RISC-52-AC1-case-create-specs.test.mjs` | `e2e/cases.spec.ts` blob equals risc-lab `cba2465`; the new `case-create-desktop` project's grep (`caseCreateSpecs`) selects the three "Opening a case" titles and nothing else of the spec; no other list of any run selects the card's five titles; other cards' pinned lines stay. That the three pass is the pipeline's E2E step. |
| AC2 | `tests/acceptance/RISC-52-AC2-smoke-profile-specs.test.mjs` | `resilience.spec.ts` and `customers.spec.ts` blobs equal `cba2465`; the project selects the `/cases/new` smoke row and the profile's "Open case" spec; RISC-30's `profileSpecs` still leaves it out. That both pass is the E2E step. |
| AC3 | `src/acceptance/risc-52/AC3-case-create-request.spec.ts` (node), `AC3-case-create-submit.svelte.spec.ts` (Chromium) | Defaults, validators (8/120 and 20 limits, raw length), the body's exact JSON (keys in the old order, `assigneeId` last and left out for "Team queue", no search text), `cases.create` posting to `/api/cases`; on the page: nothing sent while any rule fails and all three messages shown, the e2e choices' body, "Creating…" disabled, success toast and `goto('/cases/CS-02056')`, a failed create keeps the form. |
| AC4 | `AC4-case-create-rules.spec.ts` (node), `AC4-case-create-page.svelte.spec.ts` (Chromium) | `fromCustomer`, `cleared`, `toggle`, `linkedAmount`, `investigators`, `searchFor`; on the page: choice sets priority, type, prefill and loads open alerts (`pageSize: 50`), linked count and amount, no-alerts and failed-load text, "Change", the preset and a failed preset, investigator options, when each message shows, and the search timing on fake timers (250 ms after the last keystroke, under 2 characters, unchanged text, newest answer only, suggestion content, failure). |
| AC5 | `AC5-case-create-leave.svelte.spec.ts` (Chromium) | The page's `beforeNavigate` callback (through RISC-11's `confirmLeave`) is handed a link navigation by hand: not held untouched, after the preset and prefill, after "Change", or after focus alone; held after typing in the search, title or summary, each select, ticking an alert, and an undone edit; not held after a successful create, held after a failed one. The dialog's wording, Cancel and Discard are the e2e spec (AC1) and RISC-11's AC4 tests. |
| AC6 | `tests/acceptance/RISC-52-AC6-tests-unchanged.test.mjs` | No test file of main's tip changed or removed; every card test named by its criterion. `check`, `typecheck:e2e`, `build`, every test and the pipeline: observed on the last commit's run. |

Expected values were worked from the old component's code (cited by line in each file's header); there is no recorded
output of the old page beyond the five e2e specs, which run unchanged. One reading made precise while writing AC4:
the customer message's "again after Change" holds once "Create case" has touched the customer control (old html line
22, `customerId.touched && !customer`); "Change" before any "Create case" shows no message, and a test pins that.

How step 3 was done: before the build every new test ran and failed for the missing page or module only (Vitest: 75
of 75 failed, reasons "case-create.ts is missing", "cases.create is not exported yet", or the placeholder lacking the
form's fields; node: AC1 and AC2's project checks failed on the missing `caseCreateSpecs`, the blob and title checks
passed; AC6 passed). `npm run check` passed with the tests in. The set-up and checking code of each kind then ran
against the build (Build section).

Red run on `dbd034f`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50747445387. The pipeline stops
at its first failing step, "Acceptance checks": AC1's five and AC2's two project checks fail, each on the missing
`caseCreateSpecs` / `case-create-desktop` (the page is not built); the blob, title and AC6 checks pass. The Vitest
tests (AC3 to AC5) do not run there, so their red is the local run above, each failing for the missing module or page.
New behaviour, so no sensitivity check is owed by Test design; Build runs one anyway (break one rule, see its test fail).

## Build, the card lead (ripley, lead-rajat.manik), 2026-12-21

### In one paragraph

The roadmap's tasks, one commit each: `7b840e9` `cases.create` and `case-create.ts` (the old rules as pure functions);
`3e39ec3` the page (old markup and classes over the rules, the `?customerId=` preset, `confirmLeave(() => dirty &&
!saved)`); `0a5c8e1` the `case-create-desktop` Playwright project with `caseCreateSpecs`. Pipeline green on
`0a5c8e1`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50748577283 (acceptance 144 of 144,
build checks 2, unit 2305 in 116 files with the card's 75, e2e 115 + 54 + 16 + 19 + 15; the case-create project's
five reference specs pass). The final commit's run is linked under "Final run".

### Tasks (this Relay has no checklist, so they are ticked here)

1. [x] Acceptance tests first and failing: `dbd034f`, red run 50747445387 (Test design).
2. [x] `cases.create` and `case-create.ts`; AC3 and AC4 node tests pass: `7b840e9`.
3. [x] The page: `3e39ec3`; AC3 and AC4 page tests pass.
4. [x] The leave guard and the e2e project; AC1, AC2 and AC5 pass: `3e39ec3`, `0a5c8e1`.
5. [x] Pipeline green, sensitivity checks killed (below).

### Test mechanics corrected after the first run against the build (`0917e87`, no assertion changed)

Test design ran the tests only against the placeholder, where every one failed for the missing page; the first run
against the build showed five faults in how the tests reach the page, not in what they assert. All corrected in
one commit before any build commit, each listed in its message:
1. Vitest's `getByLabelText` is exact by default, and the old markup's labels also hold the hint, the error and the
   selected option's text (the accessible names are "Summary of concern * 0 characters (min 20)", "Priority Medium
   (30-day SLA)" and so on, as in the old app): matched as substrings (`exact: false`), as Playwright's e2e does.
2. The `$app/state` stub's exports are read once, so its `page.url` is now a live getter (the preset tests set it).
3. The search helper now waits for a new request instead of any.
4. A click that blurs the title is split from the "Create case" click: the title's message appears on blur and
   moves the button, so the press missed it (the old page moves the same way).
5. After "Change" the second choice types another text: the old debounce and `distinctUntilChanged` ask nothing for
   the same text typed within 250 ms of the change, and the page keeps that.
The page was not changed to fit any of them. The reviewer should weigh this commit.

### Sensitivity (in copies under `.prime/tmp/RISC-52/sens/`, records `s1.json`, `s2.json`)

1. Title prefill's en dash replaced by a hyphen in `case-create.ts`: **KILLED**, "AC4 the prefill uses an en dash
   between spaces" fails (baseline passed).
2. `saved = true` removed from the page's submit: **KILLED**, "AC5 leaving is not held once the create succeeded"
   fails (baseline passed).

### Compared, not compared, known differences (also in the pull request description)

- **Compared:** the reference's five e2e specs for this page run unchanged against the new build (3 "Opening a case",
  the `/cases/new` smoke row, the profile's "Open case"); the old component's rules and request body, as unit and
  component tests with expected values worked from its code (75 tests).
- **Not compared:** no recorded side-by-side of the old page beyond those specs; the look (styles) is the shared
  stylesheet's, checked only by the smoke and e2e specs; the confirm dialog's wording and buttons are RISC-11's.
- **Known differences:** 1. A quick change of customer shows only the newest customer's open alerts (the old page
  could show the earlier one's): intended (RISC-Q105).

README: the repository README carries no per-card sections (no earlier card added one), so the three parts are in
the pull request description and here.

## Build again after Review's send-back, the card lead (ripley, lead-rajat.manik), 2026-12-21

The blind reviewer found two guards no test caught. The page was right in both, so the page is unchanged and the
answer is tests (`cb69643`). The operator's note asked for a test for every guard and control on the page too, so
that is done as well: 32 new tests in three new files. No existing test changed; the harness gained an opt-in.

### The findings, each answered

1. `+page.svelte:161`, the customer rule on submit. New AC3 tests send "Create case" with only the customer missing
   (once on a fresh form, once after "Change"), with valid title and summary: nothing is sent and only the customer
   message shows. The title rule (7 characters, empty) and the summary rule (empty) now each have a test of their
   own too.
2. Known difference 1, the guards at `:108`, `:113`, `:116`, `:132`, `:133` and `:134`. The harness
   (`src/acceptance/risc-52/harness.ts`) gains `stub.honourAbort`. When it is on, an aborted request rejects at
   once with an `AbortError`, as `fetch` does. It is off by default. With it on by default, the existing test
   "only the newest answer is shown" would stop catching a missing run guard, because the stale request would be
   rejected first. The run guards are tested with the signal ignored: two customers' loads answer out of order, a
   stale load fails late, and a load answers after "Change". The aborts are tested with the signal honoured:
   "Change", a later preset choice, and leaving the page.

### Every other guard and control (operator's note)

- AC3 (`AC3-case-create-guards.svelte.spec.ts`): the shortest valid values are sent, and the type, priority and
  investigator the person picks are what is sent (picked values that differ from the customer's defaults). Enter
  in a field submits, but not while "Creating…". Cancel links to `/cases`. The title stops at 120 characters. The
  summary's count is shown.
- AC4 (`AC4-case-create-guards.svelte.spec.ts`): the search aborts the older request, ignores an older request's
  late failure, clears its suggestions when the text is cut under two characters, ignores an answer to a text since
  cut short, and does not search for the chosen customer's name. A click outside the search closes the suggestions.
  Without `?customerId=` no preset is read. Leaving the page cancels the debounce, the search and the alert load.
  Ticked alerts are not sent for the next customer.
- AC4 (`AC4-case-create-role.spec.ts`, node): `+page.ts` waits for the layout's sign-in guard, then asks for
  investigator, compliance officer or admin, and a refusal stops the load.
- Already covered by earlier tests, left as they were: the leave guard, when the messages show, the debounce and
  unchanged text, the preset and its failure, the ticks and amounts, and the failed create.

### Sensitivity, round 3 (`.prime/tmp/RISC-52/sens/s3.json`, script `s3-run.py`, programme folder)

There were 31 faults, one per guard or control, each put into the source alone and the 107 RISC-52 tests run. **31
of 31 were killed.** One fault (F9, alerts not emptied on "Change") at first survived. The test "the alerts listed
for one customer are gone after Change, while the next customer's load runs" was added, and it now kills F9. The
two faults the review named, F1 (`:161` customer) and F4/F6/F7 (`:113`, `:133`, `:134`), are each killed by the new
tests. Local: `npm run check` has 0 errors, and the RISC-52 Vitest run passes 107 of 107.

## Build after the second send-back, the card lead (ripley, lead-rajat.manik), 2026-12-21

The blind review of `bb035a3` named two gaps; per the operator's note only those two got tests. The page is
unchanged; no existing test changed.

- `:57` (title message once edited): `AC4-case-create-page.svelte.spec.ts`, "AC4 the title: once edited, before
  leaving the field; gone once valid". The title keeps focus, so only `changed.title` can show the message.
- `:137` and `:126` (the search reset on "Change"): `AC4-case-create-guards.svelte.spec.ts`, "after Change, the name
  of the customer just cleared is searched again" (the reviewer's James Rossi path, fails without `:137`) and "after
  Change, the text that found the customer is searched again, even typed at once" (fails without `:126`). The old
  page's `valueChanges` saw the patched name and the patched `''`, so `distinctUntilChanged` let both texts through.

Sensitivity, round 4: each of the three faults alone (drop `changed.title` at `:57`; drop `searchChanged('')` at
`:137`; drop `searchChanged(c.name)` at `:126`) fails exactly its new test, 1 of 110. Local: the RISC-52 Vitest run
passes 110 of 110; `npm run check` has 0 errors.

## Verify, Verify (tess, lead-rajat.manik), 2026-12-21

Source-blind verification of pull request #22 at `626a272`. Briefed from the card's description, the person's answer
RISC-Q105 (AC1 to AC6 as written in this file's Plan section at `084799e`, read for the criteria and Known difference 1
only), the person's note accepting test change `0917e87`, `.prime/facts.md`, the build files and the reference.
I read no other section of this file, no builder comment, commit body or scratch folder. To place mutants I searched
two new files for literals only (`grep`), which showed some code comments; noted here as the one view of the change.

### Pipeline on the last commit

Run [50771917266](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50771917266) on `626a272`
(pull_request): every step green (acceptance checks, check, e2e type check, build, build output, unit 2,340 of
2,340, e2e). Red run before the build:
[50747445387](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50747445387) on `dbd034f`, the
acceptance checks step failing (later steps skipped, so the unit acceptance tests were not seen red in the pipeline).

| Criterion | Tests (in run 50771917266) | Result |
|---|---|---|
| AC1 | `case-create-desktop`: cases.spec.ts "Opening a case" x3; `RISC-52-AC1-case-create-specs.test.mjs` | pass |
| AC2 | `case-create-desktop`: resilience smoke "/cases/new", customers "investigators can open a case directly from the profile"; `RISC-52-AC2-*` | pass |
| AC3 | `AC3-case-create-request.spec.ts` (18), `AC3-case-create-submit` (7), `AC3-case-create-guards` (12) | pass |
| AC4 | `AC4-case-create-rules` (17), `-page` (20), `-guards` (20), `-role` (2) | pass |
| AC5 | `AC5-case-create-leave.svelte.spec.ts` (14), and AC1's discard spec | pass |
| AC6 | check, typecheck:e2e, build steps; `RISC-52-AC6-tests-unchanged.test.mjs`; full unit and e2e suites | pass |

My own checks: `e2e/cases.spec.ts`, `customers.spec.ts`, `resilience.spec.ts` and `support/fixtures.ts` are byte-identical
(`cmp`) to risc-lab `cba2465`. Acceptance test files changed after `0917e87` lose two harness lines only, no expected value.

### Side by side (old Angular build of risc-lab `cba2465` against the new build at `626a272`)

Black-box Playwright probe of `/cases/new` (logged in as the investigator), same seed, both apps served statically:
headings, option lists of type, priority and investigator; validation messages empty, on touch, at the 7/8 title
and 19/20 summary edges, after "Create case", after choosing a customer and after "Change"; customer search for nine
texts (under two characters, padded, by ID, no match, six-capped) and the 250 ms debounce (none at 120 ms, shown at
620 ms); choosing seven customers (each risk level, three sanctions hits, zero to three open alerts): title prefill,
type, priority, alerts listed, count and amount after ticking, state after "Change"; title kept when typed first;
`?customerId=` preset for three customers; the leave dialog after ten kinds of edit and non-edit, plus preset-then-tick,
preset-then-untick, preset-then-Change; three creates (investigator and three alerts, team queue and no alerts,
sanctions customer with an officer and one alert): URL, the stored case record, the alerts it links, which tables change.
Mask: ISO time strings in stored records (creation times differ by run). Two environments: mock latency 0 ms (the e2e
setting) and fixed 300 ms. Result: identical outputs in both environments, no difference. A first run at the app's
default random 150-550 ms latency differed in two readings that a fixed latency removed (timing of my waits, not the app).
Known difference 1 (quick change of customer) was not probed; the person accepted it as intended.
Script and outputs: `.prime/tmp/RISC-52-tess/` (`probe/probe.mjs`, `probe/tick.mjs`, `sbs-*.json`).

### Sensitivity (my own mutants, `prime-sensitivity`, fresh copies)

| Mutant | Test run | Verdict |
|---|---|---|
| Undo: the page, its rules file and `cases.ts` back to main | `case-create-desktop` e2e | KILLED ("Opening a case") |
| Search debounce 250 -> 0 ms | risc-52 unit tests | KILLED (AC4) |
| Search page size 6 -> 7 | same | KILLED (AC4) |
| Search minimum 2 -> 1 character | same | KILLED (AC4) |
| Search again for the chosen name | same | KILLED (AC4) |
| Sanctions hit no longer sets type | same | KILLED (AC4) |
| Title minimum 8 -> 7 | same | KILLED |
| Summary minimum 20 -> 19 | same | KILLED |
| `assigneeId` sent for the team queue | same | KILLED (AC3) |
| Open alerts page size 50 -> 20 | same | KILLED (AC4) |
| Leave guard asks without an edit | same | KILLED (AC5) |
| Leave guard asks after the case is created | same | KILLED (AC5) |
| Form's `onchange` edit marker removed | same | SURVIVED, equivalent |

The survivor is equivalent: in Chromium a select and a checkbox also fire `input`, so the form's `oninput` marks the
edit. Shown black-box: the mutant's build gives the probe's outputs identical to the head's, and preset-then-tick asks.

### Verdict

Every criterion holds on `626a272`; the side by side agrees; the sensitivity check is done. Offered for acceptance.
Outside every criterion: the reference has no `/cases/new` phone row, so the page's phone layout is not tested.

### Verdict amended: send back to Build (same day, after pushing the section above)

The pull request does not merge with main: `git merge origin/main` at `626a272` (and at `f79af7a`) stops on a conflict
in `playwright.pages.config.ts`, where main's `8907ffd` (RISC-53, merged after this branch's base `ead3dc0`) also
changed the projects list. GitHub reports the pull request CONFLICTING, and no pipeline runs on the last commit
`f79af7a` (my docs-only commit), so AC6's "the pipeline passes on the last commit" cannot hold, and a person cannot
merge what would be accepted. Every criterion held on `626a272` otherwise (above).
Builder: merge main into `card/RISC-52`, keep both main's projects and `case-create-desktop` in
`playwright.pages.config.ts`, and get the pipeline green on that commit. Smallest command that shows it:
`git checkout 626a272 && git merge --no-commit origin/main` (conflict in `playwright.pages.config.ts`).
Re-verification then needs only the pipeline on the merge commit, the case-create e2e project and the side-by-side
probe rerun (`.prime/tmp/RISC-52-tess/probe/`), since the code under test is unchanged.

## Build after Verify's send-back (merge with main), the card lead (ripley, lead-rajat.manik), 2026-12-21

Verify sent the card back because the pull request no longer merged with main: RISC-53 and RISC-54 had added their lists and projects to `playwright.pages.config.ts` after this branch. Every criterion had held on `626a272`.

- Merge `eb1cac7` (main at `738653a` into `card/RISC-52`). The one conflict, `playwright.pages.config.ts`, is resolved by keeping both sides: `caseCreateSpecs` beside main's `transactionListSpecs` and `transactionDetailSpecs`, and the `case-create-desktop` project beside main's `transactions-desktop`, `transactions-phone` and `transactions-details-desktop`. Nothing else in the merge needed a hand. The page, the acceptance tests and the existing tests are unchanged by this card's commit; the only test files that differ from before are main's own.
- Pipeline on `eb1cac7`: run 50812608242, green. Acceptance checks 169 of 169 (RISC-52's AC1, AC2, AC6 among them, and RISC-53's and RISC-54's), unit 2368 of 2368 in 124 files (RISC-52's 110 among them), every e2e run green, the five case-create specs passed in `case-create-desktop`.
- Local on `eb1cac7`: `npm run check` 0 errors, `npm run typecheck:e2e` clean, acceptance checks 169 of 169, the case-create and three transactions projects 19 of 19, RISC-52's Vitest 110 of 110 (two first tests timed out at 5 s while the e2e run shared the machine; rerun alone, 110 of 110).
- Sensitivity: not rerun. The merge changes no line of the page or of the tests, so the earlier rounds (31 of 31, then 3 of 3) still describe them.
- PR #22: mergeable with main.

## Verify, Verify (tess, lead-rajat.manik), 2026-12-21

Verdict: ACCEPT
Checked: main 738653a (merged into the head) and head 484e4a7; today's main 45f1cde merged locally as well.
Summary: every criterion holds on head 484e4a7; side by side with the reference agrees on 67 scenarios (whitespace between flex items masked); 21 mutants, 19 killed, 2 equivalent.

Source-blind: briefed from the card, the person's answers (RISC-Q105, and the note accepting test change 0917e87), `.prime/facts.md`, README, `package.json`, `ci.yml` and `playwright.pages.config.ts`. The criteria AC1 to AC6 are written only in this file's Plan section, so I read that list and Known difference 1 as the person agreed them (commit 084799e) and nothing else of this file. Mutants were placed by `grep` on the changed files, reading only the matched lines. One slip: a full card read showed the blind reviewer's done comment; nothing in it was used.

### Criteria

| AC | Test (pipeline run 50814180675 on 484e4a7, green) | Own check | Result |
|---|---|---|---|
| AC1 | `RISC-52-AC1-*` (5 node checks); e2e `[case-create-desktop]` cases.spec.ts:50, :62, :83 | `cmp` of `e2e/cases.spec.ts` against risc-lab cba2465: identical. Same three specs green on a local merge with today's main | holds |
| AC2 | `RISC-52-AC2-*` (2); e2e resilience.spec.ts:28 `/cases/new`, customers.spec.ts:168 | `resilience.spec.ts`, `customers.spec.ts` and `support/fixtures.ts` identical to cba2465; green on the local merge | holds |
| AC3 | `AC3-case-create-request` (18), `-submit` (7), `-guards` (12) | 18 creates side by side (two roles, 9 choices each): the stored case, its timeline and its linked alerts agree; 5 invalid forms create nothing in either app | holds |
| AC4 | `AC4-case-create-rules` (17), `-role` (2), `-page` (20), `-guards` (20) | Choose for 8 customers (each risk level, two sanctions hits, most alerts, none), Change, 10 search texts, preset (4 values), investigator, type and priority options: agree | holds |
| AC5 | `AC5-case-create-leave` (14) | 21 ways of leaving (each kind of edit, no edit, preset, preset then tick by mouse and by keyboard, Change, after create, the Cancel link): dialog and outcome agree | holds |
| AC6 | Acceptance 169/169, check, typecheck:e2e, build, build output, unit 2368/2368, e2e 116+68+16+19+15 | Only additions to existing tests; `playwright.pages.config.ts` only adds a list and a project. Local merge with 45f1cde: acceptance, check, typecheck:e2e, build, build output and every e2e run green | holds |

Red run: 50747445387 on dbd034f (Test design): the acceptance step fails on the AC1 and AC2 checks; the later steps were skipped there, so AC3 to AC5's tests were first seen against the build.

### Side by side (reference risc-lab cba2465, built on Node 18, against head 484e4a7, both served statically)
- My own Playwright probe (`.prime/tmp/RISC-52-tess/v2/probe/probe.cjs`), Chromium 1440x900, en-US, UTC, roles investigator, compliance officer and admin. Compared: form values, options, messages, alert rows and the linked label, suggestions, the chosen customer, the URL, the toast, the leave dialog, and the case written to `riskguard.mockdb` (id and times masked, due days kept).
- 67 distinct scenarios, 0 differences after one mask: whitespace in text content (Svelte keeps a space between elements that Angular strips; every such element sits in a flex row, so nothing shows on screen). Known difference 1 (a quick change of customer) was not probed; the person called it intended.
- Environment axis: one browser and locale only. The change is one client-side page with no date or locale formatting of its own.

### Sensitivity (my own mutants, card tests run alone, baseline 110/110 twice)
- Killed (19): undo the change (108 fail); debounce 0; six suggestions to seven; two characters to one; no chosen-name check; no sanctions type; title prefill always; title 8 to 7; 120 to 121; summary 20 to 19; assigneeId always sent; inactive users kept; officers dropped; alerts 50 to 20; open status dropped; guard after create; guard off; edits not counted; customer message not touched by Create.
- Survived, equivalent (2): `toggleAlert` no longer setting dirty (ticking by mouse or keyboard still asks before leaving, with the preset so nothing else was edited); the customer message without its `|| !customer` (same in all 10 validation scenarios). Both built and probed against the reference.

### For the accept question
- Main moved after the pipeline run (RISC-56 merged). The merge is clean, and a local merge passes; the pipeline runs again on merge.
- Local unit runs of the whole suite time out under load on this machine in other cards' timing tests; the same files pass when run alone, on head and on the merge.
