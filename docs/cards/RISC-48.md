# RISC-48: Cases, case detail actions (slice B of 2)

Card: slice 2 of RISC-47. Wire the case detail page's write actions, as the reference's `case-detail.component` does them; the 10 reference specs RISC-47's Assess assigned here. Split agreed by a person on RISC-47 (RISC-Q84).

## Assess, the card lead (ripley, lead-hardayal), 2026-12-18

### In one paragraph

RISC-47 (merged, PR 18, main `f8d8224`) put the read-only case detail page on main with every write control drawn and disabled or left out (its Known difference 1, agreed "intended, until RISC-48"). This card turns those controls on: the transitions through the confirm dialog, summary edit, add note, evidence upload with the 10 MB limit and removal, Investigator and Priority, and Draft SAR. The mock back end already answers every write; what is missing is five calls in `cases.ts`, one in `sars.ts`, and the page's handlers and forms. The 10 reference specs fail on main today, every one for a control that is disabled or absent. About 250 lines: one slice.

Change readiness (`prime:change-readiness`, `--intent` with the four files): **proceed with review**. Not "proceed" only because no codebase assessment, CI gate or canary exists for a planned change; nothing points at a risk. Card: `~/.readiness/work/changes/Wire-case-detail-write-actions-on-th-2026-12-18.md` on the runner's machine; log `.prime/tmp/RISC-48/logs/change-readiness.log` in the programme folder.

### Where the application sits

- New app: `risc-lab-svelte`, worktree `.prime/tmp/RISC-48/work` in the programme folder, branch `card/RISC-48` from main `f8d8224` (pushed; linked from the card).
- Reference (read only): `risc-lab` at `cba2465`: `src/app/features/cases/case-detail.component.{ts,html}`, `core/services/case.service.ts` (update, transition, addNote, uploadDocument, deleteDocument), `core/services/compliance.service.ts` (`SarService.createFromCase`: `POST /api/sars` with `{ caseId }`).

### Baseline (before the change)

Main `f8d8224`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50238095108 (success): acceptance checks 91 of 91, build output 2 of 2, unit 1668 of 1668 in 92 files, e2e 96 (main config) + 31 (page specs) + 16 (onboarding), none failed. Log: `.prime/tmp/RISC-48/logs/main-ci.log` in the programme folder.

### Commands (the new app's own)

`npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/acceptance/*.test.mjs`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (main config, `playwright.pages.config.ts`, `playwright.onboarding.config.ts`; builds and previews on 4317 itself, or `BASE_URL`). Pipeline: `.github/workflows/ci.yml`, job `ci`.

This machine (WSL) has no Linux npm (the Windows `npm` on PATH cannot read a WSL path), so local runs go in Playwright's image, as RISC-14 did: `docker run --rm --ipc=host -e CI=1 -v <worktree>:/w -w /w mcr.microsoft.com/playwright:v1.65.2-noble sh -c "npm ci --no-audit --no-fund; <command>"`.

### Change map

- Lands in:
  - `src/lib/core/services/cases.ts` (8 lines now, `get`): add `update(id, patch)` (`PATCH /api/cases/:id`), `transition(id, to, comment)` (`POST /api/cases/:id/transition`, `{ to, comment }`), `addNote(id, text)` (`POST /api/cases/:id/notes`, `{ text }`), `uploadDocument(id, { name, size })` (`POST /api/cases/:id/documents`), `deleteDocument(id, docId)` (`DELETE /api/cases/:id/documents/:docId`): same URLs, methods and bodies as `case.service.ts`. RISC-36 (Ready for review) adds `list` to the same object: whichever merges second keeps both.
  - `src/lib/core/services/sars.ts` (8 lines, `get`): add `createFromCase(caseId)` (`POST /api/sars`, `{ caseId }`).
  - `src/routes/(app)/cases/[id]/case-detail.ts` (77 lines; has `transitionsFor`, `lockTitle`, `MAX_UPLOAD`): add the confirm options per transition (title and confirm label = the transition's label, message `Move <id> to “<to with first _ as space>”. This is recorded in the case timeline and audit trail.`, comment label "Comment" or "Comment (optional)", required, danger for `closed`) and the upload check (over `MAX_UPLOAD`: "File too large", "<name> exceeds the 10 MB limit.").
  - `src/routes/(app)/cases/[id]/+page.svelte` (304 lines): enable the transition buttons (allowed ones), Investigator and Priority selects (on change: update, toast "Investigator updated" for assign, then reload), summary Edit / Save (toast "Summary saved"), the note form (RISC-28's `Notes` without `readonly`; `noteBusy`), the evidence drop zone and file input and the Remove buttons (confirm "Remove evidence?"), Draft SAR (`busy`; toast "SAR draft created", go to `/sar/<id>`). Transition: toast "Case updated", "<id> is now <status>." then reload; cancelled or failed: nothing changes.
  - `playwright.pages.config.ts`: the 10 titles join the case-detail projects (a list of this card's own, as RISC-47 did, since RISC-16's and RISC-47's acceptance tests read their own lists).
- Uses, on main: `confirm` (title, message, confirmLabel, commentLabel, commentRequired, danger), `toast`, `auth`, `api` and `errorMessage`, `referenceData.users()`, `Notes`, `goto`.
- Mock back end (on main, `src/lib/core/mock/mock-api.ts`): `PATCH /api/cases/:id`, `POST /api/cases/:id/transition` (refuses `sar_filed` until the SAR is filed), `POST /api/cases/:id/notes`, `POST /api/cases/:id/documents`, `DELETE /api/cases/:id/documents/:docId`, `POST /api/sars` (refuses a case that already has a SAR). Nothing to add.
- Entry points: a person on `/cases/:id` (reached from the case list, global search, an alert, the customer 360, a SAR, a notification or a bookmark). What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. On success each write changes the mock database in `localStorage`, toasts where the reference does, and reloads the case or updates it in place (notes, documents, summary), Draft SAR navigates to `/sar/<id>`. On failure: the write toasts "Action failed" (RISC-12's api), busy is cleared and the page stays as it was; a rejected token sends the person to `/login?expired=1` (RISC-11).

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The 10 reference specs of this slice, run unchanged against the new app's main build (`f8d8224`, Playwright image, desktop project, retries 0) with a scratch config (`.prime/tmp/RISC-48/logs/sbs-risc48.config.ts`, not committed); the reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all pass.

| Spec | Reference `cba2465` | New app `f8d8224` |
|---|---|---|
| `cases.spec.ts` "Case investigation workflow": investigator submits…; closing requires a comment; cancelling a transition…; officer returns…; notes are added…; evidence can be uploaded and removed; rejects evidence over 10 MB; reassigns the investigator…; drafting a SAR… (9) | 9 pass | 9 fail |
| `resilience.spec.ts` "Keyboard and accessibility basics › confirmation dialogs focus their comment box" | pass | fail |

Input count 10, differences 10, one group: the write controls are disabled or absent (RISC-47's Known difference 1), so each spec times out waiting for its control, for example "investigator submits…": `getByRole('button', { name: 'Submit for QA review' })` never enabled; "notes are added…": no textbox; the two evidence specs: no `input[type=file]`. Log: `.prime/tmp/RISC-48/logs/sbs-new.log` in the programme folder.

Not this card: the case list (5) and "Opening a case" (3) need `/cases` and `/cases/new`, still placeholders (risk noted on RISC-47). Alerts "escalating to a new case creates it and navigates there" is RISC-36's to turn on (it merges after RISC-47).

### INVEST and slice (`prime:slicing`)

One slice. Size: the reference's write half is about 110 lines of component and 60 of template; at RISC-29's 1.6x that is about 270 lines here with the services, under the 400 limit; roadmap of four steps (services, rules, page, pipeline). Independent: needs only what is on main. Valuable and testable: each action is a flow a person can try, with its reference spec. The person agreed the slices on RISC-47 (RISC-Q84), this being slice B.

### Decisions for Plan (each with my proposed default)

1. Criteria: the 10 specs pass unchanged in the page-spec run; the six new calls send the old requests (unit); the confirm options per transition and the upload check equal the old component's (golden from the old code, as RISC-47's AC4); existing tests unchanged, check, build and pipeline green. Default: as listed.
2. Known differences: none expected; RISC-47's Known difference 1 ends with this card. Default: none.
3. Consequence: contained (client-side page over the in-browser mock back end). Default: contained.

### Decisions I took (SA-3)

- Local runs in Playwright's image (no Linux npm on this machine).
- Card branch pushed over HTTPS: this machine's SSH to GitHub fails host-key verification.

## Plan, the card lead (ripley, lead-hardayal), 2026-12-18

### In one paragraph

Turn on, exactly as the old component does them, the writes RISC-47 drew inactive. Six service calls, two pure rules (confirm options, upload check), and the page's handlers. The 10 reference specs join the case-detail projects of the page-spec run. RISC-47's Known difference 1 ends here; no new difference is expected.

### Design

- `src/lib/core/services/cases.ts`: `update`, `transition`, `addNote`, `uploadDocument`, `deleteDocument` beside `get`, over RISC-11's `api`; `src/lib/core/services/sars.ts`: `createFromCase` beside `get`. URLs, methods and bodies as in Assess's change map.
- `src/routes/(app)/cases/[id]/case-detail.ts`, pure, copies of the old code:
  - `transitionConfirm(caseId, t)`: the old `runTransition`'s `confirm.ask` options (title, message with the target's first `_` as a space and the curly quotes, confirmLabel, commentLabel "Comment" or "Comment (optional)", commentRequired, danger when the target is `closed`).
  - `removeConfirm(caseId, doc)`: "Remove evidence?", "<name> will be removed from <id>.", Remove, danger.
  - `tooLarge(file)`: over `MAX_UPLOAD` (strictly greater), with the old toast's title and message.
- `src/routes/(app)/cases/[id]/+page.svelte`, the old template's bindings:
  - transition buttons: disabled when not allowed or `busy`; click asks `confirm` and, when confirmed, `cases.transition`; on an answer toasts "Case updated", "<id> is now <status, first `_` as a space>." and reloads; cancelled or failed: nothing (the old `catchError` to null).
  - summary: Edit (`edit` icon) only while active and not editing; textarea (5 rows), Cancel, "Save summary"; save sets the summary from the answer, leaves edit mode, toasts "Summary saved".
  - Notes: `readonly` when not active, `busy` while adding; add pushes the returned note.
  - Evidence: the drop zone (`dropzone`, `is-over` while dragging, "Drop evidence files here or click to browse", hidden `input type=file multiple`) and the Remove buttons (`aria-label="Remove <name>"`, trash icon) only while active; each file over 10 MB toasts "File too large" and is skipped, the others upload metadata only and toast "Evidence uploaded" with the name; Remove asks, then deletes and drops the row.
  - Investigator and Priority: enabled while active; Investigator updates `assigneeId` (empty as null), toasts "Investigator updated", reloads; Priority updates and reloads with no toast.
  - Draft SAR: disabled when not active or `busy`; sets `busy`, `sars.createFromCase`, toasts "SAR draft created" with the id and goes to `/sar/<id>`; failure clears `busy`.
  - The "inactive until RISC-48" comments go.
- e2e: `playwright.pages.config.ts` gets `caseDetailActionSpecs` (the 10 titles) and one new project, `case-actions-desktop` (`testMatch` `cases.spec.ts` and `resilience.spec.ts`, `grep: caseDetailActionSpecs`, the main desktop project's `use`). Not in RISC-47's two projects: RISC-47's AC1 test (`tests/acceptance/risc47-case-detail.mjs`) pins their grep to `caseDetailReadSpecs` alone and checks that list selects none of these 10; a project of its own leaves that test unchanged and green (SA-2). All 10 are desktop specs, so no phone project.

### Roadmap

1. Test design: config lists, acceptance tests named by criterion, a golden of the old confirm options.
2. Services.
3. Rules in `case-detail.ts`.
4. The page's handlers and forms.
5. Pipeline green with the acceptance tests unchanged; sensitivity check; pull request ready for review.

### Known differences (the person's to categorise; my proposed category)

None proposed. RISC-47's Known difference 1 (write controls inactive) ends with this card, as agreed. Kept as the old app does, quirks included: a transition's busy flag is never set (only Draft SAR's is), an evidence upload sends the file's name and size only, a failed write leaves the page as it was.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1: The page-spec run passes, unchanged from risc-lab `cba2465`, the nine "Case investigation workflow" specs of `e2e/cases.spec.ts` "investigator submits for QA review; officer escalates; status and timeline update", "closing requires a comment", "cancelling a transition changes nothing", "officer returns a case to the investigator with a mandatory comment", "notes are added to the case", "evidence can be uploaded and removed", "rejects evidence over 10 MB", "reassigns the investigator and changes priority", "drafting a SAR from a case opens the new draft", and from `e2e/resilience.spec.ts` "confirmation dialogs focus their comment box"; RISC-47's eight specs still pass.
- AC2: The six new calls (`cases.update`, `transition`, `addNote`, `uploadDocument`, `deleteDocument`, `sars.createFromCase`) send the old requests (method, path, body), shown by unit tests.
- AC3: For every transition of every status, the confirm dialog's options equal the old component's, shown by a golden file made by running the old code; the 10 MB check matches the old one at the limit and one byte over.
- AC4: On the rendered page, for the seeded cases and each role: which write controls are shown and enabled (transitions, summary Edit, note form, drop zone, Remove, the two selects, Draft SAR) is the old template's rule; saving a summary shows the new summary and "Summary saved"; a failed write leaves the page as it was. Shown by component tests.
- AC5:
  - `npm run check`, `npm run typecheck:e2e` and `npm run build` pass.
  - The existing tests are unchanged and pass, the build budgets among them.
  - The new tests pass.
  - The pipeline passes on the last commit.

**Reference gates** (`.prime/facts.md`): type checking (reference `tsconfig.json`, strict): AC5 through `npm run check` and `npm run typecheck:e2e`; unit and e2e runners (Vitest; `playwright.config.ts`, `playwright.pages.config.ts`): AC1 to AC5; build budgets (reference `angular.json`): AC5 through `tests/build/RISC-11-AC7-component-styles.test.mjs` and `e2e/risc-15-budget.spec.ts`; linting and coverage thresholds: none in the reference, none here.

**Proposed consequence:** contained. Client-side page over the mock back end in `localStorage`: no real data, money, security or other teams' code.

### Decisions I took (SA-3)

- The writes' rules in the pure module, as RISC-47 did, so AC3 runs without a browser.
- Summary editing has no reference spec; AC4 covers it by a component test rather than leave it untested.
- Acceptance test names `RISC-48-ACn-…`.

### Fresh reader (exit criterion)

No specialist is listed in this run's brief, so no fresh agent could be started. I read the design again against the proposed criteria and the old component and template. Findings, each resolved:

1. The old Investigator and Priority selects are disabled while not active (`[disabled]="!isActive"`), not always enabled: Design says "enabled while active". Resolved.
2. Draft SAR is disabled by `!isActive || busy`, transitions by `!allowed || busy`: both in Design. Resolved.
3. The note form hides when not active (`[readonly]="!isActive"`), so a closed case has none: AC4 lists the note form. Resolved.
4. AC1's specs change state in the mock database; each Playwright test gets a fresh browser context and the seed is rebuilt per context, so the specs do not leak into each other (as on the reference). No change.
5. `cases.ts` is also changed by RISC-36 (Ready for review): whoever merges second keeps both. Written in Assess. No change.
6. RISC-47's AC1 test pins the case-detail projects' grep to `caseDetailReadSpecs` and asserts these 10 specs are not in it. Adding them to that list or those projects would break an existing test. Design now puts them in a project of their own. Resolved.

Second reading, in a later run (ripley, after the person's answer), against risc-lab `cba2465` `case-detail.component.{ts,html}` cloned to the scratch folder (`.prime/tmp/RISC-48/ref`). Still no specialist in the brief, so no fresh agent: the gap stays, recorded here.

7. The old `removeDocument`, `assign`, `setPriority` and `saveSummary` have no error handler: on a failure nothing changes on the page (the api's "Action failed" toast only). Design's "failed: nothing changes" holds for them. No change.
8. Draft SAR is drawn only in the "no SAR" branch and only for investigator, compliance officer and admin (`*appHasRole`); RISC-47 already draws it so. AC4's "which write controls are shown" covers it. No change.
9. Each uploaded file toasts "Evidence uploaded" with the returned document's name, files over the limit are skipped one by one (the rest still upload). In Design. No change.
10. `dragOver` is cleared by `onFiles` and by `dragleave`; the drop zone prevents the default on `dragover` and `drop`. Added to the builder's notes: keep both `preventDefault`s, or the browser opens the dropped file.

### Criteria (agreed by a person)

hardayal answered RISC-Q93 on 2026-12-18 07:15 with the defaults: AC1 to AC5 as written under "Proposed criteria" above are the card's criteria; Known differences: none, keep the old behaviour (quirks included); consequence contained.

Consequence: contained (client-side page over the in-browser mock back end; no real data, security, money or other teams' code)

## Test design, the card lead (ripley, lead-hardayal), 2026-12-18

Tests commit `49bacfc` (tests only, no build). Draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/19, linked from the card.

| Criterion | Test | What it checks |
|---|---|---|
| AC1 | `tests/acceptance/RISC-48-AC1-case-detail-action-specs.test.mjs` | `e2e/cases.spec.ts` and `e2e/resilience.spec.ts` are risc-lab `cba2465`'s (git blobs `88a9528…`, `8936da6…`); project `case-actions-desktop` greps `caseDetailActionSpecs` alone, desktop `use`, `cases.spec.ts` and `resilience.spec.ts` only; the list selects exactly the ten and none of eleven neighbours; no other list or run selects them; `test:e2e` runs the pages config. The ten passing is the pipeline's "E2E tests" step |
| AC2 | `src/acceptance/risc-48/AC2-case-sar-writes.svelte.spec.ts` (Chromium) | each of the six calls makes one request on `api` with the old method, path, body (delete: none), no query, and returns `api`'s answer |
| AC3 | `src/acceptance/risc-48/AC3-confirm-upload.spec.ts` (Node) over `AC3-confirm-upload-golden.json` | `transitionConfirm`, `removeConfirm`, `tooLarge` equal the old `runTransition`, `removeDocument`, `onFiles`: 11 transitions x 2 case ids, 2 removals, sizes 0, 1, 10 MB - 1, 10 MB, 10 MB + 1, 11 MB, 50 MB; the app's `CASE_TRANSITIONS` equal the golden's |
| AC4 | `src/acceptance/risc-48/AC4-write-controls.svelte.spec.ts` (Chromium) | for 55 seeded cases x 4 roles: transition buttons and enabled = RISC-47 golden's `transitions`/`allowed`; Edit, note form, drop zone (hidden multiple file input), Remove per file (`aria-label`) only while active; selects disabled when not active; Draft SAR shown with no SAR for filing roles, disabled when not active. Summary save; cancelled transition sends nothing; failed transition, summary save, note, Draft SAR leave the page as it was |
| AC5 | `tests/acceptance/RISC-48-AC5-tests-unchanged.test.mjs` + the pipeline | no existing test changed or removed against main's tip; card tests named `ACn …`; check, typecheck, build, all tests: the pipeline on the last commit |

Golden: `docs/cards/RISC-48-sbs/build-golden.mjs` transpiles the old `case-detail.component.ts` and `workflow.ts` (as RISC-47's golden) and runs them with recording stand-ins. Rerun: `node docs/cards/RISC-48-sbs/build-golden.mjs <risc-lab at cba2465> <node_modules with rxjs 7.8> <node_modules with typescript> <out dir> src/acceptance/risc-48/AC3-confirm-upload-golden.json`.

### Can each test pass (step 3)

- AC1 and the other file checks: with Plan's config change applied in the worktree (kept as `.prime/tmp/RISC-48/logs/build-pages-config.patch` in the programme folder), all acceptance checks passed but the six "tests unchanged" checks that need `git ls-remote origin` (this machine's SSH to GitHub fails; they pass in the pipeline). RISC-47's AC1 test stayed green with the new project. Then the config was restored and the tests committed alone.
- AC2 to AC4: run in Playwright's image on `49bacfc`: `npm run check` 0 errors; every test fails for the missing behaviour: AC2 "cases.update is not exported yet" and so on for all six; AC3 "transitionConfirm / removeConfirm / tooLarge is not exported yet" (its golden-coverage test passes, as it should); AC4 role loops "summary Edit: expected false to be true" (analyst, investigator) and "transition buttons enabled: expected [false,false,false] to deeply equal [true,true,true]" (officer, admin), the rest "property transition / update / addNote / createFromCase is not defined" and no Edit button. Logs: `.prime/tmp/RISC-48/logs/td-vitest*.log`.

### Pipeline on the tests commit

Run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50248888571 (pull request, `49bacfc`): failure at "Acceptance checks", 96 pass, 2 fail, both RISC-48 AC1 ("project case-actions-desktop is declared", "declares caseDetailActionSpecs"). Gap: the pipeline stops at the first failing step, so unit and e2e are skipped there; AC2 to AC4 failing for the missing behaviour is shown by the local run above, and the ten e2e specs failing on main by Assess's side-by-side.

### Sensitivity checks Build must run

1. `tooLarge` with `>=` instead of `>`: AC3 must fail (10 MB exactly).
2. `transitionConfirm` without `danger` for `closed`: AC3 must fail.
3. `uploadDocument` sending the whole File or `{ name, size, type }`: AC2 must fail.
4. Remove buttons drawn on a closed case: AC4 must fail.
5. Transition buttons not disabled while `busy` is not testable at rest: note only.

## Checkpoint, the card lead (ripley), 2026-12-18

Stopped at the stage boundary (context past half its budget). Card in Ready to build, claim released.
- Learned: the reference is cloned at `.prime/tmp/RISC-48/ref` (cba2465); rxjs for the golden is in `.prime/tmp/RISC-24/sbs/node_modules`; local runs in Playwright's image; push over HTTPS (`git push https://github.com/sandeepkumar-prime/risc-lab-svelte.git card/RISC-48`); commits with `-c user.name/user.email` (no identity configured here).
- Next (Build): apply `.prime/tmp/RISC-48/logs/build-pages-config.patch`; services (`cases.update/transition/addNote/uploadDocument/deleteDocument`, `sars.createFromCase`); rules `transitionConfirm`, `removeConfirm`, `tooLarge` in `case-detail.ts` (types per `src/acceptance/risc-48/modules.ts`); page handlers per Plan's Design (catch every write's rejection with no change, keep both `preventDefault`s on the drop zone); run the sensitivity checks above; pipeline green; PR 19 ready for review.

## Build, the card lead (ripley, lead-hardayal), 2026-12-18

Build commit `c63b602` (after the tests commit `49bacfc`; no test file changed since: `git diff --stat 49bacfc c63b602` lists only the config, the two services, `case-detail.ts` and the page).

What was built, as Plan's Design: `cases.update/transition/addNote/uploadDocument/deleteDocument` and `sars.createFromCase` over `api`; `transitionConfirm`, `removeConfirm`, `tooLarge` in `case-detail.ts`; the page's transition buttons, summary edit, note form, drop zone and file input (both `preventDefault`s kept), Remove buttons, the two selects and Draft SAR, each as the old handler, every rejection caught with no change on the page; `case-actions-desktop` project in `playwright.pages.config.ts` (the Test design patch). The "inactive until RISC-48" comments are gone; RISC-47's Known difference 1 ends here.

### Exit criteria

| Criterion | Proof on `c63b602` |
|---|---|
| AC1 | Pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50253006953 (success): acceptance checks 98 of 98 (the two AC1 checks among them); page-spec run 41 passed, the ten `case-actions-desktop` specs and RISC-47's eight among them |
| AC2 | Same run, unit tests 1688 of 1688 in 95 files (`AC2-case-sar-writes`, 6 tests) |
| AC3 | Same run (`AC3-confirm-upload`, 4 tests) |
| AC4 | Same run (`AC4-write-controls`, 10 tests) |
| AC5 | Same run: check, typecheck e2e, build, build output 2 of 2, unit, e2e 96 + 41 + 16, all pass; `RISC-48-AC5-tests-unchanged` in the acceptance checks |

Local stand-in on the same tree (Playwright image): check 0 errors; card tests 20 of 20; page-spec run 41 passed. Two first-test timeouts in a full local unit run (RISC-16 AC2 and RISC-48 AC3's first test, both a cold import past 5 s on the WSL mount) did not occur in the pipeline. The six "tests unchanged" checks cannot run in the container (the worktree's `.git` points outside it); they pass in the pipeline. Logs: `.prime/tmp/RISC-48/logs/b-*.log` in the programme folder.

### Sensitivity checks

Four mutants applied together to `c63b602` (each hits a different test; patch `.prime/tmp/RISC-48/sens/mutants.patch`, log `mutants.log`), then reverted; 7 tests failed, each for its mutant:

1. `tooLarge` with `>=`: AC3 "10 MB check" fails, "10485760 bytes refused".
2. `transitionConfirm` with `danger: false`: AC3 "confirm options" fails at "CS-02051 open -> Close (no action)".
3. `uploadDocument` adding `type`: AC2 "uploadDocument ... { name, size } only" fails.
4. Remove buttons drawn on a closed case: AC4 fails for all four roles at "CS-02007 (closed) ... Remove buttons".
5. Transition buttons not disabled while `busy`: not testable at rest (note only, as planned).

### Decisions I took (SA-3)

- Mutants run together rather than one by one: each targets a distinct assertion and the log shows each failing for its own reason.
- A rejected write is caught in the page (`.then(ok, () => undefined)`) so it raises no unhandled rejection; the request layer's "Action failed" toast still shows, as before.

### Gaps

- No mutation-testing tool in this project; the sensitivity checks stand in.
- The fresh-reader gap from Plan stays recorded there.

## Build again, after the blind review (ripley, lead-sandeep.kumar), 2026-12-18

Review finding (send-back of 13:45): the Investigator select's "Team queue" (empty value, must send `assigneeId: null`) had no test, and AC2 checked the services only, not what the page sends for Priority and Draft SAR.

Fix: a new card test, `src/acceptance/risc-48/AC2-page-requests.svelte.spec.ts` (Chromium, names start "AC2"), drives the rendered page and watches `api`: "Team queue" sends exactly `PATCH /api/cases/CS-02051 { assigneeId: null }`, toasts "Investigator updated" and reloads; a person sends their id; Priority sends `{ priority }` alone, reloads, no toast; Draft SAR posts `/api/sars { caseId }`, toasts "SAR draft created" with the new id and calls `goto('/sar/<id>')`. No page code changed; no existing test file changed (the earlier card tests, AC5's list included, are as they were; the new file is checked by the pipeline's unit run).

Sensitivity (patch `.prime/tmp/RISC-48/sens-review-mutants.patch`, log `sens-review.log` in the programme folder): three mutants together, `assigneeId || null` to `assigneeId` (the reviewer's), Priority also sending `summary`, Draft SAR going to `/sar`: 3 tests failed, each for its own mutant; reverted.

Local run (macOS, this run's machine, native npm): `npm run check` 0 errors; unit 1692 of 1692 in 96 files.

Main moved (RISC-36 merged, `7ad137e`) and PR 19 conflicted in `cases.ts`, so no pipeline ran. Merged main into the branch (`d2d750b`): `cases.ts` keeps RISC-36's `list` and this card's writes, as Assess foresaw. The local clone was shallow (an earlier `fetch --depth=1`); unshallowed to merge.

Pipeline on `d2d750b`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50311571250 (success): acceptance checks 115 of 115 (RISC-48 AC1 and AC5 among them), build output 2 of 2, unit 1741 of 1741 in 103 files (`AC2-page-requests` 4 tests), e2e 115 + 41 + 16 + 19 + 15, all pass. PR 19 mergeable, ready for review. The acceptance tests from Test design are unchanged; the one file added is the review's.

## Build again, after the second blind review (ripley, lead-sandeep.kumar), 2026-12-18

Review finding (send-back of 14:27): AC3 pinned the helpers `transitionConfirm` and `removeConfirm`, not what the page hands to `confirm.ask` (`+page.svelte` lines 116 and 193); a page with another title or message, or a transition sent without its confirmed comment, passed every spec.

Fix: a new card test, `src/acceptance/risc-48/AC3-page-dialogs.svelte.spec.ts` (Chromium, names start "AC3"). For each of the 22 transitions in the AC3 golden (recorded from the old `runTransition`, ids CS-02051 and CS-00007; CS-00007 is not seeded, so the test copies CS-02051 under that id), it puts the case in the status, signs in as a role allowed to make the move, clicks the button on the rendered page, and checks that `confirm.ask` received exactly the golden's options (title, message, confirmLabel, commentLabel, commentRequired, danger). It then confirms with a comment and checks `POST /api/cases/<id>/transition { to, comment }`. Each golden removal (old `removeDocument`) gets the same check through the Evidence tab's Remove button, then `DELETE /api/cases/<id>/documents/<doc id>`. A cancelled dialog sends no request. No page code changed; no earlier test file changed.

Sensitivity (`bin/prime-sensitivity`, one copy per mutant in `.prime/tmp/RISC-48/sens`, records in `docs/cards/RISC-48-sens/ac3-page-*.json`), all KILLED:
1. transition dialog title changed to "Are you sure?": "AC3 CS-02051 open ..." and the other 19 transition tests fail;
2. transition sent without `r.comment` (the reviewer's): the 10 transitions' "posts the comment" tests fail;
3. Remove dialog message changed: both "AC3 Remove ..." tests fail.

Local run (macOS, native npm): `npm run check` 0 errors; unit 1767 of 1767 in 104 files before the type fix; RISC-48 acceptance specs 50 of 50 after it. Pipeline on the last commit: see the Build done comment.

## Verify, Verify (Tess), 2026-12-20

Verdict: **SEND BACK** to Ready to build. Head `ecf9e03` (PR #19). One verifier, source-blind: I read the card's description and the person's answers (RISC-Q93: criteria AC1 to AC5 as written, no known differences, old quirks kept, consequence contained), `.prime/facts.md`, the tests, build files and the reference app; not the change's account. No `Note:` line was in my brief. My scratch folder held files from an earlier run; I neither read nor used them and worked in a fresh subfolder `r2/`.

### Pipeline
- Head `ecf9e03`: run 50317599608, success (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50317599608). Acceptance checks 115/115, unit 1767/1767 (104 files), e2e all projects passed.
- Red run: 50248888571 on `49bacfc` (tests before the build), failure (https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50248888571). It stopped at the acceptance step on the two AC1 config checks; the AC2 to AC4 unit specs and the e2e step did not run there. I showed the AC1 specs red myself (below).

| Criterion | Test (pipeline, head run) | Result |
|---|---|---|
| AC1 | `tests/acceptance/RISC-48-AC1-*` (5) and the ten reference specs in project `case-actions-desktop` | pass, 10/10 |
| AC2 | `AC2-case-sar-writes.svelte.spec.ts` (6), `AC2-page-requests.svelte.spec.ts` (4) | pass |
| AC3 | `AC3-confirm-upload.spec.ts` (4), `AC3-page-dialogs.svelte.spec.ts` (26) | pass |
| AC4 | `AC4-write-controls.svelte.spec.ts` (10) | pass, but see the finding |
| AC5 | `RISC-48-AC5-*` (2) and the whole pipeline | pass |

### Side-by-side (reference risc-lab `cba2465` against head, both production builds, my own harness `docs/cards/RISC-48-verify/sbs.mjs`)
- The ten reference specs: reference 10/10, head 10/10, main `7ad137e` 0/10 (the change undone fails them all).
- 91 user-level scenarios, compared on the page's controls (name, enabled, title, button class), dialog text and focus, toasts, URL, and the mock DB's case record, new audit rows and new SARs after the action: 4 roles x every status with and without a SAR (write controls), every transition with comment / blank / spaces / Cancel / Escape, summary save / empty / cancel, notes text / spaces / empty, uploads of 0, 1, 10485760, 10485761 bytes, three files mixed, a Unicode name, evidence removal confirm and cancel, Team queue, a person, two priorities, with reload, Draft SAR as three roles. Result: 91 of 91 the same.
- Masks: ISO timestamps and the random suffix of document ids in the DB; all whitespace in text values (textContent joins differ); dialog focus read after 300 ms (read at once, 37 scenarios differed by timing only; settled, 47 of 47 the same).
- Environment: the upload scenarios again in locale ar-EG and zone Pacific/Kiritimati: 6 of 6 the same.
- Not covered by the sweep: no seeded case is `open`, so "Start investigation" was compared only through the golden below.
- Instrument: I regenerated the AC3 golden from the old component's own source (`regen-golden.mjs`, class cut from `case-detail.component.ts`, minimal stand-ins): 22 transitions, 2 removals, 7 uploads, all equal to the committed golden as parsed JSON (transition order differs; the test does not depend on it).

### Sensitivity (my own mutants, `mutants.mjs`, card's unit specs; `mutants.json`)
Killed: 10 MB `>` to `>=`; close not danger; comment never required; Team queue sends `""`; Investigator select enabled when closed; Draft SAR enabled when closed; locked transitions enabled; upload sends an extra field; removal not danger; message keeps the underscore. 10 of 11.

**Survived (the finding): Draft SAR no longer sets busy.** In the old page, while Draft SAR is in flight, Draft SAR and every transition button are disabled (`[disabled]="!isActive || busy"`); the person kept this quirk in RISC-Q93 item 2. Head does it (probe `busy-probe.mjs`, 1.5 s latency: reference and head both disabled during the request). With `busy = true` turned off in `draftSar`, the card's 50 specs, the full unit suite (1767) and the 15 reference case specs all still pass, while the page leaves the buttons enabled during the request (probe on that build: enabled). A test for AC4's busy rule is missing.

Builder: add a test that, with the SAR request held open, Draft SAR and the transition buttons are disabled, and that it fails with `busy` not set.

## Build again, after Verify (ripley, lead-sandeep.kumar), 2026-12-21

Verify's finding is fixed with a test only; no page code changed. New file `src/acceptance/risc-48/AC4-sar-busy.svelte.spec.ts` (Chromium, mock back end, investigator on CS-02051; `sars.createFromCase` spied to return a promise the test settles):
1. "AC4 while the SAR request is open ...": Draft SAR and every button in `.page-header__actions` are disabled during the request, a second click sends no second request, and on success the page goes to `/sar/<id>`.
2. "AC4 when the SAR request fails ...": Draft SAR and the transitions are enabled again as before, and there is no navigation (the old `() => (busy = false)` on error).

Acceptance tests from Test design unchanged; this file is added.

Sensitivity (`bin/prime-sensitivity`, copies in `.prime/tmp/RISC-48/sens-busy*`, records `docs/cards/RISC-48-sens/ac4-sar-busy*.json`), both KILLED:
1. `busy = true` in `draftSar` set to `busy = false` (Verify's mutant): test 1 fails.
2. The error handler no longer resets `busy`: test 2 fails.

Local run (macOS, native npm): `npm run check` 0 errors; unit 1769 of 1769 in 105 files. Pipeline on the last commit: see the Build done comment.


## Verify, Verify (Tess, verifier 1 of 1), 2026-12-21

**Verdict: SEND BACK to Ready to build.** The page behaves as the old one on every input I ran. But two old rules inside the criteria have no test: I broke each one in a copy and every test still passed.

Blind check. I did not read the change, this file's other sections, the builder's comments, commit bodies, the pull request text, the journal, or another verifier's files. Some of those files sit in this scratch folder from earlier runs; I left them unread and worked in `verifier-1/v3/`. The one-line subject of commit b63ea74 showed in a `git log --format=%s` listing. My brief had no `Note:` line.

What I used: the criteria from the person's answer to the Plan question (AC1 to AC5 as summarised there, no known differences, old quirks kept), the "Build and test" lines of `.prime/facts.md`, the build files, the tests, and the old app at risc-lab cba2465.

### Pipeline on the latest commit (5ee0d96)

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 the 10 old action specs pass unchanged | `tests/acceptance/RISC-48-AC1-case-detail-action-specs.test.mjs`; e2e project `case-actions-desktop` (10 specs) | [50710129915](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50710129915) | passed (5 checks; 10 of 10 e2e) |
| AC2 the new calls send the old requests | `src/acceptance/risc-48/AC2-page-requests.svelte.spec.ts` (4), `AC2-case-sar-writes.svelte.spec.ts` (6) | 50710129915 | passed. **A test is missing for the upload body: see Finding 1** |
| AC3 the confirm options and 10 MB check equal the old code's | `AC3-confirm-upload.spec.ts` (4), `AC3-page-dialogs.svelte.spec.ts` (26) | 50710129915 | passed |
| AC4 the write controls follow the old rules | `AC4-write-controls.svelte.spec.ts` (10), `AC4-sar-busy.svelte.spec.ts` (2) | 50710129915 | passed. **A test is missing for the note form while it saves: see Finding 2** |
| AC5 existing tests unchanged, pipeline green | `tests/acceptance/RISC-48-AC5-tests-unchanged.test.mjs` (2); whole pipeline | 50710129915 | passed: unit 1769/1769, e2e 115 + 41 + 16 + 19 + 15 |

Red run: [50249142861](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50249142861) on 49bacfc, the tests-first commit. AC1's two checks failed there, and that job stopped before the unit tests. So the pipeline never showed the AC2 to AC4 unit specs red. My undo mutant (below) shows them red instead.

### Side-by-side runs (fresh clones in `verifier-1/v3/`; old app built on Node 18, the new one on Node 24)

- **AC1 specs on three builds:** old 10/10, main 0/10 (all time out: no action controls), head 10/10. `e2e/cases.spec.ts`, `e2e/resilience.spec.ts` and `e2e/support/` are byte-identical to risc-lab cba2465 (`cmp`, `diff -r`).
- **Behaviour sweep:** `docs/cards/RISC-48-verify-3/sbs.mjs` ran on old and head, 551 scenarios each. It covers:
  - every control on all 55 seeded cases for analyst, investigator, investigator2, officer and admin: buttons with their disabled state and title, selects with their options, the summary editor, the notes form and the evidence input;
  - every enabled transition on 7 cases (every status) for 4 writing personas, each with comment, without comment, Cancel and Escape;
  - every investigator option and Team queue, and every priority;
  - summary Cancel, new text, empty, unchanged and spaces;
  - notes, including empty and padded text;
  - uploads of 0 B, 1 B, exactly 10 MB, 10 MB + 1 B, a mix of sizes and a Unicode name;
  - evidence removal with confirm, Cancel and Escape;
  - Draft SAR for 3 personas on 3 cases;
  - every write failing, with failures forced through the mock's own failure rate;
  - every write in flight, at 1500 ms latency.

  Each scenario compares the page state and the in-browser mock database before and after. Masks:
  - Timestamps less than 15 minutes apart count as equal: each app seeds relative to its own clock.
  - Document ids end in `Date.now() % 10000` in the mock, so that suffix is masked.
  - Angular's `ng-*` classes are ignored, and class order does not count.

  Result: 398 scenarios identical. In the other 153:
  - Focus read the moment a dialog opened differs (143). `focus-probe.mjs` reads it after 500 ms instead: identical on all 9 transition dialogs and on Remove.
  - After Draft SAR (9), the `/sar/<id>` page is empty on head. The URL, toast and database write are identical, and the SAR page belongs to another card.
  - One old run hit a `page.goto` timeout (summary empty on CS-02042). The same scenario agreed on 3 other cases.
  - Two differences no test sees and no one has accepted, both in developer tools only: (a) when a write fails, the old app logs an uncaught `ERROR` to the console and the new one logs nothing; (b) under 1500 ms latency, the old Investigator select has no options for the first ~400 ms while users load, and the new one already has them. This is page loading, not one of the actions.
- **Test oracle:** `regen-golden.mjs` rebuilt `AC3-confirm-upload-golden.json` from the old code by my own path (the old `workflow.ts` transpiled, and the old component's option expressions). It is byte-identical to the committed file.

### Sensitivity check (blind regex mutants: only match counts and verdicts were printed, never source lines)

- **Undo the change** (the four source files restored from main): 50 of 52 card specs fail, in all 6 files. KILLED.
- Of 23 targeted mutants, 4 did not apply (no match). 15 were KILLED by the card specs: the upload limit +1 and `>` to `>=`, comment never required, danger off, Draft SAR busy never set, Team queue sending `''`, the closed check swapped, the optional comment label, the transition title, the quote marks, three toast texts, the Remove confirm label and the File-too-large toast. See `mutants.log`.
- 4 survived the card specs. `mutant-full.mjs` then ran each on the whole unit suite and on a build in the e2e `case-actions-desktop` and `case-detail-desktop` projects:
  - "Case updated" toast and "Evidence uploaded" toast: the 10 old e2e specs check these texts. The full runs I logged cover M7 and M23 only, so for these two I am relying on the spec text, not a logged run.
  - **M7: the upload sends size 0.** Survived all 1769 unit tests and 17 e2e tests. The one unit failure in that run was an onboarding timing test, unrelated. `upload-probe.mjs` on the mutant: the mock stores `size: 0` and the Evidence list shows "0 B". On old and head it shows "777.0 KB".
  - **M23: the note form's in-flight flag never set.** Survived 1769/1769 unit tests and 17/17 e2e tests. On the mutant, while a note saves, the button reads "Add note". On old and head it reads "Saving…" (disabled).

### Findings (both are missing tests; the code itself behaves as the old app)

1. **AC2: no test checks the upload request's body.** The person's answer keeps "an upload sends name and size only". Breaking the size (sending 0) passes every test, and users would see "0 B" against each new file. Builder: add an AC2 test that uploads a file of known size and asserts the request carries `{ name, size }` with that size.
2. **AC4: no test covers the note form while a note saves.** In the old app the Add note button is disabled and reads "Saving…" until the request ends (`ui.components.ts:325-326`). Removing that wiring passes every test. Builder: add an AC4 test that holds the note request open and checks the button, then checks it again after success and after failure.

Evidence folder: `docs/cards/RISC-48-verify-3/`. It holds the scripts, the mutant logs and the old-versus-new comparison (`cmp-full.txt`).


## Build again, after the second Verify (ripley, lead-sandeep.kumar), 2026-12-21

Both of Verify's findings are fixed with tests only; no page or service code changed. Two files added (Chromium, mock back end, investigator on CS-02051):

- `src/acceptance/risc-48/AC2-page-upload.svelte.spec.ts` (Finding 1). Files are put in the Evidence tab's file input with a `DataTransfer`, as a person choosing them does, and `api.post` is watched:
  1. "AC2 choosing a file posts { name, size } ...": a 777 KB file sends exactly `[/api/cases/CS-02051/documents, { name, size: 795648 }]`, toasts "Evidence uploaded", the mock stores that size, and the Evidence row reads "777.0 KB".
  2. "AC2 two files chosen together ...": one post each, each with its own name and size (1 B and 3 MB + 17 B).
- `src/acceptance/risc-48/AC4-note-busy.svelte.spec.ts` (Finding 2). `cases.addNote` is spied to return a promise the test settles:
  1. "AC4 while the note saves ...": Add note reads "Saving…" and is disabled while the request is open, then reads "Add note" and is usable after success.
  2. "AC4 when the note fails ...": the same, and after a failure it reads "Add note" and is enabled again.

Acceptance tests from Test design unchanged; these files are added.

Sensitivity (`bin/prime-sensitivity`, copies in `.prime/tmp/RISC-48/sens-upload`, `sens-note-*`, records in `docs/cards/RISC-48-sens/`), all four KILLED:
1. Upload sends `size: 0` (Verify's M7): AC2 test 1 fails (`ac2-upload-size.json`).
2. `noteBusy = true` set to `false` (Verify's M23): AC4 note test 1 fails (`ac4-note-busy-set.json`).
3. `noteBusy` not reset on success: AC4 note test 1 fails (`ac4-note-busy-success.json`).
4. `noteBusy` not reset on failure: AC4 note test 2 fails (`ac4-note-busy-reset.json`).

Local run (macOS, native npm): `npm run check` 0 errors; unit 1773 of 1773 in 107 files; card specs 56 of 56; `node --test tests/acceptance/*.test.mjs` 115 of 115. The Playwright e2e run is left to the pipeline. Pipeline on the last commit: see the Build done comment.

## Verify, Verify (Tess), 2026-12-21

Source-blind check of PR #19 at `622de16` (the head when I started). I worked from the card description, the person's answers to the Plan question (criteria AC1 to AC5 as written; no known differences; keep the old quirks; contained), `.prime/facts.md`, the README and the tests. I did not read the card file, the builder's comments, commit bodies, the PR description or the builder's scratch folder. Earlier verifiers' files in my scratch folder were left unread. My brief had no `Note:` line. One unavoidable look at the change: to write mutants I grepped `+page.svelte` and `case-detail.ts` for the guard lines only (a few lines, including one code comment).

### Pipeline, per criterion (run 50719913680 on `622de16`, green)

| Criterion | Test | Result |
|---|---|---|
| AC1 the 10 old action specs pass unchanged | `RISC-48-AC1-case-detail-action-specs.test.mjs` (5 tests); E2E project `case-actions-desktop`: 9 "Case investigation workflow" specs and "confirmation dialogs focus their comment box" | 5/5 pass; 10/10 pass |
| AC2 the new calls send the old requests | `AC2-case-sar-writes` (6), `AC2-page-requests` (4), `AC2-page-upload` (2) | pass |
| AC3 confirm options and 10 MB check equal the old code's | `AC3-confirm-upload` (4, golden), `AC3-page-dialogs` (26) | pass |
| AC4 write controls follow the old rules | `AC4-write-controls` (10), `AC4-note-busy` (2), `AC4-sar-busy` (2) | pass |
| AC5 existing tests unchanged, pipeline green | `RISC-48-AC5-tests-unchanged.test.mjs` (2); whole pipeline: acceptance 115/115, build output 2/2, unit 107 files, every E2E run passes | pass |

Run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50719913680
Red run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50249142861 on `49bacfc` (the tests commit). AC1 failed there ("greps caseDetailActionSpecs alone", "selects exactly the ten"). The step stopped at the acceptance checks, so the pipeline never showed AC2 to AC4 red. My mutant M0 below shows them failing without the change instead.

### Side-by-side: the reference (risc-lab `cba2465`, `ng serve`) against the head build (static, SPA fallback)

Harness: `docs/cards/RISC-48-verify-4/sbs.mjs`. The same Playwright script drives both apps, reads the rendered controls and toasts, then reads `riskguard.mockdb` from localStorage (the old app's own store).
- Inputs (136 cases): controls of 4 roles × 6 cases (every status, with and without a SAR) on 3 tabs. Every transition from every status for analyst, investigator and officer: dialog text, label, required flag, focus, danger, spaces-only comment, then confirm, cancel or blank. Notes (text, empty, spaces, padded). Uploads of 0 B, 1 B, exactly 10 MB, 10 MB + 1, and three files at once with one too large. Evidence removal (confirm and cancel). Investigator (U005 and Team queue). Priority (critical and low). Summary (save, empty save, cancel). Draft SAR. In-flight state of six writes at 1.5 s latency.
- Environment axis: en-US/UTC, then ar-EG/Pacific/Kiritimati.
- Masks: every ISO timestamp is replaced by `<ts>`, because the seed is built from the run's clock. Whitespace inside strings is removed, because Angular and Svelte space text nodes differently.
- Result: in both environments, every request's stored effect, toast, dialog option and control state is equal. What remains is noise, in 33 to 40 entries:
  - the evidence id's `Date.now() % 10000` suffix (the old mock's own id) and the note's clock minute;
  - `document.activeElement` on the dialog's first frame (old BODY, new BUTTON; both are on the comment box by 50 ms, probed 20 times each in `focus.mjs`);
  - Investigator list timing. While a slow back end loads the page, the old page shows an empty list for one more round trip, and the new one shows the investigators with the case. `main` does the same as head (probed on a `main` build), so this comes from the earlier read card, not this change.
- Instrument: `regen-golden.mjs` evaluates the old component's own option expressions and the old `CASE_TRANSITIONS` literal. Its output equals `AC3-confirm-upload-golden.json` byte for byte (12,531 bytes, no mask).
- Not tested side by side: failed writes (the old mock reads its failure rate only at start-up; AC4's failed-write tests cover them) and drag-and-drop upload.

### Sensitivity (my own mutants; log `docs/cards/RISC-48-verify-4/mutants.log`)

- M0, undo the change (main's `+page.svelte`, `case-detail.ts`, `cases.ts`, `sars.ts`): 54/56 card unit tests fail, and all 10 AC1 E2E specs fail.
- M1 to M16, one old rule each, undone or loosened: all KILLED. They cover the 10 MB boundary (`>=`), the danger flag, commentRequired, transitions ignoring busy, Draft SAR not setting busy, Team queue sending "", an upload sending the type, notes, summary Edit, Draft SAR or selects writable on a closed case, a failed Draft SAR or note leaving busy, every role allowed, and the note busy never set.
- AC1 config: one spec dropped from `caseDetailActionSpecs`, KILLED (`sens-ac1.json`).
- AC5: an existing test's name changed and committed, KILLED (run by hand). `prime-sensitivity` reported SURVIVED for the same edit because its copy did not commit it, and AC5 compares commits. That was the instrument, not the test.

### Verdict

Every criterion holds, the side-by-side shows no difference from the old behaviour, and no mutant survived. Outside the criteria, for the accept question: the Investigator list fills one back-end round trip earlier than the old page, and that comes from the earlier read card.
