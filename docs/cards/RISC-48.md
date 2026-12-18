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
