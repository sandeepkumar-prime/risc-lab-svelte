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


## Checkpoint

- Stage: Assess done, split agreed (RISC-Q84). Next: Plan for slice A.
