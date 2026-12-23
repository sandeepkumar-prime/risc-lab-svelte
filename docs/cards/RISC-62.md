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

## Plan, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

Main has not moved since the branch was cut (`366b1a3`). Standing answers read (`.prime/answers.yaml` SA-1 to SA-4;
Relay: none). SA-2 covers the existing tests. Nothing covers the criteria, the Build line or the consequence mark, so
they are one question with three items.

### Probe of the old system page (`RISC-62-sbs/plan-probe.ts`, project `plan-old`, 3 of 3 ran)

| Moment | Storage used | Theme |
|---|---|---|
| page opened | 1,615 KB | Light |
| theme switched in the top bar | 1,615 KB | Dark, at once |
| persistence unticked, not applied | unchanged | |
| applied | 0 KB, at once | |
| ticked and applied again | 0 KB at once, 1,615 KB within 600 ms with no user action | |
| another tab replaces the stored data | unchanged after 1 s idle; new size at the next click | |

So the values are read again on user events and when the delayed save (300 ms) fires. Nothing on this page changes the
counts except Reset, which reloads the page. While the public lists load, the badge reads "0 countries" and there is no
FX row.

Audit, also from the probe: text typed but not submitted stays in the search box after another filter changes and after
Clear; filter values not in the lists are sent and give "No audit entries match" with no pager; parameters the page does
not know are dropped at the next change; alert, case, customer, SAR and rule entries can link to their record, other
types never do. The probe found no customer entry to look at, so the customer link is read from the code, not seen.

### Known differences (proposed category for each)

1. **Build line.** Old: "Angular 15 · NgModules · RxJS 7". Proposed: intended, the new page says "SvelteKit 3 · Svelte 5".
2. **Links to a SAR or a rule** have the old address but open placeholders until RISC-58, RISC-59 and RISC-60 are
   merged. Proposed: intended, until then.
3. **Keyboard focus after a click on a link** drops to the top of the page: the whole app, recorded as RISC-66, not
   decided here. Outside this card.

Kept as the old pages have them, so not differences: a compliance officer can apply settings and reset all demo data; the
odd range past the last page; the blank size box; emptied latency boxes stored as 0; users missing from the filter after
a failed load; the sentence that calls the mock back end "an HTTP interceptor".

Not run here: "Every sidebar link opens its page" (needs pages of other cards). Browsers other than Chromium.

### Proposed criteria (the default of the question)

- AC1 The old app's eleven "Audit trail" and "System & mock API" end-to-end tests (`e2e/admin.spec.ts`, already in the
  repository, byte-identical) pass on the new app.
- AC2 The old app's smoke and phone-layout rows for `/admin/audit` and `/admin/system`, its "API outages show a
  recoverable error state, and the admin can restore service" test and its redirect of an analyst from `/admin/audit`
  pass unchanged.
- AC3 The audit trail behaves as the old component does: filters, page and size live in the address with defaults left
  out; a filter change returns to page 1; the same request is sent and a newer one cancels an older one; texts, columns,
  record links, empty, loading and failed states are the same; the exported file has the same name and content for the
  same rows.
- AC4 The system page behaves as the old component does: presets, the latency check, what Apply stores and its two
  messages, the Reset question and its effect, the nine counts, the public data sources, storage used and theme, each
  refreshed when the old page refreshed them. Its texts equal the old ones except the Build line, which is as answered
  in item 2. Administrators and compliance officers can use it, as today.
- AC5 Reference gates: strict type checking (`npm run check`, `npm run typecheck:e2e`), the 4 kB component style budget
  (`tests/build/RISC-11-AC7-component-styles.test.mjs`) and the 1.5 MB first-load budget (`e2e/risc-15-budget.spec.ts`)
  pass. Lint and coverage threshold: not carried over, the old app has none.
- AC6 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

A comparison of old and new leaves out: framework markup, times that depend on when the demo data was made, and the
Build line.

Consequence (proposed): contained. Reset and Apply act only on the demo data and settings in the user's own browser; no
real accounts, data, money or other teams' code.

### Design

- `src/lib/core/services/admin.ts`: add `audit(query, signal?)`, `GET /api/audit` with `toQuery`, as `screening.history`.
- `src/lib/core/reference.ts`: type `MockDb.state` with `seededAt`, `version` and the nine lists. Types only.
- `src/routes/(app)/admin/audit/audit-trail.ts`, pure: `DEFAULTS`, `parse`, `updateSearch`, `sameSearch`, `ENTITY_TYPES`,
  `recordHref(entry)`, `auditCsv(items)`, `csvName(page)`. `encodeQuery` and `sameSearch` are private to or typed for
  `screening/history/history.ts`; this card copies the few lines rather than refactor a merged page.
- `src/routes/(app)/admin/audit/+page.svelte`: the load, `update`, scroll-to-top and search-event parts follow
  `screening/history/+page.svelte`.
  - Clear goes to the bare address, so it also drops the page size.
  - Users come from `referenceData.users()`, once when the page opens; a failure is swallowed and "Try again" does not
    ask again.
  - Export is disabled only when there are no rows held; its file name uses the page in the address. Rows are keyed by
    the entry object, as the old list without `trackBy`.
- `src/routes/(app)/admin/system/system-settings.ts`, pure: `PRESETS`, `isInvalid(draft)`, `toSettings(draft)` (each
  number through `Number`, so an emptied box is 0), `appliedMessage(rate)`, `percentLabel(rate)`, `counts(state)`, `BUILD`, `RESET_PROMPT`.
- `src/routes/(app)/admin/system/+page.svelte`: `draft` is a `$state` copy of `mockDb.settings`, bound to the fields.
  `mockDb` is a plain object, so the values it shows are a `$state` snapshot (`counts`, `seededAt`, `version`,
  `storageKb`, `theme`) taken by `refresh()`, which reads now and once more 400 ms later (after the 300 ms delayed
  save). It runs when the page opens and on every click and key release in the window; the timer is cleared on leaving.
  That gives each row of the probe table.
  - Countries start as 0; the FX row appears when its promise settles. Reset: ask, `mockDb.reset()`, `location.reload()`.
- `playwright.pages.config.ts`: list `auditSystemSpecs` (AC1's eleven titles, the two smoke and two phone rows, the outage
  test) and projects `admin-system-desktop` (`admin.spec.ts`, `resilience.spec.ts`) and `admin-system-phone`
  (`ref-mobile.spec.ts`), each with that list as its grep. `playwright.config.ts` is untouched; the redirect already runs
  there.

Size: service and types 15, helpers 90, pages 210, config 25: about 340 lines, tests excluded.

### Roadmap (tasks, also on the card)

1. Test design: config list and projects; AC1 to AC6 tests pushed failing; draft pull request linked.
2. Audit read, types and the two helpers: the rule tests of AC3 and AC4 pass.
3. Audit trail page: AC3 and the audit parts of AC1 and AC2 pass.
4. System page: AC4 and the system parts of AC1 and AC2 pass.
5. Sensitivity check, side by side again, pipeline green on the last commit, pull request ready.

### Second read of the design

No fresh reader was available: this run's brief lists no specialists, and I cannot start other agents. I read the design
again myself against the criteria, the old components, the mock back end and the probe. That is weaker than a fresh
reader, so that exit criterion is met only by this stand-in.

1. A bulk assignment is recorded with all its alert ids joined by commas, so its record link leads to an address no
   alert has. Resolved: kept, as the old page does it; AC3's rule test covers such an entry.
2. `Modal.svelte` stops clicks inside a dialog from reaching the window, so `refresh()` does not run for them. Answered:
   the only dialog here is Reset's; Cancel changes nothing and confirming reloads the page.
3. `refresh()` must run after the button's own handler, or Apply would show the old size until the second reading.
   Resolved: the listener is on the window in the bubbling phase; AC4 tests "0 KB at once" after persistence is turned off.
4. Emptied number boxes: AC4 must test that Apply stores 0 for them, not a missing value, because the field's value
   then is not a number.
5. While a new page of entries loads, the old page is still on show and Export would name it with the new page number.
   Kept: the old component does the same.
6. RISC-61's file checks read the project blocks of `playwright.pages.config.ts` by name. Resolved: the new projects are
   added as separate entries and its list is not touched.
7. Reading the stored data's length on each click copies about 1.6 MB of text. Accepted: the old page did it at every
   redraw.

### Checkpoint (Plan, waiting for the answer)

- Done: probe, design, roadmap, second read; tasks on the card. No application code changed.
- Open: one question (criteria, Build line, consequence mark).
- Next step: on the answer, record it here with the `Consequence:` line, adjust `BUILD` if item 2 is answered otherwise,
  finish Plan and go on to Test design, task 1.
- Waits on: a person's answer; no card.

### The answer (RISC-Q136, sandeep.kumar, 2026-12-22 18:56 UTC)

All three defaults accepted. So the criteria are AC1 to AC6 as written under "Proposed criteria" above; the Build line
reads "SvelteKit 3 · Svelte 5", an intended difference (Known differences 1); the card is contained.

Consequence: contained (Reset and Apply act only on the demo data and settings in the user's own browser)

### Fresh read of the design (a later session, 2026-12-23)

This run's brief lists no specialists, so no helper could be started. The reader is a new session of the card lead
that did not write the design and started with no context of it; it read the design against the criteria, both old
components, `screening/history`, `reference-data.ts`, `reference.ts` and `format.ts`. That is still not a separate
helper, so the exit criterion is met by this stand-in only. Findings:

8. The failure-rate label is `failureRate * 100 | number: '1.0-0'`, and the steps of 0.05 give values such as
   15.000000000000002. Resolved: the helper gets `percentLabel(rate)` (rounded, no decimals) and AC4's rule test checks
   every step from 0 to 0.5.
9. The counts use the `number` pipe ("2,656"). Resolved: `counts` returns the en-US grouped text; AC1 already reads
   "2,656".
10. `formatDate` has the named pattern `medium` and the tokens of 'MMM d, HH:mm' and 'MMM d, y, h:mm a'. Answered:
    nothing to add to `format.ts`.
11. Svelte's `bind:value` on a number box gives `null` when emptied, as Angular's number accessor did, so `isInvalid`
    and `toSettings` see the same values (`Number(null)` is 0). Answered; finding 4's test stands.
12. The search box's `value={filters.q}` is set again only when `filters.q` changes, as the old `[value]` binding, so
    text typed and not submitted stays after another filter change and after Clear, as the probe saw. Answered: keep
    the binding one-way, as `screening/history` has it.
13. The old `update()` navigated even to the same address, which Angular's router then ignored. Resolved: `sameSearch`
    skips it, as `screening/history` does.

No finding is left open.

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

Commit `85c90a7` (tests only, before any build), draft pull request
https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/31, linked from the card.

| Criterion | Test |
|---|---|
| AC1 | `tests/acceptance/RISC-62-AC1-audit-and-system-specs.test.mjs` (file checks); the eleven specs of `e2e/admin.spec.ts` run in the new `admin-system-desktop` project |
| AC2 | `tests/acceptance/RISC-62-AC2-smoke-phone-outage-redirect-specs.test.mjs`; the two smoke rows and the outage test in `admin-system-desktop`, the two phone rows in `admin-system-phone`, the redirect in the main config (already running) |
| AC3 | `src/acceptance/risc-62/AC3-audit-rules.spec.ts` (7, against the old lines), `AC3-audit-page.svelte.spec.ts` (14) |
| AC4 | `src/acceptance/risc-62/AC4-system-rules.spec.ts` (6, against the old lines), `AC4-system-page.svelte.spec.ts` (9) |
| AC5 | `tests/acceptance/RISC-62-AC5-reference-gates.test.mjs`; the gates are the pipeline's own steps |
| AC6 | `tests/acceptance/RISC-62-AC6-tests-unchanged.test.mjs`; the rest is the pipeline on the last commit |

`playwright.pages.config.ts` gets the list `auditSystemSpecs` and the two projects; nothing else in it changes.

How step 3 was done: no recorded outputs of the old pages exist to replay, so each assertion was read against the old
component and the probe, and the set-up and checking code of each kind ran here: the node file checks (223 of 223 pass,
the new ones included, since they check the config and the old specs), and the four unit files (36 of 36 fail, each with
"... is missing" or "timed out waiting for the first audit load" or "no counts", all "RISC-62 is not built yet").
`npm run check` and `npm run typecheck:e2e` pass. The rule tests compare with the old lines copied into the test, so
their expected values are the old component's by construction.

Pipeline on `85c90a7`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51226038536, failure at the
"Unit tests" step: 4 files failed (exactly the four RISC-62 files, 36 tests, the reasons above), 141 passed. The
acceptance step before it passed. The step stops the job, so the E2E step did not run on this commit; the eleven
admin specs and the outage test were seen failing on the placeholders in Assess's side by side.

Sensitivity check for Build (each change must make the named test fail, then be undone):

1. `recordHref` links `screening` entries too: AC3 rules "alert, case, customer, SAR and rule entries link…".
2. `updateSearch` keeps the page on a filter change: AC3 rules "a change writes the same address…" and the page test.
3. The page does not cancel the older load: AC3 page "a newer load cancels an older one…".
4. `toSettings` drops `Number()`: AC4 rules "Apply stores each number…".
5. `refresh()` runs once, without the 400 ms second reading: AC4 page "storage used reads 0 KB at once…".
6. The Build line copied from the old page: AC4 rules "the Build line is as answered…".

### Checkpoint (Test design done)

- Why: the context hook reported half of the 300k budget; Test design is finished, so the card stops at this boundary.
- Decided: tests as above; nothing in the criteria changed.
- Open: Build, tasks 2 to 5 on the card.
- Next step: Build from the design (Plan). Task 2 first: `admin.audit`, the `MockDb.state` types, `audit-trail.ts` and
  `system-settings.ts`, until the two rule files pass; then the two pages, then the sensitivity check above, a side by
  side again (`docs/cards/RISC-62-sbs/`), the pipeline green and the pull request ready.
- Waits on: no card.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

Main has not moved (`366b1a3`). Built from the design: commits `6fb18a7` (audit read, `MockDbState` types, the two
rule modules) and `1f10d92` (the two pages). Source change 482 lines, 6 files, over the programme's 400 and the
340 guessed in Plan: the two pages carry the old templates nearly line for line, so I did not cut them.

### Runs here (Node 24, Chromium), on `1f10d92`

| Check | Result |
|---|---|
| `npm run check`, `npm run typecheck:e2e` | pass |
| node acceptance and build tests | 225 of 225 |
| `npm run test:unit` | 2532 of 2533; the one failure is below |
| AC3 rules and page | 7 of 7, 14 of 14 |
| AC4 rules and page | 6 of 6, 8 of 9 |
| `npm run test:e2e`, five configs | 127, 118, 16, 19, 15, all pass (118 = 102 before + the 16 of this card) |
| new projects `admin-system-desktop`, `admin-system-phone`, rerun on clean source | 16 of 16 |

Pipeline on `1f10d92`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51238406029, failure at
"Unit tests": the same one test, 144 files pass. The E2E step did not run there; it passed here.

### The test that looks wrong (asked on the card)

`AC4-system-page.svelte.spec.ts`, "storage used reads 0 KB at once ...", fails at its line 165:
`expect(dd(c, 'Storage used')).not.toBe('0 KB')` right after opening. Its own `beforeEach` runs `mockDb.reset()`,
which deletes the stored demo data, and nothing is stored again until the next write, in the old app as in the new
(Assess: "Reset ... Nothing is stored until the next write"). So the page rightly shows 0 KB at that moment, and line
164 (`toBe(kb())`, the true size) passes. The test was never run against a built page (Test design saw it fail with
"no counts"). The stage rule is not to edit an acceptance test that looks wrong but to ask.

Proposed default: two set-up lines at the top of that test, before `open()`, so the data is stored first:
`mockDb.updateSettings({ persist: true }); mockDb.flush();`. Nothing it asserts changes. With them, an uncommitted
copy of the file passed 9 of 9 on `1f10d92` (`.prime/tmp/RISC-62/proposed-AC4-system-page.spec.ts.txt`,
`b-system-proposed.log`).

### One markup choice made for a test

"AC4 the four cards ..." reads the persist row's text as "... browser Saves ...", with a space. The old template has
no whitespace between `<strong>` and `<small>`. I put a space there: the span is a grid, so the space is not drawn,
and nothing else reads it. Recorded here, not asked: nothing a person sees changes.

### Sensitivity check (Test design's plan), each undone after

| Change | Caught by |
|---|---|
| 1. `screening` entries get a link | AC3 rules "alert, case ... link", AC3 page "each row shows the old cells" |
| 2. a filter change keeps the page | AC3 rules "a change writes the same address", AC3 page "the record type and the user ...", "the pager ..." |
| 3. the older load is not cancelled | AC3 page "a newer load cancels an older one" |
| 4. `toSettings` without `Number()` | AC4 rules "Apply stores each number", AC4 page "Apply stores numbers" |
| 5. `refresh()` without the 400 ms second reading | the proposed copy of the storage test (`expected '0 KB' to be '1,615 KB'`); the committed test fails before it gets there |
| 6. the old Build line | AC4 rules "the Build line is as answered", AC4 page "the four cards" |

Logs: `.prime/tmp/RISC-62/b-mut12.log`, `b-mut346.log`, `b-mut5.log`.

Not done yet: the side by side again (task 5), which waits on the answer only because the pipeline must be green last.

### Checkpoint (Build, waiting for the answer)

- Done: tasks 2 to 4; the sensitivity check; every test here passes except the one above.
- Open: one question, the storage test's set-up.
- Next step: on "OK", a person or the lead adds the two lines (the answer is the consent to edit the test), commit,
  rerun the side by side (`docs/cards/RISC-62-sbs/`), pipeline green, pull request ready, move to Ready for review.
  If the person says otherwise, follow it.
- Waits on: a person's answer; no card.

### The answer (RISC-Q137, sandeep.kumar, 2026-12-23 03:39 UTC), and the rest of Build

The default was declined: "Do not add the set-up lines. Change the storage test to expect what the old app shows (0 KB
after the demo data is deleted), so the card matches the old app". So line 165 of `AC4-system-page.svelte.spec.ts` now
reads `expect(dd(c, 'Storage used')).toBe('0 KB')`, with a comment naming the answer; nothing else in any test changed.
That answer is the person's consent to change this one acceptance test. Main has not moved (`366b1a3`).

Runs here on the source of `1f10d92` with that test (Node 24, Chromium); logs in `.prime/tmp/RISC-62/b2-*.log`:

| Check | Result |
|---|---|
| `npm run check` | 0 errors |
| node acceptance and build tests | 225 of 225 |
| `npm run test:unit` | 2533 of 2533, 145 files (RISC-62's four: 36 of 36) |
| Sensitivity 5 again (`refresh()` without the 400 ms reading) | the storage test fails, `expected '0 KB' to be '1,615 KB'` (its line 178), so it is now caught by the committed test; undone after |
| Side by side, the 17 reference checks (`old`, `new`, `old-phone`, `new-phone`) | 17 of 17 on each side |
| Side by side, the 16 probes of Assess and Plan (`probe-old`, `probe-new`) | every output the same, except the Build line (known difference 1, intended) |

The E2E suites were last run here on `1f10d92` (all pass, above); the source has not changed since, and the pipeline on
the final commit runs them.

Pipeline on `f174e59` (the test change), success, every step:
https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51241104703. Acceptance 223 and build output 2;
unit 2533 in 145 files; E2E 127 + 118 + 16 + 19 + 15 = 295 (279 before + this card's 16). This note is the only change
after it; the pipeline on that last commit is linked in the done comment.

Pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/31 marked ready for review. Source 482 lines,
over the programme's 400 (above); a reviewer should expect two pages that follow the old templates line for line.

### Exit criteria (Build)

- Pipeline on the latest commit passes, acceptance tests unchanged except the one line the person asked for (RISC-Q137).
- Pull request ready for review.

Pipeline on `db6518c`, success: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51242586442.

### Checkpoint (Build done, the move waits)

- Why: the move to Ready for review was refused, the stage is full (2 of 2). The done comment is posted; the card stays
  in Build, released.
- Open: only the move. Nothing else is left to do.
- Next step: when Ready for review has room, check that the pipeline on the branch's last commit is green, then move the
  card there (no new work).
- Waits on: room in Ready for review; no card.


## Verify, Verify (Tess), 2026-12-23

Source-blind: I read the criteria and the person's answers through the tracker filter, the tests, the build files and the pipeline; not the change, nor earlier sections of this file. Checked main `366b1a3` against head `c9014d8` (PR #31).

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 old audit and system e2e specs | e2e/admin.spec.ts, 11 specs in admin-system-desktop; tests/acceptance/RISC-62-AC1-*.test.mjs | [51243926427](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51243926427) | passed |
| AC2 smoke, phone, outage, redirect | resilience.spec.ts (2 smoke rows, outage), ref-mobile.spec.ts (2 phone rows), shell-navigation.spec.ts analyst redirect; RISC-62-AC2-*.test.mjs | 51243926427 | passed |
| AC3 audit page as the old one | src/acceptance/risc-62/AC3-audit-rules.spec.ts (7), AC3-audit-page.svelte.spec.ts (14) | 51243926427 | passed |
| AC4 system page as the old one | AC4-system-rules.spec.ts (6), AC4-system-page.svelte.spec.ts (9) | 51243926427 | passed |
| AC5 type check and budgets | npm run check, typecheck:e2e, RISC-11 style test, risc-15 budget spec; RISC-62-AC5-*.test.mjs | 51243926427 | passed |
| AC6 existing tests unchanged, all green | RISC-62-AC6-*.test.mjs; unit 2533/2533; every e2e run | 51243926427 | passed |

Red run: [51226038536](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51226038536) on the test commit `85c90a7`: the 4 AC3/AC4 files failed, 36 tests. After Test design one test changed, the AC4 storage check now expects 0 KB, exactly as the person answered (RISC-Q137).

Side by side (own Playwright probe, scratch only): risc-lab `cba2465` (Node 18.16.1 container) against the head build, signed in as each persona. 23 audit addresses (defaults, filters, odd and past-the-end pages, encodings, repeated keys), 13 audit interactions (filters, pager, size, search, Clear, back and forward), 3 exports, role access for 3 personas, the system page (presets, 8 latency pairs, 5 failure rates, Apply and what it stores, persistence off and reload, Reset dialog, cancel and confirm, theme, offline sources, 100% failure), phone widths. 77 records: 34 identical, the rest differ only by:
- the Build line, "Angular 15 · NgModules · RxJS 7" to "SvelteKit 3 · Svelte 5": intended, accepted (RISC-Q136 item 2);
- whitespace between adjacent elements in raw text content (Record cell ID and type, toasts, dialog): rendered text and cell width identical, no visible effect; platform (template whitespace), not a criterion's behaviour;
- the dashboard heading for investigator and analyst after the redirect: another card's page; the redirect address is the same.
Masks: the When cell text and title and ISO timestamps in the CSV (seed times are relative to now), the generated date, the KB value, the FX time. Environment axis: ar-EG with Asia/Kolkata, hi-IN with America/St_Johns, fa-IR with Pacific/Kiritimati: same output apart from the seconds of the seed times. Main against head: main shows placeholders on both pages, and 12 of the 16 AC1/AC2 e2e specs fail there.

Sensitivity (own mutants, head clone, each undone): 19 run, all killed. M00 the change undone: 36/36 card unit tests fail. Literal edits: CSV file name, rule link, quote doubling, default page size, slow preset, applied message, Reset confirm label, latency error text, Build line, Export label, empty-state text, latency check loosened (< to <=), newer load not cancelling the older, label rounding, a record type dropped: each killed by at least one AC3 or AC4 test. Built-app mutants: a 3000 px block kills both phone rows; a console error while rendering kills both smoke rows; Reset that neither resets nor reloads kills "reset discards all changes and reseeds". One literal mutant (skeleton row count) did not apply.

Gaps: none inside a criterion. The probe found no customer audit entry to click in either app; the customer link is covered by the AC3 rule and page tests.
