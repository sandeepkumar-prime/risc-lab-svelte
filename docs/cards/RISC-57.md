# RISC-57: Screening, history and watchlists

Port the reference's `screening-history.component.ts` and `watchlist.component.ts` to `src/routes/(app)/screening/history/` and `watchlists/`, today RISC-15's placeholders under RISC-56's header and tabs. Slice of RISC-1, split by a person from the screening area. Branch `card/RISC-57`.

## Assess, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

### In one paragraph

Everything the two pages need is on main: the client service (`history`, `decide`, `watchlist`), the hit list, the decision prompt and toast text, the area layout, and the shared table, pagination, modal and error components. Only the two pages are missing. Side by side, the old app passes all 10 of the old tests chosen for this area and the new app passes 3; the other 7 fail because the pages are placeholders.

Change readiness (`prime:change-readiness`, `--intent` with `--files`): **mitigate first**. Its one reason: "nothing would notice a break in risc-lab-svelte: no test imports the touched code and no load or smoke check covers its deployables". It found no codebase assessment for this repository. My reading: true of the two placeholders as unit tests go. The two smoke rows exist in `e2e/resilience.spec.ts` but no pipeline run selects them. The mitigation is this card's tests, committed failing before the build. The verdict goes to the person as an item of Plan's question.

### Where the application sits

- New app: `risc-lab-svelte`, repository root; worktree `.prime/tmp/RISC-57/work` in the programme folder, branch `card/RISC-57` from origin main `45f1cde`, pushed.
- Reference: `risc-lab` at `cba2465`, read from a fresh clone in the scratch folder (`.prime/tmp/RISC-57/reference`), because this session may not search the person's working copy.

### Baseline (before the change)

Main `45f1cde`, pipeline https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50841017543 (success): acceptance 167, build output 2, unit 2,275 in 118 files, e2e 116 (main config), 80 (pages), 16 (onboarding), 19 (alert detail), 15 (profile). **2,690 of 2,690 pass.** Read from the pipeline's log, not rerun here. Log: `.prime/tmp/RISC-57/logs/main-ci.log`.

### Commands (the new app's own)

`npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e`. Pipeline: `.github/workflows/ci.yml`. Already in `.prime/facts.md`, as are the old app's gates; nothing to add.

### Change map

- Lands in:
  - `src/routes/(app)/screening/history/+page.svelte`. State lives in the query string (`q`, `decision`, `sort`, `dir`, `page`, `pageSize`; defaults sort `at`, `desc`, 1, 20, left out of the URL). Any change but a page change returns to page 1. Search submits on Enter or the box's `search` event. Table of seven sortable columns; a row opens on click or Enter. The modal "Screening <id>" shows name, analyst, decision and the hit list. No match, Escalate and Confirm true match show only for a pending run with hits; Re-screen links to `/screening` with name and country.
  - `src/routes/(app)/screening/watchlists/+page.svelte`. State is local, not in the URL. Five source cards toggle one source; search as you type and type select; every load, the first included, waits 200 ms; default sort `name` ascending, 20 a page; chip "<total> entries" ("…" until loaded); six data columns and a Test link to `/screening`.
  - Possibly pure helpers beside each page; `playwright.pages.config.ts` (a list and a project of this card's own, since earlier cards' tests pin the existing lists).
- Behaviour easy to lose:
  - a newer load overtakes an older one on both pages (old `switchMap`);
  - a failed load hides the table and pagination and shows Try again. On the watchlist, Try again also returns to page 1;
  - on history, a query starting `SCR-` with one result opens that run by itself, again after every load. So after a decision on such a link the dialog closes and then reopens on the decided run;
  - a failed decision leaves the dialog open, with no toast;
  - a decision reloads the list with the same filters.
- Uses, on main: `src/lib/core/services/screening.ts`, `HitList.svelte`, `decisionPrompt` and `decisionToast` in `screening/screening.ts`, `confirm`, `toast`, SortHeader, Pagination, Modal, Badge, Avatar, EmptyState, ErrorState, Skeleton, the formatters. Nearest pattern: `transactions/+page.svelte`.
- Entry points: the section tabs; "View all" and the Recent screenings links on `/screening` (`?q=SCR-...`); a bookmark.
- What runs it: the static build served by `vite preview` in the pipeline, or any static host; no job or scheduler. The only write is a decision, a PATCH to the in-browser mock back end, which updates the run and adds a `SCREENING_DECISION` audit line with the rationale. On failure nothing is written.

### Side by side

The 10 old tests that touch this area, run from this branch's `e2e/` against both apps on this machine (Chromium, 1440x900, en-US, UTC, no retries): the old app from the clone at `cba2465` with `ng serve`, the new one from this branch's build at `45f1cde`.

| Old test | Old app | New app |
|---|---|---|
| "Screening history" (4) | 4 pass | 4 fail |
| "Watchlists" (3) | 3 pass | 3 fail |
| Smoke `/screening/history`, `/screening/watchlists` | 2 pass | 2 pass (heading comes from RISC-56's layout) |
| Transactions "details link to screening the counterparty" | pass | pass (since RISC-54 and RISC-56) |

Input count 10, differences 7, one group: the page is a placeholder. Example: "lists seeded runs and filters by decision" finds no "1–20 of 25" label. The three spec files are byte-identical to the reference's (blob hashes equal). Compared: each test's own assertions, nothing masked; this is not a sweep of page text. The last three rows pass but no pipeline run selects them. Config `.prime/tmp/RISC-57/sbs/sbs-risc57.config.mjs`, logs `logs/sbs-old.log` and `logs/sbs-new.log` (scratch, not committed). The old app has no phone-layout test for these two pages.

### Other repositories

`risc-lab` is the reference, read above. No other repository is in the programme.

### Size (`prime:slicing`)

One card, the person's own split; no separate card proposed.

- Independent: RISC-56, which it waited on, is Done.
- Negotiable: the shape of the pages is open.
- Valuable: a person can look up past screenings, decide a pending one, and browse the lists.
- Estimable: RISC-53 and RISC-56 are the same shape.
- Small: 307 reference lines in the two components (the card says about 250), by estimate 300 to 450 lines new.
- Testable: seven old tests fail today and must pass.

The $40 budget should cover it; RISC-56 ported about the same number of lines. No raise asked.

### Decisions for Plan (each with my proposed default)

1. Criteria: Plan proposes them. They should cover the seven old tests, the three unselected rows (two smoke, one transactions), the behaviours listed above as easy to lose, the reference gates (`npm run check`, style budget; lint and coverage: none in the old app), and existing tests unchanged with the pipeline green.
2. The "mitigate first" verdict. Default: go on, with this card's tests committed failing before the build.
3. Consequence. Default: contained.

### Checkpoint (Assess done)

- Learned: the sections above. The build needs only the two pages and their tests.
- Decisions (SA-3): local runs with this machine's Node, ports 4357 and 4358, so 4317 stays free; the reference read from a scratch clone.
- Open: the three decisions for Plan. No question has been asked yet, and nothing is built.
- Next step: Plan. Ask one question with the three items above, then write the design, roadmap and `Consequence:` line after the answer.
- Stopped because the lead's context passed half its budget. The card is released in Ready to plan.
- Waits on: no card.

## Plan, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

Standing answers read (`.prime/answers.yaml` SA-1 to SA-4; Relay: none). SA-2 covers the existing tests. Nothing covers the criteria, the readiness verdict or the consequence mark, so they are one question with three items.

### Known differences

None proposed. I read both old components and the shared pieces on main again and found no behaviour the new pages should change. Two old behaviours that may look like faults are kept: a run opened from a `?q=SCR-...` link opens again after its decision reloads the list, and Try again on the watchlist returns to page 1. If the build meets a difference, it is written here and goes to the person.

Not compared, because the old app has no test for it: the phone layout of the two pages.

### Proposed criteria (the default of the question)

- AC1 The old app's four "Screening history" and three "Watchlists" end-to-end tests (`e2e/screening.spec.ts`, unchanged) pass on the new app in the pipeline.
- AC2 The old app's smoke rows for `/screening/history` and `/screening/watchlists` (`resilience.spec.ts`) and its transactions test "details link to screening the counterparty" (`transactions.spec.ts`) pass unchanged in the pipeline.
- AC3 Screening history behaves as the old page: search, decision filter, sort and page live in the URL with the old defaults left out, and any change but a page change returns to page 1; a click or Enter on a row opens its run; a link with `?q=SCR-...` that finds one run opens it, again after each load; the three decisions show only for a pending run with matches; Re-screen carries the name and country.
- AC4 A decision on the history page sends the run, the decision and the rationale, then shows "Decision recorded", closes the run and reloads the list with the same filters; a cancelled prompt sends nothing; a failed decision leaves the run open with no "Decision recorded" message.
- AC5 Watchlists behaves as the old page: the five source cards each switch one source on and off; search, type, sort and page size return to page 1; changes within 200 ms make one request; the entry count shows "…" until loaded; Test opens the search with the name and country. Its state is not in the URL.
- AC6 On both pages a newer load wins over an older one that answers late, and a failed load shows its message with Try again in place of the table.
- AC7 Reference gates: `npm run check` (strict TypeScript) and the component style budget (4 kB, `tests/build/RISC-11-AC7-component-styles.test.mjs`) pass. Lint and coverage threshold: not carried over, the old app has none.
- AC8 The existing tests are unchanged and pass (SA-2), and the new tests pass, in the pipeline on the final commit.

Readiness verdict (item 2): "mitigate first", because no test covers the two placeholder pages. Proposed: go on, with this card's tests committed failing before the build as the mitigation.

Consequence (proposed, item 3): contained, two pages over the in-browser mock back end; the only write is a decision, which stays in the browser.

### Draft design (not final until the answer; not yet read fresh)

- `history/+page.svelte`: the transaction list's load pattern (RISC-53): filters derived from the URL, an effect that loads on a change of the query string or a retry and drops an overtaken answer, `untrack` round the request, `goto(..., { reset: false })`. Derive from `page.url.search` as a string, so that navigating to the same URL does not load again (the old router ignored it). Modal `size="lg"`, `HitList`, `decisionPrompt` and `decisionToast` from RISC-56.
- `history/history.ts`: pure `parse` and `updateSearch` with the old defaults (`at`, `desc`, 1, 20).
- `watchlists/+page.svelte`: local query state, one 200 ms timer in front of every load, the first included. An older request still in flight is dropped only when the next one starts, not when the timer does, as `debounceTime` before `switchMap` did. The timer is cleared on leaving the page.
- Both keep their present titles ("Screening history · RiskGuard", "Watchlists · RiskGuard"; RISC-15's routes test) and add no `<style>`.
- `playwright.pages.config.ts`: a list and a desktop project of this card's own, since earlier cards' tests pin the existing lists.

### Checkpoint (Plan)

- Learned: nothing on main is missing for the two pages; no known difference.
- Open: the Plan question (criteria, readiness verdict, consequence).
- Next step, on the answer: record it here with the `Consequence:` line, finish the design, write the roadmap and add its tasks to the card, have the design read fresh, then move to Ready for test design.
- Waits on: no card.

### Answer (RISC-Q118, sandeep.kumar, 2026-12-22)

All three defaults accepted: AC1 to AC8 above are the person's, as written; go on after "mitigate first", with this card's tests committed failing before the build; the consequence mark is contained. Recorded here only; the card's description is the person's and is not edited.

Consequence: contained (two pages over the in-browser mock back end; the only write is a decision, which stays in the browser)

### Design (replaces the draft above)

- `src/lib/core/services/screening.ts`: `history` and `watchlist` take an optional `signal`, passed on as `customers.list` does (`signal ? { signal } : undefined`), so RISC-56's calls are unchanged.
- `src/routes/(app)/screening/history/history.ts`, pure:
  - `HistoryFilters` and `DEFAULTS` (`q` and `decision` empty, `at`, `desc`, 1, 20);
  - `parse(params)`: `dir` is `asc` only for `asc`; `page` and `pageSize` are `Number(v) || default`;
  - `updateSearch(filters, patch)`: page 1, then the patch; defaults left out; keys in the old order; Angular's query encoding;
  - `sameSearch(a, b)`: compares two query strings as `URLSearchParams` text;
  - `opensRun(filters, result)`: the single run of a `SCR-` query, else null;
  - `canDecide(run)`: pending with matches;
  - `rescreenHref(run)`: `/screening?name=...`, with `&country=` only when the run has a country.
- `src/routes/(app)/screening/history/+page.svelte`: the old template on the shared components.
  - Load: the filters derive from the query string's text, so a navigation to the same address does not load again. One `$effect` on that text and a `refresh` count sets `loading`, clears `error`, starts the request under `untrack` with an `AbortController`, and ignores the answer if aborted. Its cleanup aborts, as the old `switchMap` and `takeUntil` did.
  - Navigation: `goto(..., { reset: false })`, as the transaction list. A change made while one is in flight builds on it. Nothing is navigated when `sameSearch` says the address would not change.
  - Search: on form submit and on the box's `search` event. Rows open on click or Enter without a modifier.
  - Dialog: `Modal size="lg"`, title `Screening <id>`, the three facts and `HitList`; the footer is the three decisions under `canDecide`, and Re-screen.
  - `decide`: keep the run, `confirm.ask(decisionPrompt(...))`, `screening.decide(id, decision, comment)`. On success: toast (`decisionToast`), close, `refresh++`. On cancel or failure: nothing more; the request layer already shows "Action failed". No busy state, as the old page had none.
- `src/routes/(app)/screening/watchlists/+page.svelte`: the old template, local `$state` only.
  - `set(patch)`: page 1 unless the patch has a page; the query changes at once (active card, page label), then one 200 ms timer restarts. The first load waits the same 200 ms.
  - When the timer fires: abort the previous request, set `loading`, clear `error`, send. So the old answer still counts, and an error stays on screen, until then.
  - Leaving the page stops neither the timer nor the request, because the old page had no `takeUntil`.
  - Dates through `formatDate` (`y`, `MMM y`); Test links to `/screening?name=...&country=...`; the count is unformatted, as the old template's.
- Both pages keep their titles ("Screening history · RiskGuard", "Watchlists · RiskGuard") and have no `<style>`.
- `playwright.pages.config.ts`: a list `screeningListSpecs` (the seven titles of AC1, the two smoke rows and the transactions row of AC2) and one project, `screening-lists-desktop`, over `screening.spec.ts`, `resilience.spec.ts` and `transactions.spec.ts`, with that list as its grep. The old app has no phone row for these pages.

Size, by estimate: about 330 lines without tests.

### Roadmap (tasks, also on the card)

1. Test design: the config list and project; `tests/acceptance/RISC-57-AC1`, `AC2`, `AC7`, `AC8`; unit and page tests in `src/acceptance/risc-57/` for AC3 to AC6; committed and pushed failing; draft pull request.
2. Service signal and `history.ts`, until their unit tests pass.
3. The history page with its dialog and decisions.
4. The watchlists page.
5. Sensitivity check, side-by-side rerun of the ten old tests, pipeline green on the last commit, pull request ready.

### Read of the design

**No fresh reader was available**: this lead cannot start other agents, so the exit criterion "a helper with fresh context read the design" is not met. In its place, this lead, which did not write the draft, read it against both old components, the shared code on main and AC1 to AC8. Findings, all resolved in the design above:

1. The draft only ignored an overtaken answer; the old pages cancelled the request, which the app-wide loading indicator shows. Now cancelled through `signal`, as the customer, alert and case lists do.
2. The draft cleared the watchlist timer on leaving; the old page did not. Now left running, so there is no difference to ask about.
3. Enter in the search box fires both the form's submit and the box's `search` event, so the page would navigate twice to one address. Angular ignores the second; the design now does too. Whether SvelteKit adds a second history entry was not tried: the build's test should press Enter once, then Back.
4. The draft did not say what Re-screen sends for a run without a country. Angular leaves an undefined parameter out; so does `rescreenHref`.
5. The old page has no busy state on the three decisions. The search page has one; it must not be copied here.

### Checkpoint (Plan done)

- Learned: main is still `45f1cde`, so the baseline holds. Existing config tests pin earlier lists only (read by search, not run with the new project).
- Decisions (SA-3): the ones in the design; no known difference.
- Open: nothing for a person. Nothing is built and no test is written.
- Next step: Test design, task 1. Patterns to copy: `tests/acceptance/RISC-56-*.test.mjs`; `src/acceptance/risc-53/AC1-page-states.svelte.spec.ts` (answers settled by hand) for AC6; `src/acceptance/risc-56/AC4-page-requests.svelte.spec.ts` for AC4. Page tests need a `page-url.svelte.ts` of their own, and a `goto` stand-in that sets `page.url`.
- Stopped because the lead's context passed half its budget. The card is released in Ready for test design.
- Waits on: no card.

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

Tests committed as `198e628`, on their own, before any build. Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/27, linked from the card.

| Criterion | Test | Where it runs |
|---|---|---|
| AC1 | `tests/acceptance/RISC-57-AC1-history-watchlist-specs.test.mjs` (4): `screening.spec.ts` is the reference's by blob hash; the new project `screening-lists-desktop` selects its seven specs, and no other list does | Acceptance step; the seven specs in the E2E step |
| AC2 | `tests/acceptance/RISC-57-AC2-smoke-screening-link-specs.test.mjs` (3): the same for the two smoke rows and the transactions row | Acceptance step; the three rows in the E2E step |
| AC3 | `src/acceptance/risc-57/AC3-history-rules.spec.ts` (6, the rules against the old lines), `AC3-history-page.svelte.spec.ts` (11, the page in Chromium), `e2e/risc-57-history-search.spec.ts` (1, one Enter then one Back in the real router) | Unit and E2E steps |
| AC4 | `src/acceptance/risc-57/AC4-history-decision.svelte.spec.ts` (6): the three decisions, cancel, failure, the `SCR-` link after a decision | Unit step |
| AC5 | `src/acceptance/risc-57/AC5-watchlists-page.svelte.spec.ts` (7): the 200 ms on a fake clock | Unit step |
| AC6 | `src/acceptance/risc-57/AC6-load-states.svelte.spec.ts` (8, four for each page) | Unit step |
| AC7 | `tests/acceptance/RISC-57-AC7-reference-gates.test.mjs` (3) | Acceptance step; the gates are the Check and Build output steps |
| AC8 | `tests/acceptance/RISC-57-AC8-tests-unchanged.test.mjs` (2) | Acceptance step; the rest is the whole pipeline on the final commit |

`harness.ts` and `page-url.svelte.ts` beside the unit tests are their shared stubs.

### Red run

https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50949881437 on `198e628`: every step passes up to Unit tests, which fails with this card's 38 tests; the other 2,275 pass. Why they fail, read from the log:

- 6: `history.ts` is missing;
- 30: no first load is ever sent (the placeholder page);
- 2 (AC5): the entry count is not there, and no request is sent at 200 ms.

The E2E step is skipped once Unit fails, so the pipeline has not shown the eleven e2e rows. For the ten old ones, Assess's side by side stands (seven fail on the placeholders, three pass); the new Back test has not been run against the placeholder. AC1, AC2, AC7 and AC8's file checks pass already: they pin the set-up, not the missing pages.

### Each test can pass

After the tests were committed I wrote a throwaway version of the two pages in a separate checkout and ran the tests there, on this machine:

- `npm run check`: 0 errors;
- this card's 38 unit tests and RISC-56's 17: 55 of 55 pass (not the whole unit suite);
- `npm run test:e2e`: 117, 90, 16, 19 and 15 pass, this card's eleven rows among them.

No test was changed after that. **The build has therefore been drafted**, though nothing of it is on the branch. It is kept as `.prime/tmp/RISC-57/draft.patch` (scratch, not committed; the checkout is removed). The tests were written from the old components first, by the same agent that wrote the draft, so its passing says the tests can pass, not that they are strict: the sensitivity check below is for that.

### Sensitivity check for Build

In a copy, one at a time; the named test must fail:

1. history: drop the `aborted` check on success (AC6 history, newer load wins);
2. watchlists: the same (AC6 watchlists);
3. history: drop `sameSearch` in `update` (AC3 Enter navigates once);
4. history: open the `SCR-` run on the first load only (AC3 link, AC4 link);
5. history: close the run when a decision fails (AC4 failed decision);
6. history: drop the refresh after a decision (AC4, three decisions);
7. watchlists: load without the wait, or without restarting it (AC5 200 ms);
8. watchlists: keep the page on a search (AC5 back to page 1);
9. `canDecide`: ignore `hitCount` (AC3 decisions).

### Gaps

- Not tested: that leaving the watchlists page stops neither its timer nor its request (design), and the phone layout (the old app has no test for it).
- "Action failed" after a failed decision comes from the request layer (RISC-11's tests); AC4 stubs below it and checks only that "Decision recorded" does not show.

### Checkpoint (Test design done)

- Learned: the design holds as written; the draft needed no change to it.
- Decisions (SA-3): one shared harness that stubs `api.get`, so the request's address and its cancel signal are both checked.
- Open: nothing for a person. Tasks 2 to 5.
- Next step: Build. Review `draft.patch` against the design and the old components, do not take it as proven, then apply it with `git apply` (skip the diffstat at its top) in task-sized commits. Then the sensitivity check, the side-by-side rerun (`sbs/sbs-risc57.config.mjs`) and a green pipeline.
- Running things: `npm --prefix <worktree> run <script>`; stop any `vite preview` of the same checkout before `test:e2e`, which refuses to start beside it. After `node --test tests/acceptance`, check `git rev-parse --is-shallow-repository` in the code repository: it read `true` after this stage's run, and `git fetch --unshallow` put it right.
- Stopped because the lead's context passed half its budget. The card is released in Ready to build.
- Waits on: no card.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

Built from the scratch draft after reading it line by line against both old components and the design. One change to it: the service passes `signal` the way the customer, alert and case lists do. Commits: `33e9b56` (service signal, `history.ts`), `a16979c` (history page), `9aab6a2` (watchlists page), `1755515` (two added tests). 436 lines added to source, against Plan's estimate of about 330.

### Exit criteria

- Pipeline: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50953131674 on `9aab6a2`, the last commit that changes source: every step passes. Later commits add tests and this file only; the run on the final commit is linked in the done comment and the pull request, because this file cannot name its own commit's run.
- Acceptance tests unchanged since `198e628`: no file from that commit is edited. No existing test is changed (SA-2; AC8's check compares with main).
- No test of this card runs outside the pipeline.

### Criteria

The tests are those in Test design's table; all run in the pipeline. AC4 gains `src/acceptance/risc-57/AC4-run-stays-open.svelte.spec.ts` (2 tests), for the finding below.

### Sensitivity check

`prime-sensitivity`, each mutant in its own copy, this machine. The planned nine (ten mutants, 7 having two forms) and three more.

| Mutant | Result |
|---|---|
| 1, 2 an overtaken answer is used (history, watchlists) | killed |
| 3 navigate to the same address | killed |
| 4 open the `SCR-` run on the first load only | killed |
| 5 close the run when a decision fails | **survived** the committed tests, killed by the added one |
| 6 no reload after a decision | killed |
| 7a no 200 ms wait, 7b wait not restarted | killed |
| 8 a watchlist search keeps the page | killed |
| 9 decisions offered without matches | killed |
| 10 watchlist Try again keeps the page (extra) | killed |
| 11 history load not cancelled (extra) | killed |
| 12 close the run when the prompt is cancelled (extra) | killed by the added test; not run against the committed tests alone |

Why 5 survived: the dialog fades out on closing, and `AC4-history-decision` looks about 30 ms after the failure, when a closing dialog is still in the page. The committed test was left as it is; the added file looks again after 600 ms. The page itself was right.

A first run of the whole set proved nothing (the copies had no `node_modules`, so the baseline was red) and was discarded.

### Side by side

Old app: the clone at `cba2465` under `ng serve`. New app: the build of `1755515` under `vite preview`. This machine, Chromium, 1440x900, en-US, UTC, no retries.

- The ten old tests of Assess: 10 of 10 pass on the old app and 10 of 10 on the new one (Assess: 3 on the new one).
- A sweep of 91 states: 34 of the history list (each decision, sort and direction, pages, page sizes, searches, malformed values, changes made by hand), 25 run dialogs, 32 of the watchlists page (each source, type and sort, searches, pages 1 to 9).

**Compared**, in each state: the visible text of the main area or dialog, the address, every link's text and target, the headers' classes and sort state, every button's text and whether it is disabled. Differences: none in text, address, links or headers. In 56 states the raw text of some buttons (source cards, match rows) differs only in white space between child elements; both sides show the same visible text.

**Not compared**: white space (runs of it were folded to one space, and dropped for the 56 button differences); pixels and colours; error and loading states (AC6's tests cover them on the new app only); the phone layout, for which the old app has no test; what happens on leaving the watchlists page during its wait.

**Known differences**: none.

Scripts and logs are scratch, not committed: `sens.py`, `sens/`, `sbs/sweep.spec.ts`, `sbs/run.py`, `logs/b-*.log` in `.prime/tmp/RISC-57`.

### Decisions (SA-3)

- The gap in AC4's test was closed with a new file and not by editing the committed one.
- The Test link on the watchlists page reuses `rescreenHref`, since both old links carried the same two parameters.

## Build after review, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

The blind reviewer sent the card back: two behaviours of the history page had no test. Both have one now. Measuring the first on the running old app also showed a real difference, which is fixed.

### Findings

| Finding | What was done |
|---|---|
| Dropping `reset: false` loses the focus and nothing fails | `e2e/risc-57-history-focus.spec.ts` (3 tests, real router, main config's desktop project) |
| Dropping `?? selected` closes a run opened during a load and nothing fails | `src/acceptance/risc-57/AC3-run-opened-while-loading.svelte.spec.ts` (1 test) |

**One part of the finding was wrong, and so was the page.** The finding, and a comment in the page, said the old router kept focus *and scroll*. It kept the focus, but the old app sets `scrollPositionRestoration: 'top'` (`app-routing.module.ts`), so every navigation ends at the top. Measured on both running apps, window 1440x700, decision, search, sort, next page and page size: the old app goes to 0 in all five and keeps the focus; the new page kept the scroll in all five. The sweep of 91 states in Build did not compare scroll or focus, and its "Not compared" list did not say so.

Fix: the page scrolls to the top on every change of the query and on arrival. Measured again: the same scroll and focus as the old app in all five, and on Back.

### Order and proof

- Tests first: `33fbb64`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50972836729: the two scroll tests fail, 117 other end-to-end tests of that step pass. The run-stays-open test passes there, because the page already did it; mutant 13 is its proof.
- The third test (Back from another page) was added after the fix, so it was never red in the pipeline; mutant 16 is its proof.
- The specs in `risc-57-history-focus` pass on the old app too. The ten old tests pass on both apps with the fix.
- No test from an earlier commit is edited, except this section's own new spec while it was being written.
- The pipeline run on the final commit is linked in the done comment.

### Sensitivity check

| Mutant | Result |
|---|---|
| 13 a load's answer closes the open run (the reviewer's) | killed |
| 14 `reset: false` dropped (the reviewer's) | killed |
| 15 no scroll to the top | killed |
| 16 scroll without waiting for SvelteKit's own restore | **survived** twice, then killed: Back between filters restores nothing, and in a tall window the skeleton is too short to scroll. The test now uses a 400 px high window |

The earlier mutants were not rerun; their lines are unchanged.

### Side by side, corrected

- **Compared**, added to Build's list: window scroll and focused element after the five kinds of query change, and scroll after Back, on the history page.
- **Not compared**, added: scroll and focus on the watchlists page and in the run dialog.
- **Known differences**: none on the history page. On Back from another page, SvelteKit restores the remembered scroll where the old app went to the top. That is the shell's behaviour on every page, the watchlists page included; it was not measured there.

### Outside this card

The same scroll difference was measured on four merged lists: customers, alerts, cases and transactions. Next page and Back go to the top in the old app and not in the new one. Raised as a risk on the card; those pages are not touched here.

Scripts and logs are scratch: `sens2.py`, `sbs/focus.mjs`, `sbs/back.mjs`, `logs/c-*.log`.

## Build after the second review, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

The blind reviewer sent the card back once more: Back to the watchlists page did not land at the top. The finding is right, and reproduced exactly (269 on a 412x839 window). The section above had named this difference and left it as "the shell's behaviour, not measured there"; it is behaviour AC5's page keeps, so it belonged to this card.

### Finding

| Finding | What was done |
|---|---|
| Back to the watchlists page lands where SvelteKit remembers, the old app at the top | The page scrolls to the top once on arrival (`34b4904`); `e2e/risc-57-watchlists-back.spec.ts` (2 tests: leaving by Alerts in a 1440x400 window, by a row's Test link in a 412x839 one) |

### Order and proof

- Test first: `5733827`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50979457378: the two new tests fail, on the retry too, and the other 120 of that step pass. Unit and the steps before it pass.
- With the fix, on this machine: this card's six own browser tests pass on the old app and on the new one, and so do the ten old tests. `npm run check`: 0 errors.
- No test from an earlier commit is edited.
- The pipeline run on the final commit is linked in the done comment.
- A first run after the fix failed 16 of 16 on the new app: rebuilding had stopped its preview server (connection refused). It was restarted and both sets rerun; logs `d-back-green-new`, `d-sbs-new`.

### Sensitivity check

| Mutant | Result |
|---|---|
| 17 watchlists: no scroll to the top | killed |
| 18 watchlists: scroll without waiting for SvelteKit's own restore | killed |

The earlier mutants were not rerun; their lines are unchanged.

### Side by side, corrected

- **Compared**, added: on the watchlists page, scroll after Back in the two windows above; scroll and focused element after five changes made on the page (next page, source card, type, sort, search) in the same two windows. Both apps keep the scroll and the focus in all ten: those changes are not navigations.
- **Not compared**, still: scroll and focus in the run dialog; the phone layout beyond this scroll check; the other items of Build's list.
- **Known differences**: none on either page. The other merged pages remain as the two risk notes on the card describe.

Scripts and logs are scratch: `sens3.py`, `sbs/watch.mjs`, `logs/d-*.log`.

## Build after the third review, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

The blind reviewer sent the card back a third time: two guards of the history page had no test. Both findings are right. The page behaved correctly, so this round changes tests only, no source.

### Findings

| Finding | What was done |
|---|---|
| Without the `pendingSearch` reset, Pending, Back, Pending again does nothing, and no test fails | `AC3-history-guards.svelte.spec.ts` (unit) and `e2e/risc-57-history-guards.spec.ts` (real router) |
| With only the Ctrl check, Shift, Alt or Meta with Enter opens a row, and no test fails | The same two files: one unit test for each of the four modifiers, and one browser test with real keys |

I then looked through the page for other guards without a direct test, and added two unit tests: a navigation that ends does not discard the change of a later one still in flight, and a navigation to the address already shown does not load again. Whether these two were already caught by the earlier tests was not checked.

### Proof

- Tests added: 7 unit, 2 browser. The page was already right, so they were never red on the branch; the mutants below are their proof.
- This machine: the card's 48 unit tests pass; the main config's desktop project passes (114); `npm run check` and `npm run typecheck:e2e`: 0 errors.
- The card's eight own browser tests pass on the old app (`cba2465`) and on the new one, the two new ones included.
- No test from an earlier commit is edited. The pipeline run on the final commit is linked in the done comment.

### Sensitivity check

Each mutant in its own copy, with the unmodified copy green first. All ten killed.

| Mutant (history page) | Killed by |
|---|---|
| 19 `pendingSearch` never reset (the reviewer's) | the unit test, and separately the browser test |
| 20a to 20d the Shift, Alt, Meta or Ctrl check dropped, one at a time | that modifier's unit test |
| 20e only the Ctrl check kept (the reviewer's) | the browser test |
| 21 `pendingSearch` reset by any navigation that ends | the in-flight unit test |
| 22 a change ignores the navigation in flight | the in-flight unit test |
| 23 filters follow the URL object, not its text | the same-address unit test |

The earlier mutants were not rerun; no source line changed.

### Side by side, corrected

- **Compared**, added: Pending, Back, Pending again; Enter on a row with each modifier and without.
- **Not compared**, added: a second change made while the first navigation is still in flight. The new page builds on the first change (Design); this was not run on the old app.
- **Known differences**: none found.

Main has moved on since this branch started (RISC-52 merged). The pull request has no conflict; the branch is not updated here.

Scripts and logs are scratch: `sens4.py`, `sens/19*` to `sens/23*`, `logs/e-*.log`.

## Build after the fourth review, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

The blind reviewer sent the card back a fourth time: seven kinds of kept behaviour could break unnoticed. All seven findings are right. The pages behaved correctly, so this round changes tests only, no source. Because four reviews in a row found untested lines, I also broke both pages and `history.ts` mechanically, line by line, instead of testing only what was named.

### Findings

Expected values are written from the old templates. Unit tests are in `AC3-history-list.svelte.spec.ts` and `AC5-watchlists-list.svelte.spec.ts` (24 tests, with `markup.ts` as their helper).

| Finding | Test |
|---|---|
| Sort keys, history and watchlists | One unit test for each of the 12 sortable columns: descending, ascending, the request, the marked header, and on history the address |
| When shows the raw timestamp | Unit: "5m ago", "3h ago", "2d ago" |
| `hide-sm` and `hide-md` dropped | Unit: the classes of every header and cell. Browser: `e2e/risc-57-columns.spec.ts` (2 tests), the columns in view at 1440, 900 and 412 px |
| The flag dropped (watchlists) | Unit: flag and country |
| `pageSize` fixed at 20 (watchlists) | Unit: summary and page count at 20 and 50 a page |
| `loading` alone shows the skeleton on every reload | Unit, both pages: old rows stay, dimmed, no skeleton |

Also added: exact titles, toolbar, cards, icons, buttons and empty states, and the skeleton on Try again after a failed first load.

### Proof

- The tests passed as soon as they were written, so they were never red on the branch; the mutants below are their proof.
- This machine: the card's 72 unit tests pass; `npm run check` and `npm run typecheck:e2e`: 0 errors.
- The card's ten own browser tests pass on the old app (`cba2465`) and on the new one, and so do the ten old tests.
- No test from an earlier round is edited. The pipeline run on the final commit is linked in the done comment.

### Sensitivity check

**The reviewer's breaks**, one at a time against the final unit tests: 22 mutants covering all seven findings, ten of them dropped column classes; all killed. The browser test also fails when a column class is dropped (one tried on each page).

**The sweep**: 527 generated mutants (operators, numbers, strings, deleted statements, classes, attributes, texts, bindings, conditions) against the card's unit tests. 475 killed, 47 survived, 5 ran no test to a verdict.

| Not killed in the sweep | What it is |
|---|---|
| 3 survivors | Extra letters in an empty state's text. The tests now compare the exact text; rerun, killed |
| 4 survivors | Focus and scroll, which the unit tests stub. Run against the card's browser tests: killed |
| 22 survivors | Type declarations only; nothing changes at run time |
| 18 survivors | Judged, by reading, to change nothing a person can see: a first value overwritten at once, a guard whose case cannot arise, a sideways scroll of 1 px on a page that does not scroll sideways, text in a dialog that is already closing |
| 5 without a verdict | 2 crashed the test browser and were rerun: killed. 2 let the search form reload the page, which breaks the test run. 1 does not compile |

The sweep covers these three files only, not the shared components they use, and only the kinds of change listed.

### Side by side, corrected

- **Compared**, added: the columns in view on both lists at the three widths.
- **Not compared**, still: pixels and colours; the rest of the phone layout.
- **Known differences**: none found.

Scripts and logs are scratch: `sweep5.py`, `sweep5.jsonl`, `final5.py`, `logs/f-*`.

## Build after the fifth review, the card lead (ripley, lead-sandeep.kumar), 2026-12-22

The blind reviewer sent the card back a fifth time: with the Enter check dropped, any key on a focused row of the history page opens the run, and no test fails. The finding is right. The page behaved correctly, so this round changes tests only, no source.

**Why the last sweep missed it**: it swapped `&&` for `||` and `===` for `!==`, but never dropped one part of a condition. The second sweep below makes that kind of break, and others the first did not.

### Tests added

| What | Test |
|---|---|
| Tab, Space, a letter, Arrow down and Escape on a row open nothing; Enter does (the finding) | `AC3-history-other-keys.svelte.spec.ts` (5 unit), `e2e/risc-57-history-keys.spec.ts` (1 browser, real keys; Tab also moves to the next row) |
| A top score above 95 is red, like 95 (found by the sweep) | `AC3-history-edges.svelte.spec.ts` (1 unit) |
| `@ : $ , ;` stay unencoded in the address each time they occur, not only the first (found by the sweep) | The same file (5 unit) |

### Proof

- The tests passed as soon as they were written, so they were never red on the branch; the mutants below are their proof.
- This machine: `npm run check` and `npm run typecheck:e2e`: 0 errors. The card's eleven own browser tests pass on the old app (`cba2465`) and on the new one, the new one included. The ten old tests were not rerun against the old app this round.
- All unit tests: the first full run had 1 failure in 2,358, a click timeout in the onboarding wizard's `page-submit.svelte.spec.ts` ("Onboard another"), which this card does not touch. That file then passed alone, and a second full run passed 2,358 of 2,358. The cause was not looked into.
- No test from an earlier round is edited. The pipeline run on the final commit is linked in the done comment.

### Sensitivity check

**The second sweep**: 156 generated mutants of the same three files, against the card's unit tests with the five key tests in: each part of a condition dropped, each branch of a choice, whole conditions, relaxed comparisons, emptied handlers, dropped object fields, weakened patterns. 131 killed, 22 survived, 3 ran no test to a verdict.

| Not killed in the sweep | What it is |
|---|---|
| 6 survivors | Real gaps: the score above 95, and the five repeated characters. Tests added; rerun, killed |
| 3 survivors | Scroll and focus, which the unit tests stub. Run against the card's browser tests: killed |
| 13 survivors | Judged, by reading, to change nothing a person can see: guards whose case cannot arise (3), clean-up of a timer or listener as the page goes away (3), upper or lower case of an encoding that is always upper case (3), empty first filters left out (3), a page number that is set anyway (1) |
| 3 without a verdict | 2 do not compile. 1 lets the search form reload the page, which breaks the test run |

**The final tests**, rerun one break at a time: the reviewer's break fails 4 unit tests, and separately the browser test; the score and character breaks (7) and the scroll and focus breaks (3) are all killed. Of the five keys, Escape alone does not catch the reviewer's break in the unit test, probably because the dialog it opens closes again on the same key.

Both sweeps make only the kinds of change listed, in these three files; they do not show that no other gap exists.

### Side by side, corrected

- **Compared**, added: Space, a letter, Arrow down, Escape and Tab on a focused row.
- **Known differences**: none found.

Scripts and logs are scratch: `sweep6.py`, `sweep6.jsonl`, `final6.py`, `e2e6.py`, `logs/g-*`.

## Verify, Verify (Tess), 2026-12-22

Verdict: every criterion holds. Checked main `edc88bd`, head `04c3912`; the old app is risc-lab `cba2465`. One verifier, as the person chose. I did not read the change, or this file above this section.

**Limit of this check.** The wording of AC1 to AC8 is only in this file's Plan section, which a verifier may not read. I took the criteria from the person's answer on the tracker (the ten old tests, the old behaviour of both pages, the type and style checks, existing tests unchanged; no difference proposed), from the test names, and from the old app itself.

Pipeline on the head: [run 51032236231](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51032236231), green. It tested the head merged into main `edc88bd`. Red run, tests before the build: [run 50949881437](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50949881437) on `198e628`: 38 unit tests of AC3 to AC6 failed; the e2e step was skipped, so AC1 and AC2 have no red pipeline run (my undo mutants show them failing instead).

| Criterion | Test | Result in run 51032236231 |
|---|---|---|
| AC1 seven old specs | `e2e/screening.spec.ts` in `screening-lists-desktop`; `RISC-57-AC1` | passed, 7 of 7 |
| AC2 three old specs | two smoke rows, "details link to screening the counterparty"; `RISC-57-AC2` | passed, 3 of 3 |
| AC3 history page | `AC3-*` unit files; `e2e/risc-57-history-*`, `risc-57-columns` | passed |
| AC4 decision | `AC4-history-decision`, `AC4-run-stays-open` | passed |
| AC5 watchlists page | `AC5-*` unit files; `e2e/risc-57-watchlists-back`, `risc-57-columns` | passed |
| AC6 load states | `AC6-load-states` | passed |
| AC7 type and style checks | `RISC-57-AC7`; steps Check and Build output | passed |
| AC8 existing tests unchanged | `RISC-57-AC8`; whole run (2468 unit tests; e2e 127, 95, 16, 19, 15) | passed |

**Side by side**, production builds in Chromium, old app against head. 85 scenarios in the default environment (en-US, UTC, 1440 px) and 17 in each of three more (ar-EG in Tokyo; de-DE in New York at 900 px; a 412 px phone window): 527 page states. Inputs: 52 history addresses (valid, malformed, out of range), 13 searches with special characters, every filter, sort header and page size, all nine watchlist pages, each history run opened, the three decisions (cancelled, failed, recorded, reloaded), failed and slow loads, Back, Forward and reload. Compared: address, title, scroll, history length, focus, visible text, and each visible element's classes, attributes, position and ten computed styles; for decisions also the stored decisions and audit entries. Separately, a slow load overtaken by a fast one gave the same result on both pages.

Not compared: framework wrapper elements and framework class names, invisible elements, focus when it is on the page body. Clock, latency and random failures were fixed; the two public APIs were served from the repository's fixtures.

Differences found, none caused by this change:

1. The "Screen a name" tab is marked active at `/screening?name=...` (after Re-screen or Test); in the old app it is not. Main does the same without this card.
2. An address typed with `+` for a space keeps the `+`; the old app rewrites it to `%20`. The list is the same. Main does the same, also on `/alerts`.
3. Whitespace between the parts of a match row in the markup. The visible text is the same.

On main both pages are placeholders with no list, so main against head differs everywhere on them by design; I probed main and did not sweep it.

**Sensitivity**, 35 mutants of my own on a scratch clone, unmutated baseline green (83 unit, 11 e2e, 10 old specs). Putting back main's version of each page failed the card's tests and the old specs. Of 33 single edits, 32 were caught: defaults, page reset, red score limit, opening by link, keys, decisions offered, confirmation, cancelled loads, scroll to top (e2e only), dimming, hidden columns, 200 ms wait, card toggle, formats, Test link. One survived and is equivalent: dropping `page: 1` from the watchlists page-size change, because every change but a page change already goes back to page 1. I placed the edits by searching for short tokens taken from the old source, without reading the files.

Not tested: browsers other than Chromium; a screen reader.
