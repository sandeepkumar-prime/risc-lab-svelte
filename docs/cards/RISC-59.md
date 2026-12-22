# RISC-59 SAR: filing editor

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-22

### In one paragraph

Everything the old SAR editor stands on is already on main or on RISC-58's branch: the mock back end's `GET /api/sars/:id`, `PUT /api/sars/:id` and `POST /api/sars/:id/{submit,approve,reject,file}` (with the four-eyes and completeness rules enforced server side), `sars.get` (RISC-47), `JURISDICTIONS` (RISC-58, `sar/sar-list.ts`), `TYPOLOGIES` (reference data), the pending-changes guard `confirmLeave` (RISC-11), the confirm dialog with a comment field (RISC-12), toasts, `hasRole`, the `/sar` role guard (RISC-15), and every style the old template uses (`.stepper`, `.card--stepper`, `.banner--*`, `.chip-toggle`, `.subject-row`, `.checklist`, `.guide-list`, `.narrative`, `.counter`, `.detail-grid` in `app.css`). Missing: `save` and `action` on the client SAR service, a pure module with the editor's rules, and the page itself, which is still RISC-15's placeholder at `src/routes/(app)/sar/[id]/+page.svelte`. The side-by-side finds all 13 of this card's reference tests fail on the base for one reason (the placeholder).

### Where the application sits

- New app: `risc-lab-svelte`, repository root; worktree `.prime/tmp/RISC-59/work` in the programme folder; branch `card/RISC-59` from `origin/card/RISC-58` `3bb063c` (pushed, linked from the card). Based on RISC-58's branch, not main, because the editor uses RISC-58's `JURISDICTIONS` and its list route (the card's own description: "Waits on it for its list route"); RISC-58 is in Ready for review. See Plan's question, item 3.
- Reference (read only): `risc-lab` at `cba2465`: `src/app/features/sar/sar-editor.component.ts` (259 lines) and `.html` (128 lines); `SarService.get/save/action` in `core/services/compliance.service.ts`; route `':id'` with `canDeactivate: [PendingChangesGuard]` in `sar.module.ts`. No unit spec for the editor in the old app; its proof is `e2e/sar.spec.ts` "SAR drafting" (6) and "SAR four-eyes review and filing" (5), the `/sar/SAR-00501` smoke row (`resilience.spec.ts`) and phone row (`mobile.spec.ts`).

### Baseline (before the change)

Base `3bb063c` (RISC-58's head), pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51076710243 (success): acceptance checks 210 of 210, build output 2 of 2, unit 2,766 of 2,766 in 142 files, e2e 138 (main config) + 101 (page specs) + 16 (onboarding) + 19 (alert detail) + 15 (profile), none failed. **3,267 of 3,267 pass.** Log: `.prime/tmp/RISC-59/logs/base-ci.log` in the programme folder. Local `npm ci` and `npm run build` on this machine (Linux, Node 24.22.1) also pass.

### Commands (the new app's own)

`npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (five Playwright configs; builds and previews on 4317 itself, or `BASE_URL`). Pipeline: `.github/workflows/ci.yml`. Already in `.prime/facts.md`.

### Change map

- Lands in:
  - `src/lib/core/services/sars.ts`: add `save(sar)` (`PUT /api/sars/:id`) and `action(id, action, comment?)` (`POST /api/sars/:id/:action` with `{ comment }`), the old `SarService`.
  - `src/routes/(app)/sar/[id]/sar-editor.ts` (new, pure): `MIN_NARRATIVE` (200), `NARRATIVE_PROMPTS`, `FLOW`, `SUBJECT_ROLES`, the form model and its validation (amount > 0, both dates required and end not before start, at least one typology, each subject's name at least 2 characters, narrative required, 200 to 8000 characters), `isEditable`, `isReviewer`, `isPreparer`, `flowIndex`, `checklist`, `toggleTypology`, `formFromSar` (the old `load`), `sarFromForm` (the old `persist`'s record: amount as a number, dates as ISO).
  - `src/routes/(app)/sar/[id]/+page.svelte` (placeholder now): the old template element for element: error state "Could not load SAR", skeleton (10 rows), PageHeader with crumbs, badge, case link and the role's buttons (Save draft, Submit for review, Return to preparer, Approve with the four-eyes title, File with regulator), the stepper, the four banners, Filing details, Subjects, Narrative with counter, Filing checklist, Narrative guide, Record. Wires `confirmLeave(() => editable && dirty)`, the confirm dialogs and toasts of the old component.
  - `playwright.config.ts`: the `/sar/SAR-00501` phone row leaves `deferredSpecs`; `playwright.pages.config.ts`: this card's titles in a list and projects of their own (as RISC-58 did).
- Uses: `api`, `errorMessage` (RISC-11), `confirmLeave`, `confirm`, `toast`, `auth.hasRole`, PageHeader, Badge, Icon, ErrorState, Skeleton, WorkflowStepper or the old stepper markup, `relativeTime`, the SAR status labels.
- Entry points: a row or SAR link of the SAR list (RISC-58); "Draft SAR" and the SAR link on a case (RISC-48); a deep link `/sar/<id>`. The `/sar` role guard (RISC-15) already lets in only investigator, compliance officer and admin.
- What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. On success: one `GET /api/sars/:id` per id; Save draft sends one `PUT` only when the form changed; Submit saves (if changed) then `POST .../submit`; Approve, Return and File each `POST` only after the confirm dialog (Return needs a comment); the record reloads from the answer and the form is reset to it. On failure: a failed load shows "Could not load SAR"; a failed save re-enables the buttons and keeps the edits (the request layer's toast says why); a refused action (409, 422) shows the error toast and leaves the SAR as it was. Writes go only to the in-browser mock back end (localStorage), and its audit log records each one.

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The reference's `e2e/sar.spec.ts` editor specs, the `/sar/SAR-00501` smoke and phone rows, and one RISC-58 list spec as a control, run against the base build (`3bb063c`, local Node 24, `vite preview` on 4391, retries 0, scratch config deleted). The reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all pass.

| Spec | Reference `cba2465` | New app `3bb063c` | Whose |
|---|---|---|---|
| "SAR drafting" (6) | 6 pass | 6 fail | this card |
| "SAR four-eyes review and filing" (5) | 5 pass | 5 fail | this card |
| Smoke `/sar/SAR-00501` | pass | fail | this card |
| Phone `/sar/SAR-00501` | pass | fail | this card |
| Control: "SAR register status strip counts…" | pass | pass | RISC-58 |

Input count 14 run, differences 13, one group: the page is RISC-15's placeholder, so each spec stops at its first look for the editor (the `SAR-00501 · …` heading, "Total suspicious amount (USD) *", "Could not load SAR"). Log: `.prime/tmp/RISC-59/logs/sbs-base.log` in the programme folder. A first run on port 4359 hit another process's server and is discarded.

### Other repositories

`risc-lab` is the reference (read only), read above. The shared contract is the in-browser mock API already on main, which this card only calls.

### INVEST and slice (`prime:slicing`)

- Independent: needs RISC-58 merged first (its branch is this card's base); no `blocks` link yet, Plan's question item 3.
- Negotiable: the shape follows the earlier ports; the design is open.
- Valuable: "open a SAR, draft it, submit it, and have a second officer approve, return or file it" is one thing a person can try.
- Estimable: 13 reference tests and the old component's rules say what done is.
- Small enough: about 387 reference lines; at the 1.6x earlier ports grew, about 600 lines of source, over the 400-line guide in `facts.md`. Drafting and the four-eyes review do not pass the separate-card test: review has nothing to review without drafting, and the person already split this area once (list and editor). One card; the roadmap keeps the review readable task by task.
- Testable: the 13 reference tests plus unit tests from the old code.

### Decisions I took (SA-3)

- Local runs with this machine's Node 24, no container; side-by-side on port 4391.
- Branch from RISC-58's head, not main (above).
- A pure module beside the page and `save`/`action` on the existing service, as RISC-51, RISC-52 and RISC-58 did.

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-22

Standing answers read (`.prime/answers.yaml` SA-1 to SA-4; Relay: none). SA-2 covers the existing tests. No standing answer covers the criteria, the consequence, the budget or the merge order, so they are one question with three items.

### Proposed criteria (the default of the question)

- AC1 The old app's 11 SAR editor end-to-end tests ("SAR drafting" 6, "SAR four-eyes review and filing" 5, `e2e/sar.spec.ts` unchanged) pass on the new app, and no test of `sar.spec.ts` stays deferred.
- AC2 The old app's `/sar/SAR-00501` smoke row (`resilience.spec.ts`) and phone-layout row (`mobile.spec.ts`) pass unchanged, and the `/sar` role guard still lets in only investigator, compliance officer and admin.
- AC3 The editor's rules (who may edit, who reviews, who prepared it, the workflow step, the filing checklist, each field's validation, the record built from the form) give the same results as the old code for the same inputs, shown by unit tests written from the old code.
- AC4 The page sends the old component's requests: one load per SAR id; Save only when the form changed; Submit saves then submits, and an incomplete form is refused before any request; Approve, Return and File only after the confirm dialog, Return only with a reason; a read-only SAR has its form disabled; leaving with unsaved edits asks first.
- AC5 Reference gates: `npm run check` (strict TypeScript) and the component style budget pass. Lint and coverage threshold: not carried over, the old app has none.
- AC6 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Consequence (proposed): contained. The page writes, but only to the in-browser mock back end, and the four-eyes and completeness rules stay enforced there unchanged; no auth or money logic changes.

Budget (proposed): raise to $60. RISC-52, a 312-line form page, cost $28.48; this editor is about twice the old code.

Merge order (proposed): no `blocks` link; the build goes on from RISC-58's branch; the pull request targets main, main is merged in once RISC-58 lands, and RISC-59 is offered for acceptance only after that.

### Checkpoint

- Learned: Assess holds (baseline 3,267 of 3,267 on `3bb063c`, change map, side-by-side 13 of 14 differ, all this card's); one card.
- Decided: base on RISC-58's branch; the shape of RISC-52's form page and RISC-58's tests.
- Open: the Plan question (criteria, consequence and budget, merge order). Design and roadmap follow the answer.
- Next step: on the answer, write the `Consequence:` line, a short design and a roadmap of about five tasks (Test design: deferred lines removed, config list and projects, acceptance tests AC1 to AC6, unit tests from the old code; service and pure module; page; sensitivity check; pipeline green), add the tasks to the card, have the design read fresh, then Test design.
- Waits on: no card by link; RISC-58 by merge order (item 3).
