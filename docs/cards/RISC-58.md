# RISC-58 SAR: filings list

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-21

### In one paragraph

Everything the old SAR filings list stands on is already on main: the mock back end's `GET /api/sars` (status, jurisdiction, text search, sort, paging), the `/sar` role guard for investigator, compliance officer and admin (RISC-15, `src/routes/(app)/sar/+layout.ts`), the sidebar link, the SAR badge colours and labels, the `.status-strip` styles in `app.css`, and the shared PageHeader, Pagination, SortHeader, EmptyState, ErrorState, Skeleton and formatters. Missing: `list` on the client SAR service, a pure module with the old filter rules, and the page itself, which is still RISC-15's placeholder. The side-by-side finds the 6 tests of this slice fail on main for one reason (no page), and the 5 role-guard and sidebar tests already pass.

Change readiness (`prime:change-readiness`, `--intent` with `--files`): **proceed with review**. Not "proceed" because there is no codebase assessment for `risc-lab-svelte`, the head is not built yet and no mutation canary was measured. Its "no CI gate" is a false alarm: `.github/workflows/ci.yml` runs on every pull request (run 50841017543 below). Card: `~/.readiness/risc-lab-svelte/changes/Port-the-old-SAR-filings-list-page-t-2026-12-21.md` on the runner's machine; log `.prime/tmp/RISC-58/logs/change-readiness.log` in the programme folder.

### Where the application sits

- New app: `risc-lab-svelte`, repository root; worktree `.prime/tmp/RISC-58/work` in the programme folder, branch `card/RISC-58` from origin main `45f1cde` (pushed, linked from the card).
- Reference (read only): `risc-lab` at `cba2465`: `src/app/features/sar/sar-list.component.ts` (164 lines, template inline), `sar.module.ts` (routes `''` and `':id'`); `SarService.list` in `core/services/compliance.service.ts`; `SAR_STATUS_LABEL` in `core/utils/workflow.ts`. The old app has no unit spec for the list component; its proof is `e2e/sar.spec.ts` "SAR register" (4 tests) and the `/sar` smoke and phone rows.

### Baseline (before the change)

Main `45f1cde`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50841017543 (success): acceptance checks 167 of 167, build output 2 of 2, unit 2,275 of 2,275 in 118 files, e2e 116 (main config) + 80 (page specs) + 16 (onboarding) + 19 (alert detail) + 15 (profile), none failed. **2,690 of 2,690 pass.** Log: `.prime/tmp/RISC-58/logs/main-ci.log` in the programme folder. Local `npm ci` and `npm run build` on this machine (Linux, Node 24.22.1) also pass.

### Commands (the new app's own)

`npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (five Playwright configs; builds and previews on 4317 itself, or `BASE_URL`). Pipeline: `.github/workflows/ci.yml`. Already in `.prime/facts.md`.

### Change map

- Lands in:
  - `src/lib/core/services/sars.ts`: add `list(query, signal?)`, the old `SarService.list` (`GET /api/sars` with `toQuery`), as `cases.list` (RISC-51).
  - `src/routes/(app)/sar/sar-list.ts` (new, pure): `SarFilters`, `DEFAULTS` (q, status, jurisdiction empty; sort `updatedAt`, dir `desc`, page 1, pageSize 20), `JURISDICTIONS` (the four, in the old order), `SAR_STATUSES` (the keys of `SAR_STATUS_LABEL`, in order), `parseFilters` (the old `parse`: page and pageSize as numbers or default, dir `asc` else `desc`), `filtersToSearch` (the old `update`: back to page 1 unless set, defaults left out, Angular's query encoding as RISC-51), `countByStatus` (the old reduce), `toggleStatus`.
  - `src/routes/(app)/sar/+page.svelte` (placeholder now): `<title>SAR filings · RiskGuard</title>`; PageHeader "SAR filings" with the old subtitle and the link "Cases awaiting SAR decision" to `/cases?status=pending_review,escalated`; the status strip (five buttons, badge and count, `–` until counts load, active state, click toggles the status); toolbar form (search box "Search SARs" with its placeholder, submit and `search` event; Jurisdiction select with "All jurisdictions"; Clear when any filter is set); error state with retry; skeleton (8 rows) while the first load runs; empty state "No SARs match"; table (SAR id link and case id, subject and typologies or "No typology selected", status badge and reference, jurisdiction, amount as money, prepared by and "Reviewed by", updated as relative time; sortable SAR, Subject, Status, Amount, Updated; the row opens `/sar/<id>`); Pagination.
  - `playwright.pages.config.ts`: this card's titles in a list and projects of its own (as RISC-53 and RISC-56 did); `playwright.config.ts`: desktop `testIgnore` gets `**/sar.spec.ts`.
  - `e2e/sar.spec.ts`: the reference's file copied byte-identical (not on the target yet).
- Uses, on main: `api` and `errorMessage` (RISC-11), `toQuery`, PageHeader, Pagination, SortHeader, EmptyState, ErrorState, Skeleton, Badge, Icon, `money`/`relativeTime` formatters, `SAR_STATUS_LABEL`.
- Entry points: the sidebar link "SAR filings"; the dashboard's SAR figures (RISC-55, in review); a bookmark or a deep link with the filters in the query string. The role guard sends an analyst to the dashboard with an explanation (RISC-15, already passing).
- What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. The page only reads: on load one count request (`pageSize: 1000`) and one list request per filter change; a newer list request supersedes an older one (the old `switchMap`). On failure of the list it shows the error state with Retry and keeps the filters; a failed count request leaves the strip at `–` (the old code had no handler for it). A rejected token sends the person to `/login?expired=1` (RISC-11). Nothing is written.

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The reference's `e2e/sar.spec.ts` (scratch copy `e2e/sbs-sar.spec.ts`, not committed), the `/sar` smoke row, the `/sar` phone row and the shell's role-guard and sidebar tests that name `/sar`, run against the new app's main build (`45f1cde`, local Node 24, `vite preview` on 4358, retries 0, scratch config `sbs-risc58.config.ts` in the worktree, not committed). The reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all pass.

| Spec | Reference `cba2465` | New app `45f1cde` | Whose |
|---|---|---|---|
| "SAR register" (4) | 4 pass | 4 fail | this card |
| Smoke `/sar` | pass | fail | this card |
| Phone "/sar has no horizontal page scroll" | pass | fail | this card |
| Role-based navigation: four personas' sidebar links, analyst deep-linking to `/sar` | 5 pass | 5 pass | already on main (RISC-15) |
| "SAR drafting" (6), "four-eyes review and filing" (5), smoke and phone `/sar/SAR-00501` | pass | fail | RISC-59 (the editor) |

Input count 11 run, differences 6, one group: the page is RISC-15's placeholder with no "SAR filings" heading, so each spec stops at its first look (`getByRole('heading', { name: 'SAR filings', level: 1 })` not found). Log: `.prime/tmp/RISC-58/logs/sbs-main.log` in the programme folder.

### Other repositories

`risc-lab` is the reference (read only), read above. No other repository is in the programme; the shared contract is the in-browser mock API on main, which this card only calls.

### INVEST and slice (`prime:slicing`)

- Independent: yes, needs only what is on main. RISC-59 (the editor) waits on this card by the person's split link; nothing here waits on another card.
- Valuable and testable: "see every SAR by state, filter, search and open one" is one thing a person can try.
- Small: about 164 reference lines; at the 1.6x earlier ports grew, about 260 lines of source and config, under the 400 limit. Roadmap of five steps or fewer. One card.

### Decisions I took (SA-3)

- Local runs with this machine's Node 24, no container; side-by-side on port 4358 so as not to touch 4317.
- A pure module beside the page and `list` on the existing service, as RISC-51 and RISC-53 did.
- The `/sar/SAR-00501` rows and the editor tests stay deferred for RISC-59, even though the row link of this page leads there.

### Decisions for Plan (each with my proposed default)

1. Criteria: see Plan. Default: as proposed there.
2. Known difference until RISC-59: a row or its SAR link opens the editor's placeholder. Default: intended, until RISC-59.
3. Consequence: contained (a read-only page over the in-browser mock back end). Default: contained.
4. Budget: $40 covers it (RISC-51, a page of this size, went through on one budget). No raise asked.

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-21

Standing answers read (`.prime/answers.yaml` SA-1 to SA-4; Relay: none). SA-2 covers the existing tests. No standing answer covers the criteria, the known difference or the consequence mark, so they are one question with three items.

### Known differences (proposed category for each)

1. A row, or its SAR link, opens RISC-59's placeholder at `/sar/<id>`. Proposed: intended, until RISC-59.
2. Not run here: "SAR drafting" (6), "SAR four-eyes review and filing" (5) and the `/sar/SAR-00501` smoke and phone rows. Proposed: outside the agreed inputs, proved by RISC-59.

### Proposed criteria (the default of the question)

- AC1 The old app's 4 "SAR register" end-to-end tests (`e2e/sar.spec.ts`, copied byte-identical) pass on the new app; its drafting and four-eyes tests stay deferred by title for RISC-59.
- AC2 The old app's `/sar` smoke row (`resilience.spec.ts`) and `/sar` phone-layout test (`mobile.spec.ts`) pass unchanged, and the role guard still lets in only investigator, compliance officer and admin (the shell's role tests keep passing).
- AC3 The page's rules (reading the filters from the address, writing them back with defaults left out and the page reset, the status counts, the status toggle) give the same results as the old code for the same inputs, shown by unit tests written from the old code.
- AC4 The page sends the old component's requests: one count request of 1000, and one list request per filter change with the filters as the address has them; a failed list shows its error with Retry and keeps the filters; Clear empties every filter.
- AC5 Reference gates: `npm run check` (strict TypeScript) and the component style budget pass. Lint and coverage threshold: not carried over, the old app has none.
- AC6 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Consequence (proposed): contained, a read-only page over the in-browser mock back end.

### Checkpoint

- Learned: Assess holds (baseline 2,690 of 2,690 on main `45f1cde`, change map, side-by-side 6 of 11 differ, all this card's); the slice is the person's split.
- Decided: the shape of RISC-51's case list (service call, pure module, page, own Playwright projects).
- Open: the Plan question (criteria, known differences, consequence). Design and roadmap follow the answer.
- Next step: on the answer, write the `Consequence:` line, a short design and a roadmap of about five tasks (Test design: spec copy, config list and projects, acceptance tests AC1 to AC6, unit tests from the old code; service `list` and pure module; page; sensitivity check and pipeline green), add the tasks to the card, have the design read fresh, then Test design.
- Waits on: no card.
