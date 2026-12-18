# RISC-47: Cases, case detail page, read (slice A of 2)

Card: port the reference's case detail page at `/cases/:id`, keeping every user flow and UI. Needed by RISC-36 (escalate to a new case lands here) and by the old e2e specs listed in risk RISC-37 (created under its "mitigate" option).

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-17

### In one paragraph

One page in the reference (`case-detail.component.{ts,html}` and `workflow-stepper.component.ts`, 414 lines of Angular). The new app has most of what sits under it: the mock back end answers every call the page makes, and the confirm dialog with a comment box, `Tabs`, `Notes`, `Timeline`, `Badge`, `RiskScore`, `HasRole`, `EmptyState`, `ErrorState`, `Skeleton`, `PageHeader`, the case workflow rules and the formatters are on main. Missing: a case service (get, update, transition, notes, documents), the two SAR calls (get, create from case), the stepper, and the page. The 18 reference specs that open `/cases/:id` pass on the reference and all fail on the new app's placeholder. Measured against RISC-29's port (227 Angular lines became 367), this page comes to about 650-700 lines with its services: more than one slice. I propose two slices (below), a person's call.

### Where the application sits

- New app: `risc-lab-svelte`, worktree `.prime/tmp/RISC-47/work` in the programme folder, branch `card/RISC-47`, made from main `4f6489c`.
- Reference (read only): `risc-lab` at `cba2465`.
  - `src/app/features/cases/case-detail.component.ts` (213 lines), `.html` (170), `workflow-stepper.component.ts` (31).
  - Uses `CaseService` (get, update, transition, addNote, uploadDocument, deleteDocument; `core/services/case.service.ts`), `SarService` (get, createFromCase; `core/services/compliance.service.ts`), `ReferenceDataService.users$` (investigators: active, not analyst, not admin), `ConfirmService`, `ToastService`, `AuthService`, `CASE_TRANSITIONS` / `canTransition` / `CASE_STATUS_LABEL` (`core/utils/workflow.ts`).

### Baseline (before the change)

Main `4f6489c`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50068551169 (success): acceptance checks 73 pass, build-output checks 2 pass, unit 1307 pass in 84 files, e2e 80 (main config) + 9 (onboarding) + 16 (page specs) pass. Locally `npm ci` and `npm run build` pass in the worktree (Node 24.22.1, `.nvmrc` 24). Log: `.prime/tmp/RISC-47/logs/main-ci.log` in the programme folder.

### Commands (the new app's own)

`npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/acceptance/*.test.mjs`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (main config, `playwright.pages.config.ts`, `playwright.onboarding.config.ts`; builds and previews on 4317 itself, or `BASE_URL`). Pipeline: `.github/workflows/ci.yml`, job `ci`.

### Change map

- Lands in:
  - `src/routes/(app)/cases/[id]/+page.svelte`: the page (replaces the placeholder; keep `<title>Cases · RiskGuard</title>` as the placeholder sets it).
  - `src/routes/(app)/cases/[id]/case-detail.ts`: pure rules beside the page, unit tested without a browser: `reached(timeline)`, `detailTabs(case)`, `counterparties(transactions)` (top 6 by amount), `isActive`, transition list with `allowed` per role, the confirm options per transition, the 10 MB limit, `investigatorOptions(users)`.
  - `src/lib/components/WorkflowStepper.svelte` (or beside the page): the five-step stepper with the closed step.
  - `src/lib/core/services/cases.ts`: `get`, `update`, `transition`, `addNote`, `uploadDocument`, `deleteDocument` over `api`, same URLs, methods and bodies as `case.service.ts`. RISC-36's plan adds `list` to the same file: whichever merges second merges both.
  - `src/lib/core/services/sars.ts`: `get(id)` and `createFromCase(caseId)` only (`POST /api/sars`), as `compliance.service.ts`; the SAR card adds the rest.
  - `playwright.pages.config.ts`: this card's titles in `pageSpecs`; `e2e/cases.spec.ts` copied byte-identical from the reference and added to the desktop `testMatch`.
  - `playwright.config.ts` `deferredSpecs`: the `/cases/CS-02051` phone line moves to the page-spec run as RISC-29 did for `/customers` (pinned by RISC-15's acceptance test; the page-spec run takes it instead, the line stays).
- Uses, on main: `confirm` (title, message, confirmLabel, commentLabel, commentRequired, danger), `toast`, `auth`, `api` and `errorMessage`, `referenceData.users()`, `PageHeader` (crumbs, badge snippet), `Tabs`, `Notes`, `Timeline`, `Badge` (kinds `case`, `sar`), `RiskScore`, `Icon`, `HasRole`, `EmptyState`, `ErrorState`, `Skeleton`; `money`, `flag`, `countryName`, `fileSize`, `isPast`, `relativeTime`, `formatDate` (`'MMM d, y'`, `'MMM d, y HH:mm'`).
- Mock back end (on main, `src/lib/core/mock/mock-api.ts`): `GET /api/cases/:id` (418), `PATCH /api/cases/:id` (433), `POST /api/cases/:id/transition` (452; refuses `sar_filed` until the SAR is filed), `POST /api/cases/:id/notes` (470), `POST /api/cases/:id/documents` (480), `DELETE /api/cases/:id/documents/:docId` (490), `GET /api/sars/:id` (728), `POST /api/sars` (730; refuses a case that already has a SAR).
- Entry points: a person opens `/cases/:id` from the case list, global search ("CS-02051" jumps straight there), an alert's "Open case" link or its escalation, the customer 360 cases tab, a SAR's case link, a notification, or a bookmarked address (auth returns there after sign-in). What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. On success the page renders from the mock database in `localStorage`; a write (transition, assign, priority, summary, note, evidence, draft SAR) changes it, toasts where the reference does and reloads the case (draft SAR navigates to `/sar/<id>`). On failure: a read shows "Could not load case" with the message and "Try again"; a write toasts "Action failed" (RISC-12's api) and leaves the page as it was, busy cleared; a rejected token sends the person to `/login?expired=1` (RISC-11).

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The reference's specs that open `/cases/:id`, copied unchanged as scratch files and run against the new app's main build (`vite preview` on 4447, `BASE_URL`, retries 0); the reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all pass.

| Spec file | Titles | Reference `cba2465` | New app `4f6489c` |
|---|---|---|---|
| `cases.spec.ts` | 14 "Case investigation workflow" | 14 pass | 14 fail |
| `cases.spec.ts` | "Opening a case › creates a case for a customer with linked open alerts" | pass | fail |
| `resilience.spec.ts` | Smoke "/cases/CS-02051"; Fault tolerance "a failed detail request can be retried…"; Keyboard "confirmation dialogs focus their comment box" | 3 pass | 3 fail |
| `mobile.spec.ts` (`ref-mobile.spec.ts`) | "/cases/CS-02051 has no horizontal page scroll" | pass | fail |

Input count 19, differences 19, one group: the placeholder page has none of the feature (11 click timeouts, 7 "element not found", for example "shows the case header…": no heading "CS-02051"). Log: `.prime/tmp/RISC-47/logs/sbs-new.log` in the programme folder; the scratch spec and config were removed and are not committed.

Specs that only check the address `/cases/CS-…` (alerts "an escalated alert links to its case…", customers "alerts and cases tabs link through", SAR "…links to its case", shell "global search by ID jumps straight to a case", case list "search by case ID…") already reach the placeholder and belong to their own pages' cards.

Which card each belongs to:
- **This card (18):** the 14 "Case investigation workflow" specs, the 3 resilience specs, the phone spec.
- **Not this card:** "Opening a case › creates a case…" needs `/cases/new` (the create page). Alerts "escalating to a new case creates it and navigates there" (RISC-36's known difference 1) needs RISC-36's page and this one: whichever of the two merges second turns it on.

### INVEST and slice (`prime:slicing`)

Not one slice by the size limit. RISC-29's port grew 227 Angular lines to 367 (1.6x); at that rate this page is about 660 lines, plus about 60 of services: well over 400, and more than five roadmap steps. Independent of RISC-36 and RISC-30 (it needs nothing that is not on main). Valuable and testable either way.

Proposed split (one component at a time, read before write):
- **Slice A, "Cases: case detail page, read"** (this card, retitled): load, skeleton, error and retry; header with the status badge and the transition buttons (allowed or locked with "Requires …"); stepper; the five tabs with counts (overview with key values, summary, resolution, linked alerts, top counterparties; transactions; notes list; evidence list; timeline); Subject panel; Ownership selects shown; Regulatory filing panel (SAR link for investigator, officer and admin, plain ID for analysts; "No suspicious activity report…"). Specs: "shows the case header…", "QA decisions are locked…", "a case with a SAR links…", "analysts see the SAR ID…", "an unknown case…", Smoke, retry, phone: 8. About 400 lines.
- **Slice B, "Cases: case detail actions"** (new card, after A): transitions through the confirm dialog, summary edit, add note, evidence upload, size limit and removal, reassign and priority, draft SAR. Specs: "investigator submits…", "closing requires a comment", "cancelling a transition…", "officer returns…", "notes are added…", "evidence can be uploaded and removed", "rejects evidence over 10 MB", "reassigns the investigator…", "drafting a SAR…", "confirmation dialogs focus their comment box": 10. About 300 lines.

### Question asked (Assess)

The split, item 1 (default: split as above). A split is a person's act (`prime:flow-rules`); the exit criterion "one slice, or a person agreed its slices" waits on it.

### Decisions I took (SA-3)

- Rules in a pure module beside the page, as RISC-16, RISC-29 and RISC-36 do.
- `cases.ts` here with the page's calls; RISC-36's `list` lands in the same file, merged by whichever card is second.
- `sars.ts` with the two calls the page needs only.

### Risk seen beyond this card

The case list (`/cases`) and the create page (`/cases/new`) are placeholders with no card. At least 6 reference specs need them (case list 5, "Opening a case" 3, auth "the session survives a full page reload"). Posted as a risk note for Pim.

### Answer and outcome (Assess)

RISC-Q84 answered by rajat.manik, 2026-12-17 16:18: split as proposed. This card is slice A, retitled "Cases: case detail page, read" (8 reference specs, listed above). Slice B is RISC-48, "Cases: case detail actions" (10 specs), created by the person and linked from this card; it follows this one. Main `904b871` merged into the branch (`20881d0`: RISC-16's alerts page; nothing in this card's change map moved). Every Assess exit criterion holds.


## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-17

### In one paragraph

Slice A ports the case detail page as the reference shows it, reading only: two service calls (`GET /api/cases/:id`, `GET /api/sars/:id`), the page's rules in a pure module, the stepper, and the page. Every control that writes (transition buttons, summary edit, note form, evidence upload and removal, the two Ownership selects, Draft SAR) is drawn but inactive until RISC-48 wires it (Known differences 1). The 8 reference specs listed in Assess turn on in RISC-29's page-spec run.

### Design

- `src/lib/core/services/cases.ts`: `cases.get(id)` over RISC-11's `api` (`GET /api/cases/${id}`), typed `CaseDetail`. RISC-48 adds update, transition, addNote, uploadDocument, deleteDocument; RISC-36 adds what it needs. Whoever merges second merges the object.
- `src/lib/core/services/sars.ts`: `sars.get(id)` (`GET /api/sars/${id}`), typed `Sar`. RISC-48 adds `createFromCase`.
- `src/routes/(app)/cases/[id]/case-detail.ts`, pure, each a copy of the old component's getter:
  - `reached(timeline)`: furthest of open, investigating, pending review, escalated, SAR filed named in a timeline message (lower case, first `_` read as a space), else open.
  - `stepIndex(status, reached)`: the stepper's `current`.
  - `detailTabs(c)`: the five tabs with counts (Overview has none).
  - `counterparties(transactions)`: grouped by name and country, count and summed amount, largest amount first (the page shows six).
  - `isActive(c)`: not closed.
  - `transitionsFor(status, role)`: `CASE_TRANSITIONS[status]`, each with `allowed` from `canTransition`; none without a user.
  - `investigatorOptions(users)`: active, not analyst, not admin, in the order received.
- `src/lib/components/WorkflowStepper.svelte`: the old stepper's markup and classes (`stepper`, `stepper--closed`, `is-done`, `is-current`, check icon 12/3, lock icon 12, "Closed" step).
- `src/routes/(app)/cases/[id]/+page.svelte`, the old template's markup and class names, so RISC-14's global stylesheet styles it:
  - load on the route's `id` and again when it changes; skeleton (6 rows, 60 high) only when no case or another case is shown; a SAR read that fails leaves the SAR empty; a case read that fails shows `ErrorState` "Could not load case" with the message. "Try again" reloads only when a case was already shown, as the old `reload()` does (kept).
  - header: ID, title, crumbs Cases > ID, status badge; one button per transition, `btn--secondary` for closing, else `btn--primary`, lock icon and `title="Requires …"` when not allowed.
  - stepper card; tabs with Overview (key values, summary or "No summary recorded.", resolution banner, linked alerts or the empty state, top six counterparties), Transactions, Notes (RISC-28's `Notes`, read only), Evidence (list or "No evidence attached"), Timeline.
  - side: Subject (risk score 56, name, ID, country name, PEP, Sanctions and Adverse media badges, Profile link), Ownership (Investigator with "Team queue" and the investigators, Priority), Regulatory filing (the SAR's ID as a link for investigator, compliance officer and admin through `HasRole`, plain for others, jurisdiction and reference number, status badge; or "No suspicious activity report has been drafted for this case." and Draft SAR for those three roles).
  - `<title>Cases · RiskGuard</title>`, as the old parent route gives this page.
- e2e: `e2e/cases.spec.ts` copied byte-identical from risc-lab `cba2465`; `playwright.config.ts` adds it to the desktop `testIgnore` only (its `deferredSpecs` lines stay, pinned by RISC-15's test); `playwright.pages.config.ts` gets a list of its own, `caseDetailReadSpecs`, with the 8 titles, added to `grep`, and `**/cases.spec.ts` in the desktop `testMatch`.

### Roadmap

1. Services `cases.get` and `sars.get`.
2. `case-detail.ts` rules.
3. `WorkflowStepper.svelte`.
4. The page: load, error, header, stepper, tabs and side panels, write controls inactive.
5. Pipeline green with the acceptance tests unchanged; sensitivity check; pull request ready for review.

Test design comes before step 1: the copied spec and both configs, and the tests named by criterion.

### Known differences (the person's to categorise; my proposed category)

1. **Write controls inactive until RISC-48.** Between this card's merge and RISC-48's, every case reads as the old app shows a closed case: transition buttons shown but disabled (the locked ones keep their lock icon and "Requires …" title, the allowed ones have none); no summary Edit, no note form, no evidence drop zone or Remove buttons; the Investigator and Priority selects disabled; Draft SAR shown, disabled. No write request is sent. Proposed: **intended, until RISC-48**.
2. **Not run until RISC-48:** the 9 other "Case investigation workflow" specs and resilience "confirmation dialogs focus their comment box". Not run until their own cards: "Case list" (5), "Opening a case" (3), auth "the session survives a full page reload". Proposed: **outside the agreed inputs** of this slice.

Nothing else differs as a person sees it: texts, labels, classes, date patterns, the six-counterparty cut, the investigator filter and the "Try again" rule are the old app's.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1: The reference's `e2e/cases.spec.ts` is in the app, content unchanged from risc-lab `cba2465`. The page-spec run passes its five "Case investigation workflow" specs "shows the case header, stepper, tabs and subject", "QA decisions are locked for investigators (four-eyes)", "a case with a SAR links to the filing", "analysts see the SAR ID but cannot open it" and "an unknown case shows an error state"; the specs in Known differences 2 do not run.
- AC2: The page-spec run passes the reference's phone spec "/cases/CS-02051 has no horizontal page scroll" (`e2e/ref-mobile.spec.ts`) and, from `e2e/resilience.spec.ts`, the smoke row "/cases/CS-02051" and "a failed detail request can be retried once the backend recovers", all unchanged.
- AC3: The case and SAR services send the same request as the old ones (method, path, no body) for `cases.get` and `sars.get`, shown by unit tests.
- AC4: For every case in the seed, the page's rules give what the old component's getters give: the stepper step, the tabs with their counts, the counterparties and their order, active or not, and for each of the four roles the transitions and which are allowed; and the Investigator list is the old one for the seeded users. Shown by a side-by-side golden file made by running the old getters' code over the case details the reference's own mock back end returns.
- AC5:
  - `npm run check`, `npm run typecheck:e2e` and `npm run build` pass.
  - The existing tests are unchanged and pass, the build budgets among them.
  - The new tests pass.
  - The pipeline passes on the last commit.

**Reference gates** (`.prime/facts.md`):
- Type checking (reference `tsconfig.json`, strict, `strictTemplates`): AC5, through `npm run check` and `npm run typecheck:e2e`.
- Unit and e2e runners as RISC-7 set them (Vitest; `playwright.config.ts` and RISC-29's `playwright.pages.config.ts`): AC1 to AC5.
- Build budgets (reference `angular.json`: 4 kB of styles per component, 1.5 MB initial): AC5, through `tests/build/RISC-11-AC7-component-styles.test.mjs` and `e2e/risc-15-budget.spec.ts`.
- Linting: none in the reference, none here. Coverage thresholds: none in the reference (`karma.conf.js` only reports), none here.

**Proposed consequence:** contained. A read-only client-side page over the mock back end in `localStorage`: no real data, money, security or other teams' code; no file matches the consequence paths.

### Decisions I took (SA-3)

- Only the two reads in this slice's services; the writes go with RISC-48, which uses them.
- Inactive write controls drawn rather than left out, so the layout and the locked-button spec are the old app's from the start and RISC-48 only wires them.
- No acceptance test pins Known differences 1: RISC-48 removes it, and a test of it would be an existing test RISC-48 had to change.
- Its own list in `playwright.pages.config.ts`, as RISC-16 did, because RISC-29's and RISC-16's acceptance tests read their own lists.
- Acceptance test names `RISC-47-ACn-…`.

### Fresh reader (exit criterion)

No specialist is listed in this run's brief, so no fresh agent could be started. I read the design again, cold, against the proposed criteria, the reference's component, template and specs, and main `904b871`. Findings, each resolved:

1. The app has four roles (`analyst`, `investigator`, `compliance_officer`, `admin`), not five: AC4 corrected.
2. Four tabs carry a count; Overview has none: AC4 now says "the tabs with their counts".
3. AC4's golden needs a source a checker can rerun: it now names the old getters' code run over what the reference's own mock returns for each seeded case (as RISC-29's date golden ran Angular's own `formatDate`).
4. The pieces the design leans on exist on main: `Notes` takes `readonly`, `HasRole` takes a `fallback` snippet (the old `else` template), `Tabs` shows a count only when one is given, `CASE_TRANSITIONS` and `canTransition` are in `src/lib/core/utils/workflow.ts`. No change.
5. The old "Try again" does nothing when no case was ever shown (`reload()` needs `data`). The retry spec reloads the browser page, so it does not depend on it; the port keeps the old rule. No change.
6. `cases.ts` is touched by this card, RISC-36 and RISC-48, and `sars.ts` by this card and RISC-48: whoever merges second merges the object. Written under Design. No change.

### Answer and outcome (Plan), ripley (lead-sandeep.kumar), 2026-12-18

RISC-Q85, answered by rajat.manik on 2026-12-17 16:31 UTC, defaults accepted:

1. Criteria AC1 to AC5 under "Proposed criteria": **agreed as written**. They are the person's criteria from here on; this section is their record (the card's description is not edited).
2. Known difference 1 (write controls inactive): **intended, until RISC-48**. Known difference 2 is covered by AC1's last clause ("the specs in Known differences 2 do not run"), agreed with it.
3. Consequence: **contained**.

Consequence: contained (read-only client-side page over the in-browser mock back end; no real data, security, money or other teams' code)

Roadmap tasks on the card's checklist (Relay): 1 Test design, 2 Services, 3 Rules, 4 Stepper, 5 Page, 6 Pipeline green and ready for review.

Fresh reader: no specialist could be started in this run either; the self-read findings 1 to 6 above stand resolved, and the person's agreement to AC1 to AC5 came after them.

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-18

### Tests, one or more per criterion

| Criterion | Test | Runs in |
|---|---|---|
| AC1 | `tests/acceptance/RISC-47-AC1-case-detail-read-specs.test.mjs`: `e2e/cases.spec.ts` byte for byte (blob `88a9528…`, risc-lab `cba2465`); its 22 titles; the case-detail projects select exactly the 5 read specs and none of Known differences 2; no other run selects them; main run leaves the file out. The 5 specs themselves: `e2e/cases.spec.ts` in the pages run, project `case-detail-desktop` | acceptance checks; E2E tests |
| AC2 | `tests/acceptance/RISC-47-AC2-phone-smoke-retry-specs.test.mjs`: resilience and phone specs still byte for byte; exactly the `/cases/CS-02051` phone and smoke rows and the retry test selected, each on the reference device. The 3 specs: pages run, projects `case-detail-desktop` and `case-detail-phone` | acceptance checks; E2E tests |
| AC3 | `src/acceptance/risc-47/AC3-case-sar-requests.svelte.spec.ts`: `cases.get` and `sars.get` each one GET, path, no query, no body, answer equals the mock's; unknown case rejects | unit, Chromium |
| AC4 | `src/acceptance/risc-47/AC4-case-detail-rules.spec.ts` over `AC4-case-detail-golden.json` (55 cases, 4 roles and no user, 8 users): step, stepper index, tabs and counts, counterparties and order, active, transitions and `allowed`, Investigator list. A first test ties the golden inputs to this app's seed | unit, Node |
| AC5 | `tests/acceptance/RISC-47-AC5-tests-unchanged.test.mjs` (no existing test file changed against main's tip; card tests named by criterion). Check, e2e type check, build and every test: the pipeline on the last commit, observed | acceptance checks; pipeline |

**Golden (AC4).** `docs/cards/RISC-47-sbs/build-golden.mjs <risc-lab> <node_modules with typescript 4.9.5 and rxjs 7.8.1> <out dir> <golden.json>` transpiles the old component, stepper, mock API, mock DB and seed (and what they import) with TypeScript's `transpileModule`; `@angular/*` become no-op stand-ins (decorators that do nothing), rxjs is real. It builds the old seed at 2026-12-09 12:00 UTC, asks the old `MockApi` for `GET /api/cases/:id` per case, sets it as the old component's `data` and reads the getters; stepper `current` from the old stepper class; `investigators$` over the old `GET /api/users`. Two runs gave byte-identical output. Statuses covered: sar_filed 18, pending_review 12, closed 12 (all reached pending review), escalated 7, investigating 6; at most 6 counterparties in any case.

### Decisions I took (SA-3)

- **The 8 e2e titles run in two projects of their own inside the pages run** (`case-detail-desktop`, `case-detail-phone`, each with `grep: caseDetailReadSpecs`), not in the run's top-level grep as Plan said: RISC-16's AC1 test pins that grep to `[...pageSpecs, ...alertQueueSpecs]`. Not a config of its own as RISC-36 did: RISC-36's AC1 test (not yet on main) pins the `test:e2e` script to an exact string, so any new config would break it when both merge. `npm run test:e2e` is unchanged. Playwright's project `grep` replaces the config's (checked with `--list`: 8 tests in the two projects, the other 23 as before).
- `playwright.config.ts`: `**/cases.spec.ts` added to the desktop `testIgnore` (union, as RISC-16 did); `deferredSpecs` unchanged. `.gitattributes`: `e2e/cases.spec.ts -text`.
- The seed is loaded by path in the AC4 test (`import.meta.glob`), as the port's modules are: a static import made `svelte-check` type-check core under the app's tsconfig (30 errors).

### Step 3: each test can pass

Stand-ins in the worktree, never committed (copies in `.prime/tmp/RISC-47/standin/`): the old getters transcribed as `case-detail.ts`, and two one-line services. With them the 171 unit tests pass (`td-unit-standin.log`; the first try failed on the stand-in's own `$lib` import, SvelteKit 3 wants `#lib`). Without them: 170 fail, 1 passes (the golden check), each failure "… is missing (the RISC-47 port is not built yet)" (`td-unit-risc47.log`). Acceptance checks 91 of 91 pass locally (AC1 and AC2 check wiring; their e2e specs are the proof). `npm run check` 0 errors, `npm run typecheck:e2e` passes. Logs in `.prime/tmp/RISC-47/logs/` in the programme folder.

### Sensitivity Build must run

AC1, AC2 are new behaviour (red now). For AC4: in a copy, sort counterparties ascending, then let `reached` ignore `sar_filed`: AC4 must fail each time. For AC3: send `/api/case/<id>`: AC3 must fail.

### Pipeline on the tests commit

Draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/18, linked from the card. Run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50209130241 on `ce05763`: acceptance checks, check, e2e type check, build and build output pass; unit tests fail, 170 of 1510, all in the two RISC-47 files (the other 88 files pass), each failure "… is missing (the RISC-47 port is not built yet)", the same 170 as locally. E2E tests were skipped because the unit step failed, so the pipeline does not show the 8 e2e specs red; Assess's side-by-side did (all 8 fail on the placeholder, `sbs-new.log`), and the page is not built since, so they are red for the missing page. Build's pipeline is their first run here.

Risk posted (risk_note): RISC-36's AC1 test pins the whole `test:e2e` script.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-18

### What was built (commit 13b0106)

- `src/lib/core/services/cases.ts` (`cases.get`) and `src/lib/core/services/sars.ts` (`sars.get`), one GET each through `api`.
- `src/routes/(app)/cases/[id]/case-detail.ts`: the old getters (`reached`, `stepIndex`, `detailTabs`, `counterparties`, `isActive`, `transitionsFor`, `investigatorOptions`) and `lockTitle`, `MAX_UPLOAD` for RISC-48.
- `src/lib/components/WorkflowStepper.svelte`: the old stepper's markup and classes.
- `src/routes/(app)/cases/[id]/+page.svelte`: the old template, read only. Transition buttons, Investigator and Priority selects and Draft SAR drawn and disabled; no summary Edit, no note form, no drop zone, no Remove buttons (known difference 1, agreed). A newer load (another id) makes an older one's answers go unseen, as the old `switchMap`.
- `src/lib/core/reference.ts`: `CASE_TRANSITIONS`, `canTransition` and the `CaseTransition` shape added to RISC-11's door into the reference code. A direct import of `utils/workflow.ts` made `svelte-check` report its type imports (5 errors); every page reaches those files through this door.

### Proof

| Criterion | Evidence |
|---|---|
| AC1 | Pages run, project `case-detail-desktop`: the 5 read specs pass locally (`build-e2e-pages.log`, 31 of 31) and in the pipeline (below). Wiring checks pass (acceptance checks 93 of 93 locally, with build output) |
| AC2 | Same run: `/cases/CS-02051` smoke, retry, and phone (`case-detail-phone`) pass |
| AC3 | `AC3-case-sar-requests.svelte.spec.ts` passes; sensitivity: `/api/case/` instead of `/api/cases/` KILLED (`RISC-47-sbs/sens3.json`) |
| AC4 | `AC4-case-detail-rules.spec.ts` passes over the golden (55 cases); sensitivity: counterparties ascending KILLED (`sens1.json`), `reached` blind to `sar_filed` KILLED (`sens2.json`) |
| AC5 | `npm run check` 0 errors, `npm run typecheck:e2e` passes, unit 1510 of 1510 in 90 files, acceptance tests unchanged since ce05763 (`git diff --stat ce05763 HEAD` touches no test file); pipeline on the last commit: see below |

Pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50222087253 on `13b0106`: success. Acceptance checks 91 pass, build output 2 pass, check, e2e type check and build pass, unit 1510 of 1510 in 90 files, E2E main 96, pages 31 (the 8 case-detail specs among them, first run in the pipeline), onboarding 16, none failed. The docs-only commit after it has its own run, linked from the pull request.

Local logs: `.prime/tmp/RISC-47/logs/build-*.log` in the programme folder. Main had not moved since the branch's last merge (`904b871`), checked by fetch before the push.

### Decisions I took (SA-3)

- Sensitivity copies link the worktree's `node_modules` (the tool copies the tree without it).
- The skeleton shows while `loading` alone, as the old template (`*ngIf="loading"`); the error state can show beside an older case, as the old one did.

## Build after blind review, the card lead (ripley, lead-sandeep.kumar), 2026-12-18

The blind reviewer sent the card back with two findings (comment 01a28768). Both fixed in commit `7fafec2`; the acceptance tests are unchanged.

| Finding | What I did | Proof |
|---|---|---|
| 1. The stepper recomputed `FLOW` and `current` itself, so AC4's `stepIndex` was not what drew the steps | `FLOW` and `stepIndex` moved to `src/lib/case-flow.ts`; `WorkflowStepper.svelte` draws from `stepIndex`, and `case-detail.ts` re-exports both (AC4 loads them there, unchanged). New `src/lib/components/WorkflowStepper.svelte.spec.ts` draws the stepper for each of the 55 seeded cases and checks the ticked, current and closed steps and labels against the golden `stepIndex` recorded from the old code, plus an open case at step 1 | 56 tests pass; sensitivity `sens4.json` (done mark `i <= current`) KILLED |
| 2. Overdue Due colour, six-row Top counterparties cut, in/out sign and colour untested | New `src/routes/(app)/cases/[id]/page.svelte.spec.ts` renders the page (case service stubbed with the mock back end's own answer, `$app/state` faked by `page-state.svelte.ts`): Top counterparties rows equal the golden's first six with the old cells for all 55 cases (no table when none); a crafted case with eight counterparties shows the six largest in order; every seeded transaction row's sign and colour follow its direction, plus a crafted in/out pair; Due is red only for an active case past due (four combinations) | 102 tests pass; sensitivity KILLED: `sens5.json` (Due without `isActive`), `sens6.json` (cut at 7), `sens7.json` (sign swapped), `sens8.json` (colours swapped) |

Local, on the fix commit: `npm run check` 0 errors; `npm run test:unit` 1668 of 1668 in 92 files (was 1510 in 90). Acceptance and e2e runs: the pipeline on the branch's last commit, linked from pull request #18 and the Build done comment. Sensitivity recipes rerunnable from `docs/cards/RISC-47-sbs/sens4.json` to `sens8.json` (they link the worktree's `node_modules`, as before).

Decision (SA-3): the steps and `current` live in `src/lib` beside the stepper, not in the route folder, so a shared component does not import from a route; the rules module re-exports them so AC4 is unchanged.

## Checkpoint

- Stage (2026-12-18, Build after blind review): both findings fixed, see the section above; pull request #18 ready for review, card moved to Ready for review and released.

- Stage (2026-12-18, Build): Build done, pull request #18 ready for review, card moved to Ready for review and released. The older notes below are from Test design.
- Stage: Test design done, card moved to Ready to build and released (context budget past half; the charter's checkpoint rule).
- Learned: SvelteKit 3 here wants `#lib`, not `$lib`; importing core files statically from `src/acceptance` makes `svelte-check` type-check core under the app tsconfig (use `load` by path). The pages run's top-level grep is pinned by RISC-16; new e2e titles go in projects with their own `grep`.
- Decisions: see Test design, "Decisions I took".
- Open items: none for a person. Merge note: RISC-36 adds `src/lib/core/services/cases.ts` with `list`; whichever merges second keeps both, and `cases.get` goes beside `list`.
- Next step: Build, roadmap tasks 2 to 6 on the card's checklist: services, `case-detail.ts` (the stand-in in `.prime/tmp/RISC-47/standin/` is the old getters transcribed, with `#lib` imports), `WorkflowStepper.svelte`, the page per Design, then the sensitivity checks above, the pipeline green with the tests unchanged, and the pull request ready for review.
- Waits on: no card.

## Verify, Verify (Tess, verifier 1 of 1), 2026-12-18

Blind check: I read the card's description and the person's two answered questions (split; AC1 to AC5 agreed, Known difference 1 intended until RISC-48, contained), `.prime/facts.md`, the build files, the tests and the reference. I did not read this file's earlier sections, the change's source, the pull request text or the builder's notes. The pipeline log names test files; that is all it told me. No `Note:` line was in my brief.

Pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/18, head `8f6f001` (contains main `904b871`).

### Criteria

| Criterion | Test | Green run on `8f6f001` | Red run |
|---|---|---|---|
| AC1 five read specs of `cases.spec.ts` | e2e/cases.spec.ts (byte-identical to risc-lab cba2465): header/stepper/tabs/subject, four-eyes lock, SAR link, analyst SAR ID, unknown case; tests/acceptance RISC-47-AC1 (selection) | [50226445135](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50226445135): 5/5 passed (case-detail-desktop) | not in the pipeline (e2e skipped while unit was red); my run against main's build: 5/5 fail |
| AC2 phone, smoke and retry specs | ref-mobile `/cases/CS-02051` no horizontal scroll, smoke `/cases/CS-02051`, "a failed detail request can be retried"; tests/acceptance RISC-47-AC2 | 50226445135: 3/3 passed | as AC1: my run against main: 3/3 fail |
| AC3 two service reads | src/acceptance/risc-47/AC3-case-sar-requests.svelte.spec.ts | 50226445135: 3/3 passed | [50209130241](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50209130241) on `ce05763`: 3/3 failed |
| AC4 golden side-by-side of the page rules | src/acceptance/risc-47/AC4-case-detail-rules.spec.ts (168) | 50226445135: 168/168 passed | 50209130241: 167/168 failed (the golden-coverage check passed, as it should with no port) |
| AC5 check, build, existing tests unchanged | pipeline steps Check, Type check e2e, Build, Build output, Unit, E2E; tests/acceptance RISC-47-AC5 | 50226445135: every step green | n/a (kept behaviour) |

AC5 by my own look: against main the change modifies no existing test file; it adds files and edits two Playwright configs (adds `cases.spec.ts`, new on this branch, to the main run's ignore list and two case-detail projects to the pages run). No existing spec is dropped.

### Side-by-side (reference risc-lab cba2465 on Node 18 against `8f6f001` on Node 24, static builds)

- Reference e2e: the 8 card specs pass on the reference build, on `8f6f001`, and fail 8/8 on main `904b871`.
- Page sweep (`RISC-47-verify/sweep.cjs`): 63 ids (CS-02001 to CS-02060, CS-99999, `cs-02051`, `CS-2051`) x 4 roles (analyst, investigator, officer, admin) = 252 pages, every tab clicked; desktop 1440x900 and Pixel 7; en-US, UTC. Compared: title, h1, headings, tabs, buttons (name, disabled, title), links (name, href), selects (label, value, options, disabled), the main area's visible text, horizontal scroll, page errors.
- Result, both viewports: 252/252 pages agree once two things are set aside: (1) Known difference 1, accepted: on the new page the transition buttons, Draft SAR and the Investigator and Priority selects are shown disabled, and the summary Edit, the note form and the evidence drop zone are absent, which is what the old app shows on a closed case (checked: the old app shows none of the three on its 12 closed cases); same direction as the answer, no wider. (2) Clock: 30 desktop and 25 phone panels differ only in an HH:MM one minute apart, because the mock seed is built from the load time; the old app against itself at another time shows 544 such panels. Whitespace between text nodes was removed before comparing (Angular and Svelte lay it out differently); nothing else was masked. No page errors, no horizontal scroll on either side.
- Instrument: I regenerated the rules from the old getters over the old seed at 2026-12-09T12:00Z by my own script (`RISC-47-verify/regen-golden.ts`) and compared field by field with `AC4-case-detail-golden.json`: 55 cases, reached step, stepper index, tabs and counts, counterparties and order, active, transitions per role and with no user, Investigator list: 0 differences. Compared as parsed values, not raw bytes (the file's layout is its writer's).

### Sensitivity (`prime-sensitivity`, records in `RISC-47-verify/sens-m*.json`)

- Undo the change (main's build): AC1/AC2 e2e 8/8 fail. KILLED.
- Counterparties sorted ascending: AC4 fails. KILLED.
- Reached step without `_` to space: AC4 fails. KILLED.
- Admins let into the Investigator list: AC4 fails. KILLED.
- SAR read sent to `/api/sar/`: AC3 fails. KILLED.

### Verdict

Every criterion holds on the latest commit; side-by-side agrees within the one accepted difference; sensitivity done. Gap outside the criteria, for the accept question: the write actions (RISC-48) are untested here by design; AC1/AC2 have no red run in the pipeline, only mine against main.
