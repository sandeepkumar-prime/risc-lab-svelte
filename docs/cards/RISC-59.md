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

### The person's answer (RISC-Q133, rajat.manik, 2026-12-22 18:27, all defaults)

1. Criteria: AC1 to AC6 as proposed above. They are the person's criteria from here on; this file does not restate them.
2. Consequence: contained. Budget: raise to $60 (a person's act, `relay card budget RISC-59 --usd 60`; agents cannot).
3. Merge order: no `blocks` link; build goes on from RISC-58's branch; RISC-59 offered only after RISC-58 merges.

Consequence: contained (writes only to the in-browser mock back end, whose four-eyes and completeness rules stay unchanged; no auth or money logic changed)

### A clash between two agreed criteria (found in Plan, 2026-12-22)

RISC-58's own acceptance test `tests/acceptance/RISC-58-AC1-sar-register-specs.test.mjs` goes further than RISC-58's criterion ("stay deferred by title for RISC-59"): two of its checks forbid **any** list of any run from selecting the 11 editor titles and the `/sar/SAR-00501` rows (line 69), and **any** project but `sar-list-desktop` from running `e2e/sar.spec.ts` (line 74). This card's AC1 needs both. Prototype (a `sarEditorSpecs` list and `sar-editor-desktop`/`-phone` projects, then reverted): exactly those two checks fail (reproduced in seconds with `node --test tests/acceptance/RISC-58-AC1-sar-register-specs.test.mjs`). Nothing else in the 210 acceptance checks objects, besides the "no existing test changed" checks that only need main merged in (RISC-61 landed).

Why RISC-59 cannot fix it itself: SA-2 and AC6 forbid changing an existing test, and once RISC-58 is on main, every earlier card's "no existing test is changed" check (13 of them, each comparing main's tip with HEAD) would fail on RISC-59's branch if RISC-59 edited that file. The fix only stays clean if it lands inside RISC-58 before RISC-58 merges, where the file is still RISC-58's own new test.

Proposed default (the question): a person sends RISC-58 back from review to Ready to build with one instruction: narrow those two checks to RISC-58's own scope (its list selects none of the editor titles; the main run leaves `sar.spec.ts` out; only `sar-list-desktop` runs it **among RISC-58's projects and the earlier ones**), which still proves RISC-58's AC1 as agreed. RISC-59 builds meanwhile; its pipeline can be green only after that change is on RISC-58's branch (merged in here) or on main.

### Design

The shape of RISC-52's form page (pure module + service call + page) and RISC-58's tests. Everything below is a straight port of the old `sar-editor.component.ts`/`.html` (risc-lab `cba2465`); line references are to those files.

- **Service** `src/lib/core/services/sars.ts`: `save: (sar) => api.put<Sar>(\`/api/sars/${sar.id}\`, sar)` and `action: (id, action: 'submit'|'approve'|'reject'|'file', comment?) => api.post<Sar>(\`/api/sars/${id}/${action}\`, { comment })`, the old `SarService.save/action`. Nothing else changes.
- **Pure module** `src/routes/(app)/sar/[id]/sar-editor.ts`, no Svelte and no `$app`:
  - `MIN_NARRATIVE` 200, `MAX_NARRATIVE` 8000, `NARRATIVE_PROMPTS` (the six, in order), `FLOW` `['draft','in_review','approved','filed']`, `SUBJECT_ROLES` (the template's five options, in order), `JURISDICTIONS` re-used from `../sar-list.ts`, `TYPOLOGIES` from the reference data.
  - `SarForm` `{ jurisdiction, amount: number | null, activityStart, activityEnd, typologies: string[], subjects: { name, role, idNumber }[], narrative }`; `formFromSar(sar)` = the old `load` (dates `slice(0, 10)`, typologies copied, each subject `name ?? ''`, `role ?? 'Primary subject'`, `idNumber ?? ''`; zero subjects stays zero); `newSubject()` = `{ name: '', role: 'Associated party', idNumber: '' }` (old `addSubject`).
  - `errors(form)`: Angular's validators as they behave, per path: `amount` required (null) or min 0.01 (`parseFloat`, NaN passes); `activityStart`/`activityEnd` required (''); `typologies` required (empty); `subjects.<i>.name` required ('') or minlength 2 (raw length, spaces count); `narrative` required (''), minlength 200 and maxlength 8000 on the **raw** length; group `dateRange` when both dates are set and `end < start` (string compare). `invalid(form)` = any error.
  - `narrativeLength(form)` = trimmed length (counter and checklist use it; validation does not, as the old code).
  - `checklist(form, disabled)`: the four items and labels of lines 118-125. When the form is disabled (a read-only SAR) Angular reports a disabled control as not `valid`, so "Activity period and amount" and "Subject details" are false whatever the values; kept.
  - `toggleTypology(list, t)` (the old Set: remove, or add at the end), `isEditable(sar, hasRole)`, `isReviewer(hasRole)`, `isPreparer(sar, userName)`, `flowIndex(sar)` (rejected is 0), `stepClass(i, flowIndex, status)` (`is-done` when `i < flowIndex` or filed; `is-current` when `i === flowIndex` and not filed).
  - `sarFromForm(sar, form)` = the record `persist` sends: `{ ...sar, ...form, amount: Number(form.amount), activityStart: new Date(..).toISOString(), activityEnd: ... }`. An empty or bad date throws `RangeError` as the old code did.
- **Page** `src/routes/(app)/sar/[id]/+page.svelte` replaces the placeholder; title "SAR · RiskGuard" as the placeholder's `documentTitle`. State: `sar`, `error`, `busy`, `form`, `dirty`, `touched: Set<path>`, `disabled` (set at each load to `!editable`, as `form.disable`). An `$effect` on `page.params.id` sets `sar = null`, `error = ''` and loads; an answer for an id no longer current is dropped (the old `switchMap`); a failure sets `error` (`errorMessage`). The markup follows the old template element for element and class for class with PageHeader, Badge, Icon, ErrorState, Skeleton (10 rows), `formatDate` (`MMM d, y`; filed `MMM d, y, h:mm a`), `relativeTime` and the SAR status labels.
  - Dirty and touched as Angular: any input or change event in a field, a typology toggle, adding or removing a subject sets `dirty`; a load or a successful save clears it. A field is touched on blur, typologies on toggle; Submit touches all. A message shows when the field is touched and in error, `dateRange` whenever it holds; none while disabled. Amount is `type="number"` with `bind:value`, so '' is `null` as Angular's number accessor gives.
  - Save draft (disabled while `busy || !dirty`): `persist()` then toast success "Draft saved" / id. `persist()`: no SAR, nothing; not dirty, resolve with the current SAR and send nothing; else `busy = true`, build `sarFromForm` (a throw leaves `busy` set, as the old), `sars.save`; on success `sar` = the answer, `dirty = false`, the form keeps its values; on failure `busy = false`, nothing more (the request layer toasts).
  - Submit (disabled while `busy`): touch all; if `invalid`, toast error "SAR is incomplete" / "Complete every item in the filing checklist before submitting." and send nothing; else `persist()`, then `sars.action(id, 'submit')`, then load the answer and toast success "Submitted for review" / "A compliance officer must approve it before filing.".
  - Approve, Return to preparer, File: the old `confirm` options word for word (lines 160-180); only when confirmed, `sars.action(id, action, comment)`, load the answer, then the old toast. Buttons shown as lines 8-12 of the template; Approve disabled with the four-eyes title for the preparer.
  - `confirmLeave(() => editable && dirty)`.
- **Tests' place.** `e2e/sar.spec.ts` is already on the branch byte-identical (RISC-58). `playwright.pages.config.ts` gains `sarEditorSpecs` (the 11 titles and the `/sar/SAR-00501` smoke and phone rows, anchored) and projects `sar-editor-desktop` (`sar.spec.ts`, `resilience.spec.ts`) and `sar-editor-phone` (`ref-mobile.spec.ts`), as RISC-58's. `playwright.config.ts` is not touched: its `deferredSpecs` is pinned by RISC-15's test, and the main run already leaves `sar.spec.ts` out (Assess's change map said otherwise; corrected here).
- **Unit tests** `src/acceptance/risc-59/AC3-sar-editor-rules.spec.ts` (every rule above on a table of inputs, expected values read from the cited old lines; no golden file, since the old Angular form cannot run here without the reference's `node_modules`, SA-3) and `AC4-page-requests.svelte.spec.ts` (browser mode, `sars` stubbed: one load per id and a stale answer dropped; Save only when dirty; Submit with errors sends nothing and toasts; Submit saves then submits, and a clean form submits without a save; each confirm cancelled sends nothing, confirmed sends the action with the comment; read-only SAR has every field disabled; leaving dirty asks).
- **Acceptance tests** `tests/acceptance/RISC-59-AC<n>-*.test.mjs`, as RISC-58's: AC1 the spec is byte-identical, `sarEditorSpecs` selects exactly the 13 titles and none of the four register titles, `sar.spec.ts` runs in the two SAR desktop projects only; AC2 the smoke and phone rows selected, the `/sar` role guard file unchanged; AC3 and AC4 the unit spec files exist and name their rules; AC5 `npm run check` and the style budget in the pipeline; AC6 no existing test changed against main.

Decisions I took (SA-3): a plain object form and a touched set rather than a form library (as RISC-52); a stale-answer guard by id rather than `AbortController`, as `sars.get` takes no signal and the old code only dropped the answer; no new shared component.

### Roadmap (also the card's tasks)

1. Test design: `sarEditorSpecs` and the two projects; acceptance tests AC1 to AC6; the AC3 and AC4 unit specs from the old code. Committed before any build and failing.
2. `sars.save`, `sars.action` and `sar-editor.ts`: AC3 green.
3. The page: AC4 green; AC1 and AC2 green locally.
4. Main and RISC-58's fixed head merged in; sensitivity check (`prime-sensitivity`) on the module and the page, any surviving mutant closed by a test.
5. Pipeline green on the final commit; pull request ready for review.

### Checkpoint

- Learned: the criteria are agreed (RISC-Q133); RISC-58's AC1 test forbids what AC1 here needs (above).
- Decided: design and roadmap above; tasks on the card.
- Open: the question on the clash. The design has had no fresh reader (no specialist in this run's brief): the next lead reads it again against AC1 to AC6 before Test design and writes what it finds here.
- Next step: on the answer, that read, then move to Ready for test design and do task 1.
- Waits on: no card by link; RISC-58 (merge order, and the clash's fix).

### Fresh read of the design (the card lead of the next run, ripley, 2026-12-22)

Read with fresh context against AC1 to AC6 and the old `sar-editor.component.ts`/`.html` (risc-lab `cba2465`); the paths the design names were checked on the branch (`sar-list.ts` `JURISDICTIONS`, `sars.ts`, `confirm` with `commentLabel`/`commentRequired`, `confirmLeave`). The brief of this run names no specialists, so the fresh reader is this lead, who did not write the design. Findings, each resolved in the design as amended here:

1. A load clears **touched** as well as dirty (`form.reset` marks every control untouched); a successful save clears only dirty (`markAsPristine`), touched stays. Resolved: `load` resets `touched` to empty; `persist` leaves it.
2. `dateRange` is shown only while the form is enabled: `disable()` sets the group's errors to null, so a read-only SAR with end before start shows no message. Resolved: "`dateRange` whenever it holds **and the form is enabled**"; the checklist's `!hasError('dateRange')` is likewise true while disabled (amount is not `valid` then anyway, so the item stays false).
3. `toggleTypology` goes through a `Set`, so toggling any typology also drops duplicates already in the list. Resolved: `toggleTypology(list, t)` = `[...new Set(list)]` with `t` removed or added at the end; AC3 tests a list with a duplicate.
4. `jurisdiction` and each subject's `role` are `required` in the old form, but both are selects with a value always set, so no input reaches the error. Resolved: not ported as rules; AC3 notes it.
5. A disabled form is neither `valid` nor `invalid` in Angular; `submit` cannot run on it (its button shows only when editable). No change; noted so AC4 does not test it.

Nothing else found: the requests, confirm wording, toasts, button visibility, stepper classes, banners and the stale-answer guard match the old code. Plan's exit criteria hold: criteria agreed (RISC-Q133), design and roadmap committed, the fresh read's findings resolved here. The clash (RISC-Q135) is with a person: RISC-58's lead narrows its check; RISC-59 goes on meanwhile and checkpoints at the end of Build if the fix is not in.

## Test design, the card lead (ripley, lead-rajat.manik), 2026-12-22

Tests committed at `e73175d`, before any build; main merged in at `a8b5e56` (RISC-61 landed; the two config conflicts kept both sides: `userManagementSpecs` beside `sarEditorSpecs`, and the main run's `testIgnore` leaves out both `sar.spec.ts` and `admin.spec.ts`). Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/30.

| Criterion | Test | Red before the build |
|---|---|---|
| AC1 | `tests/acceptance/RISC-59-AC1-sar-editor-specs.test.mjs` (6): spec byte for byte, `sarEditorSpecs` selects the 11 and none of the register's 4, only the two SAR desktop projects run `sar.spec.ts`, none of the 15 deferred; the 11 e2e specs in `sar-editor-desktop` | File checks pass (wiring); the 11 e2e specs fail locally (below) |
| AC2 | `tests/acceptance/RISC-59-AC2-smoke-phone-role-specs.test.mjs` (6): the two rows selected once, on the reference devices; `/sar` role guard and no loosening layout under `[id]`; the two rows in `sar-editor-desktop`/`-phone` | Both rows fail locally |
| AC3 | `src/acceptance/risc-59/AC3-sar-editor-rules.spec.ts` (22) | 22 fail: `sar-editor.ts` is missing |
| AC4 | `src/acceptance/risc-59/AC4-page-requests.svelte.spec.ts` (16, Chromium; stubs in `harness.svelte.ts`) | 16 fail: the placeholder sends no load |
| AC5 | `tests/acceptance/RISC-59-AC5-reference-gates.test.mjs` (3) and the pipeline's Check and Build output steps | Pass (gates in place; as RISC-58's AC5) |
| AC6 | `tests/acceptance/RISC-59-AC6-tests-unchanged.test.mjs` (2) and the whole pipeline | Pass |

- Local red: unit 38 of 38 of this card's fail (log `.prime/tmp/RISC-59/logs/red.log`); e2e `sar-editor-desktop` and `-phone` 13 of 13 fail, retries 0 (`.prime/tmp/RISC-59/logs/e2e-red.log`). `npm run check` passes; acceptance checks 239 of 241.
- Pipeline on `a8b5e56`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51141885273, failure at its first step, "Acceptance checks", on exactly the two RISC-58 AC1 checks of the clash (RISC-Q135). The pipeline stops there, so it cannot show the unit and e2e red: **exempt for that reason**, shown locally instead. It turns green only once RISC-58's narrowed test is merged in here.
- AC3's expected values are read from the old code; every validation and checklist value was cross-checked against the real `@angular/forms` 15.2.10 building the old form (`docs/cards/RISC-59-sbs/angular-forms-check.mjs`, output `angular-forms-check.json`, installed in the scratch folder only): all agree, including load clearing touched (fresh read 1).
- Contract for the build: `src/acceptance/risc-59/modules.ts` (the module's exports) and `harness.svelte.ts` (what the page calls).

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

Earlier runs (lead-rajat.manik) built tasks 2 and 3 (`aebbec5` service and module, `f7b8e0a` page) and the sensitivity check (`0527f32`, `fe834ec`) and wrote no Build section; this run reads them, records them here and checks the final commit.

### Sensitivity check (task 4, second half)

`docs/cards/RISC-59-mutants/run.py`, 66 hand-picked mutants of `sar-editor.ts` and `+page.svelte` against the AC3 and AC4 unit specs. Round 1 (`results-round1.txt`): 56 killed, 10 survived. Six closed by new AC4 tests (`0527f32`; `results-rerun.txt`: 34, 35, 37, 38, 56, 66 all killed). Four equivalent:
- 12 (amount's NaN guard) and 64 (`!disabled` on a touched message): conditions no input reaches; removed from the code in `0527f32`.
- 30 (`i === index` to `i <= index` in `stepClass`): the line before already returns for `i < index`, so both read the same.
- 47 (`if (!saved) return;` in Submit): without it `saved.id` throws inside the `try`, which returns, so still no submit request is sent. Kept for clarity.
Score: 62 of 62 non-equivalent mutants killed.

### Changes to the acceptance tests after Test design

- AC3 spec: one `beforeAll` that warms the module's first import with a 60 s timeout (a slow first transform timed out at 5 s); no assertion changed.
- AC4 spec: four tests added for the sensitivity gaps (a stale failed load, a fresh form on a new id, the approved SAR's reviewer buttons, the error state's title); none of the earlier tests changed.

### The final commit `fe834ec`

- Pipeline: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51169507935, **failure** at its first step, "Acceptance checks", on exactly the two RISC-58 AC1 checks of the clash (RISC-Q135); 239 of 241 otherwise pass. The steps after it did not run. Log: `.prime/tmp/RISC-59/logs/ci-fe834ec.log` in the programme folder.
- Local stand-in for the rest (macOS, Node in `npm ci`'d worktree, the pipeline's own commands, not a clean container): acceptance 239 of 241 (the same two); `npm run check`, `typecheck:e2e`, build pass; build output 2 of 2; unit 2,837 of 2,837 in 147 files (this card's AC3 and AC4 among them); e2e main 138, pages 121 (this card's 13 editor, smoke and phone specs among them), onboarding 16, alert detail 19, profile 15, none failed. Logs: `.prime/tmp/RISC-59/logs/` (`standin-summary.txt`, one log per step).
- So every one of this card's tests passes on `fe834ec`; what fails is RISC-58's own test, which this card may not change (SA-2, AC6).

### Exit criteria

- Pipeline passes on the latest commit, acceptance tests unchanged: **not met**, for a reason outside this card: RISC-58's AC1 test (above). RISC-58 is in Ready to build with the person's instruction to narrow lines 69 and 74 (rajat.manik, 2026-12-22 18:38); its branch head is still `3bb063c`, without the fix.
- Pull request ready for review: not done, on purpose. AC6 needs the pipeline green on the final commit, and the merge order (RISC-Q133 item 3) offers this card only after RISC-58 merges, so PR #30 stays a draft.

### Checkpoint

- Learned: build and sensitivity are complete; all of this card's tests pass on `fe834ec`; the only red is RISC-58's two AC1 checks.
- Decided: stop in Build rather than move to Ready for review with a red pipeline that a reviewer would send back.
- Open: task 4's first half (merge in RISC-58's fixed head, or main once RISC-58 lands); task 5.
- Next step: when RISC-58's narrowed test is on its branch or on main, merge it into `card/RISC-59` (a config conflict in `playwright.pages.config.ts` is likely: keep both lists and project sets), run `node --test tests/acceptance/*.test.mjs`, push, read the pipeline, then mark PR #30 ready and move to Ready for review with `--release`.
- Waits on: RISC-58 (no `blocks` link, by the person's choice): its narrowed AC1 test.

## Build resumed, the card lead (ripley, lead-rajat.manik), 2026-12-23

From the checkpoint at `edd0b90`, on the operator's note (RISC-58's fix is on `card/RISC-58` at `e9dd2f1`).

- `febcb33` merges `card/RISC-58` (`e9dd2f1`), RISC-58's narrowed AC1 test (RISC-Q135). The expected conflict in `playwright.pages.config.ts` held only this card's `sarEditorSpecs` and its two projects, with nothing on RISC-58's side: kept as they were.
- `bca3e8c` merges main (RISC-62 landed, `75c35fe`): the "no existing test is changed or removed" checks of earlier cards compare against main as it is now, so they failed (18) until main came in.
- `ef7a67e` changes this card's AC1 and AC2 helper `tests/acceptance/risc59-sar-editor.mjs` only: RISC-58's narrowing removed `CONFIGS` and `projectNames` from `risc58-sar-list.mjs`, which this helper imported. The same code now lives in this card's helper; `PAGES_CONFIG`, `patterns`, `pick` and `runsIn` come from `risc47-case-detail.mjs`, as RISC-58's helper takes them. No check changed, none weakened.
- Acceptance checks locally on `ef7a67e`: 256 of 256 (`.prime/tmp/RISC-59/logs/acc-final.log`).
- Note for the next run: the "tests unchanged" checks run `git fetch --depth=1 origin main`, which makes a full clone shallow; `git fetch --unshallow origin` before merging.

### Merge order (RISC-Q133 item 3)

This branch now carries RISC-58's commits up to `e9dd2f1`. RISC-58 should merge first; once it lands, main is merged in here again before acceptance, as agreed in RISC-Q133.

## Build after the blind review, the card lead (ripley, lead-rajat.manik), 2026-12-23

Sent back from Review on `fec4c6f` with two findings; the operator's note: merge main, keep both sides' lists and projects, add a failing test first for the Name blur, fix nothing else.

1. Behind main (RISC-58 #26 and RISC-60 #28 landed), conflicts in the Playwright configs. `0a14ab8` merges main `5822543`. `playwright.pages.config.ts` keeps `sarEditorSpecs` and the `sar-editor-*` projects beside RISC-60's `ruleSpecs` and `rules-*` projects; `playwright.config.ts` merged on its own and ignores both `sar.spec.ts` and `rules.spec.ts`. RISC-58 is now on main, so the merge order (RISC-Q133 item 3) holds.
2. Removing the subject Name's `onblur` (page line 324) went unnoticed. `274bfe3` adds one AC4 test: an empty subject Name shows no message, still none on focus, then "Name is required." after blur, and no request sent (old template `sar-editor.component.html` line 78). Red with the `onblur` removed (`expected [] to deeply equal [ 'Name is required.' ]`), green on the page as built. No source changed.

Proof on `274bfe3`: acceptance 270 of 270 (`node --test tests/acceptance/*.test.mjs`, AC6 against main's tip included); unit `src/acceptance/risc-59` 43 of 43; `npm run check` 0 errors; e2e pages config, SAR list, SAR editor and rules projects 34 of 34; PR #30 mergeable.

## Verify, Verify (Tess), 2026-12-23

Checked source-blind: head `60d3886`, main `aab0b83` (RISC-58 merged in main, and main is in the head). I read the card's description and the person's answers (RISC-Q133, RISC-Q135), not this file's other sections or the builder's comments. The answer to RISC-Q133 accepts the criteria "as proposed in the card file". I did not read that section, so I checked each criterion from the answer's one-line summary and the tests named after it. My brief had no `Note:` line. Scripts and results: `docs/cards/RISC-59-verify/`.

### Criteria

| Criterion (from RISC-Q133's summary) | Test | Pipeline run on 60d3886 | Result |
|---|---|---|---|
| AC1: the 11 old editor e2e tests pass unchanged | `e2e/sar.spec.ts` "SAR drafting" (6) and "SAR four-eyes review and filing" (5), project sar-editor-desktop; `tests/acceptance/RISC-59-AC1-*.test.mjs` (6) | [51361361147](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51361361147) | pass, 11 of 11 |
| AC2: the /sar/SAR-00501 smoke and phone rows pass unchanged; SAR roles kept | resilience row (sar-editor-desktop), mobile row (sar-editor-phone), risc-15 role rows; `RISC-59-AC2-*.test.mjs` (6) | same run | pass |
| AC3: the editor rules match the old code | `src/acceptance/risc-59/AC3-sar-editor-rules.spec.ts` (22) | same run, Unit tests step | pass |
| AC4: the page's requests match the old code | `src/acceptance/risc-59/AC4-page-requests.svelte.spec.ts` (21) | same run, Unit tests step | pass |
| AC5: strict check and style budget | `RISC-59-AC5-*.test.mjs` (3); pipeline steps Check and Build output | same run | pass |
| AC6: existing tests unchanged | `RISC-59-AC6-*.test.mjs` (2) | same run | pass |

All steps passed: acceptance checks 279 of 279, unit 3,033 of 3,033, e2e 140 + 167 + 16 + 19 + 15, all passed, none flaky.
Red run: the runs on the test-design commits ([51141885273](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51141885273) and the four after it) are red, but only because of RISC-58's two checks (the RISC-Q135 clash). The job stopped at the acceptance step, so no pipeline run shows this card's unit and e2e tests failing. My mutants below are the proof that they can fail.

### Side by side

Old: the reference (risc-lab `cba2465`, Angular development build, Node 18 in a container). Main: `aab0b83`. New: the head. Each was built in a fresh clone and served the same way.
- The reference's own e2e specs, byte-identical to the copies in `e2e/`: sar, resilience, mobile, cases, shell-navigation and auth, 123 tests, with zero retries. Reference 123 passed and head 123 passed, the same tests. Main passed 110 and failed or timed out the 13 tests this card ports (11 editor tests, the smoke row and the phone row). No other test changed between main and head (`e2e-ref-main-head.txt`).
- My sweep through the real app, comparing the reference with the head (`sweep.mjs`). 155 page views: the 29 SARs plus an unknown id and a lower-case id, each as investigator, second investigator, officer, admin and analyst. 92 form scenarios: narrative at 0, 1, 199, 200, 201, 7999, 8000 and 8001 characters, padded and all-space; 10 amounts; 7 date pairs; subject names; typology order; the full submit, approve, return and file flow with the saved records; leaving with unsaved edits. Each was run in three environments: UTC/en-US, Pacific/Kiritimati/ar-EG and America/Los_Angeles/de-DE.
- What I compared: the visible text, the buttons with their disabled state and title, the stepper, the banners, the controls with their values and disabled state, the chips, the counter, the errors, the checklist, the toasts, the dialogs, the stored SAR records and the page errors.
- Masks: ISO timestamps; whitespace between elements; Angular's `ng-star-inserted` class; the filing time of seeded SARs, which the mock seeds relative to page-load time (a probe gave the same offset in both, 1887829.4 to 1887829.7 s); and the regulator reference number, which the mock draws with Math.random.
- Result: no difference in anything a user sees, in any environment. One difference remains, below.

**Difference needing a category.** When someone clicks Save draft with an activity date empty, both versions throw RangeError "Invalid time value", and the page looks the same afterwards. The old version reports the error through Angular's error handler as a console error ("ERROR RangeError…"). The new one leaves it uncaught in the browser (a page error that window.onerror sees). Direction: different. Source: the platform. Reach: the developer console and any error monitoring, not the screen. No answer on the card accepts it, so I ask the person for its category.

### Sensitivity (my own mutants, `mutants.json`)

All 24 were killed:
- **Undo** (the page set back to main's): all 13 ported e2e tests fail (`e2e-mutant-E1-undo.txt`).
- **AC3** (`sar-editor.ts`): narrative minimum 200 to 199; maximum 8000 to 8001; amount minimum 0.01 to 0; counter not trimmed; investigator cannot edit; investigator counted as reviewer; preparer never matches; a returned SAR not editable; minimum length checked on the trimmed value.
- **AC4** (page): saves when nothing changed; Save enabled on a clean form; four-eyes check off (also fails e2e "an officer cannot approve a SAR they prepared"); no leave guard; an incomplete Submit not refused; an older id's late answer not ignored; an older id's late failure not ignored.
- **AC1, AC2, AC5 and AC6**: a blank line added to `e2e/sar.spec.ts` (AC1; and AC6 once committed); investigator dropped from the SAR area roles; the smoke row taken out of the list; the check step dropped from the pipeline; a type error (`npm run check` fails); 5 kB of component styles (the style budget test fails).

Instrument: every reference e2e spec, helper and fixture is byte-identical to its copy in `e2e/`, checked with `cmp`.

## Verify after the person's answer, Verify (Tess), 2026-12-23

- The earlier verdict stands: main is still aab0b83 and the head moved only by the verifier's own evidence commit 82b4d8b (docs/cards only), so steps 2 and 3 were not repeated on the same code.
- The person answered RISC-Q148 (rajat.manik, 2026-12-23): the one open difference (Save draft with an empty activity date: the old version logs the RangeError as a console error through Angular, the new one leaves it as an uncaught page error; the screen is the same) is **intended, a platform difference**. With that, nothing is left unaccepted.
- Pipeline on 82b4d8b: ci SUCCESS, run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51407520786. AC1 to AC6 hold as in the Verify section above.
- Merge order (RISC-Q133 item 3): RISC-58 is merged (PR 26) and Done, and main is contained in the head.
- Card moved to Offered with the accept question.
