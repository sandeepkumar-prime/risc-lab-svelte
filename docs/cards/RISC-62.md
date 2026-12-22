# RISC-62: Admin, audit trail and system settings

## Assess, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

### In one paragraph

Readiness verdict: **proceed with review**. One card: replace the `/admin/audit` and `/admin/system` placeholders with
the old app's audit trail and system settings pages. The admin header, tabs and role guard are already on main
(RISC-61, RISC-15). Of 17 old-app checks for these pages, the old app passes 17 and the new app 5; those 5 pass on the
placeholders too, so they prove nothing about the pages. One text needs a person's decision: the system page says
"Angular 15 · NgModules · RxJS 7".

### Where the application sits

- Target: `risc-lab-svelte`, SvelteKit with Svelte 5, repository root, branch `card/RISC-62` from main `366b1a3`.
- Reference (read only): `risc-lab` `cba2465`, `src/app/features/admin/audit-trail.component.ts` (about 150 lines) and
  `system-settings.component.ts` (about 160). Read from a fresh clone in the scratch folder.

### Baseline (before the change)

Pipeline on main `366b1a3`, the commit this branch starts from, success:
https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51119571651

- acceptance (node) 208, build output 2, unit (Vitest) 2497 in 141 files, all passing;
- e2e 127 + 102 + 16 + 19 + 15 = 279 passing (the five Playwright configs of `npm run test:e2e`).

I ran `npm ci` and `npm run build` here. I did not rerun the suites on this machine.

### Commands (the new app's own)

`node --test tests/acceptance/*.test.mjs`; `npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`;
`node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e`. Node 24 (`.nvmrc`), as
`.github/workflows/ci.yml` runs them. The reference's gates are in the programme's `.prime/facts.md`.

### Change map

Lands in:

- `src/routes/(app)/admin/audit/+page.svelte` (replaces the placeholder), title `Audit trail · RiskGuard`, with a pure
  helper beside it (filters in the query string, record links, CSV text). Pattern: `screening/history/+page.svelte` and
  `history.ts` (RISC-57): the same query-string filters, cancelled loads, search box, focus and scroll handling.
- `src/routes/(app)/admin/system/+page.svelte` (replaces the placeholder), title `System · RiskGuard`, with a helper for
  the presets, counts and toast text.
- `src/lib/core/services/admin.ts`: add the audit read, `GET /api/audit`.
- `src/lib/core/reference.ts`: `MockDb.state` is typed as users plus unknown; the system page needs `seededAt`,
  `version` and the nine lists.
- `playwright.pages.config.ts`: a list and projects of its own; earlier cards' tests pin their lists, and RISC-61's
  requires that its list takes none of the eleven audit and system specs. `e2e/admin.spec.ts` is already there,
  byte-identical, and stays unchanged. `deferredSpecs` in `playwright.config.ts` is pinned by RISC-15's test.

Already on main, not to rebuild: `admin/+layout.svelte` and `+layout.ts`; the mock `/api/audit` route; `mockDb`
(exported by `core/http/api.ts`, with `updateSettings` and `reset`); `referenceData` (`users`, `countries`, `fx`);
`formatDate`, `statusLabel`, `confirm`, `toast`, `Pagination`, `EmptyState`, `ErrorState`, `Skeleton`, `Badge`, `Icon`;
the styles (`code-tag`, `source-list`, `toggle-row`, `callout--danger`, `kv-grid--3`, `dl`, `table--compact`).

Entry points: the two tabs, a typed address, and audit deep links with filters. What runs it: the static build under
`vite preview` (pipeline) or any static host; no job or scheduler.

What each action does:

- Audit is read-only. A failed load shows "Could not load data" and "Try again", with no toast. "Export page" downloads
  the rows on show as `riskguard-audit-page<N>.csv`; it does not ask the back end.
- "Apply settings" writes `riskguard.mocksettings` and toasts "Mock API updated". It changes how every later request in
  this browser behaves. Turning persistence off deletes the stored demo data.
- "Reset", after a question, deletes the stored data, reseeds and reloads the page. It keeps the settings.

Traps for Plan:

- `mockDb` is a plain object, so Svelte does not redraw when it changes. The old page reads the counts, storage size and
  theme again at every Angular redraw (for example after a save or a theme change). I have not probed when those values
  change on screen; Plan should, before choosing how the new page refreshes them.
- The user filter uses the session's shared user list, not a fresh read as `/admin` does.

### Side by side

Old build of `cba2465` and new build of `366b1a3`, served statically; Chromium, en-US, UTC. The old app was built on Node
24 here, not its own Node 18. Config, probe and output: `docs/cards/RISC-62-sbs/`. 17 inputs (the reference's own
checks), 12 differences, one group: the pages are not built.

| Reference check | Old | New |
|---|---|---|
| `admin.spec.ts` "Audit trail" (4 specs) | pass | 4 fail: no table or filters |
| `admin.spec.ts` "System & mock API" (6 specs) | pass | 6 fail: no form, counts or Reset |
| `admin.spec.ts` "...when public APIs are unreachable" (1) | pass | fail |
| `resilience.spec.ts` "API outages show a recoverable error state, and the admin can restore service" | pass | fail: no failure-rate slider |
| `resilience.spec.ts` smoke rows `/admin/audit`, `/admin/system` | pass | pass on the placeholder |
| `mobile.spec.ts` rows `/admin/audit`, `/admin/system` | pass | pass on the placeholder |
| `shell-navigation.spec.ts` analyst to `/admin/audit` is redirected | pass | pass (guard, already built) |

"Every sidebar link opens its page" also needs the dashboard, SAR and rules pages, so it stays deferred.

What the old pages do where no reference spec looks (probe on the old app only, as it has no counterpart yet):

- **Audit address.** Filters, page and size live in the query string, defaults left out. A filter change goes back to
  page 1 and keeps the size. `?page=9999` shows "No audit entries match" over the odd range "249951–850 of 850".
  `?page=abc&pageSize=7` shows 7 rows and an empty size box.
- **Audit users list.** If the user list fails to load with the page, "Try again" reloads the entries but not the users:
  the filter keeps only "All users" and "System".
- **Export.** 25 rows give 26 lines, every value quoted, no newline at the end.
- **System fields.** Emptied latency boxes are accepted and stored as 0.
- **A compliance officer can apply settings and reset all demo data**, the same as an administrator.
- **Reset** returns to `/admin/system`. Nothing is stored until the next write.

The export probe first failed because its own filter had no second page; the recorded script is corrected, and its
passing rerun printed 26 lines (`assess-values.txt` holds the first run).

### Change readiness

`prime:change-readiness --intent`: **proceed with review**. It found no codebase assessment of the target, so there is
no area opinion. It says there is no pipeline gate; there is a pipeline (`.github/workflows/ci.yml`), run on
pull requests and on main. Its other reasons are that nothing is built yet to compare.

### Other repositories and cards

- `risc-lab`: the reference, read only; nothing there changes.
- RISC-55, RISC-58, RISC-59 and RISC-60 have unmerged edits to both Playwright configs, so expect text conflicts there.
  RISC-60 also changes `core/http/api.ts` and `format.ts`, which this card reads. None touches the admin pages.
  I compared file names only.

### INVEST and size

- Independent: yes; RISC-61 is merged.
- Negotiable: the design is open; behaviour is fixed by the reference.
- Valuable: an administrator can review activity and control the demo environment.
- Estimable: yes. My guess is 300 to 350 lines of source.
- Small enough: one pull request, under the programme's 400 lines.
- Testable: the 12 failing checks, plus unit tests for what they do not reach.

One card. Each page could be accepted alone, but the person cut this card from RISC-61 with both pages in it, and
together they fit one review, so I propose no further split.

### Decisions a person will need (Plan)

1. Criteria: the person's, with Plan's draft as the proposal.
2. The system page's "Build" line reads "Angular 15 · NgModules · RxJS 7", which will be false in the new app. Proposed
   default: say what the new app is ("SvelteKit · Svelte 5"), recorded as an intended difference. Otherwise: copy it.
3. Consequence mark. Proposed default: contained (one verifier). Only this browser's demo data and settings change.

The odd behaviours in the probe are kept as they are unless the person says otherwise: the goal is to keep functionality.

Budget: $40 on the card. I expect it to be enough; I have no measured cost for RISC-61 to compare with.

### Exit criteria

- Branch exists and is linked from the card: `card/RISC-62`, pushed.
- Folder and test command: above, and in the done comment. Passing tests before the change: the same.
- One slice a person can try: yes, as the person cut it.

### Checkpoint

- Why: the context hook reported about 155k of 300k tokens and asked for a stop at this stage boundary.
- Learned: everything above. Decided: nothing beyond the proposed defaults; no code changed.
- Open: the three decisions above, for Plan's one question.
- Next step: Plan. Probe when the old system page refreshes its counts and storage size, write the design and the
  proposed criteria, then ask the one question.
- Waits on: no card. Plan was full (1 of 1, RISC-59) when this was written.
- Scratch: `.prime/tmp/RISC-62/work` (this branch, built), `ref` (reference, built), `sbs` (side by side). Run it with
  `npx --prefix <work> playwright test -c <sbs>/playwright.config.ts --project=<name>`.
