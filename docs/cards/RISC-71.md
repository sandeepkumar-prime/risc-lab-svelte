# RISC-71: Transactions customer link reloads the app, and Back after a case search does nothing

Origin: risk RISC-67, option 1 chosen by sandeep.kumar in RISC-Q130 ("run both pages and fix what reproduces, with tests").

## Assess, the card lead (ripley, lead-sandeep.kumar), 2026-12-24

### In one paragraph

Both faults are real. In the old app neither happens. (1) On Transactions, the customer link in a row and every link in
the details window load the whole app again. (2) On Cases, one Enter in the search box writes the same address to the
history twice, so the first Back appears to do nothing. The same cause as (2) also shows on Alerts (as bad as Cases) and,
more mildly, on Transactions and Customers, where only a repeated search adds a useless Back step. RISC-58 fixed both
faults on the SAR list, so the pattern exists.

### Where the application sits

- Target: `risc-lab-svelte`, repository root, SvelteKit 3 / Svelte 5; branch `card/RISC-71` from main `abd9c3d`.
- Reference (read only): `risc-lab` `cba2465`, Angular 15.

### Baseline (before the change)

Pipeline on main `abd9c3d`, success: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51532100629
Acceptance checks 279, build output 2, unit 3,033 in 169 files, e2e 140 + 167 + 16 + 19 + 15 = 357.
**3,671 of 3,671 pass.** They pass with both faults present, so no existing test sees either.

### Commands

As `.prime/facts.md`, "Target build and test": `npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`;
`npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e`.

### Side-by-side

`docs/cards/RISC-71-sbs/run.mjs` drives both production builds in Chromium, a fresh context per input; results in
`RISC-71-sbs/result.json`. New side: a build of `abd9c3d`. **56 inputs, 37 differ, none could not run.**
Compared: the address after the action, whether the page was loaded again, history entries added, whether a dialog is
open, and after one Back the address and the search box's text. Query strings are compared decoded. Not compared: screen
content, requests, scroll and focus.

| Group | Inputs that differ | Old | New |
|---|---|---|---|
| A. Transactions, customer link in a row (click or Enter; plain, filtered, sorted page 2) | 10 of 10 | moves within the app | loads the app again |
| B. Transactions, links in the details window (customer, Related alerts, Screen counterparty, All activity for customer) | 4 of 4 | moves within the app | loads the app again |
| C. Cases, Enter in the search box (table, board, two status filters; text, empty, twice) | 12 of 12 | at most 1 entry; Back leaves the search | 2 entries per Enter; the first Back stays put |
| D. Cases, Table or Board pressed while already on that view | 2 of 2 | 0 entries | 1 entry |
| E. Alerts, Enter in the search box | 3 of 3 | as C | as C |
| F. Transactions, empty or repeated search | 4 of 6 | 0 entries for the repeat | 1 entry for the repeat |
| G. Customers, empty or repeated search | 2 of 3 | as F | as F |

Same in both: a first search with text on Transactions and Customers; the row click and Enter that open the details; the
banner's customer link; the links on Cases; the Board button from the table; a status change; and all 9 inputs on SAR,
Screening history and Admin audit, which already ignore an address they are at.

An earlier run of this stage was stopped before it recorded anything. It left the script and a result taken on `aab0b83`;
this section uses a new run. One input was corrected: "Related alerts" was looked for on an unflagged transaction, which
has no such link in either app.

### Causes

- A: `transactions/+page.svelte`, the row's customer link calls `stopPropagation`. SvelteKit's router listens for clicks
  above the page, so a stopped click falls through to the browser, which loads the address afresh.
- B: `lib/components/Modal.svelte`, the dialog calls `stopPropagation` on every click, so that a click inside does not
  count as one on the backdrop. Same effect on every link in any modal. Read from the code; the build's tests will prove it.
- C to G: Enter fires both the box's `search` event and the form's submit. The old Router ignored a navigation to the
  address it was at. `navigate` on Cases, Alerts, Transactions and Customers does not.

### Change map

- Lands in: `src/routes/(app)/transactions/+page.svelte` (row link, row handlers, `navigate`),
  `src/lib/components/Modal.svelte` (the dialog's click handler), `src/routes/(app)/cases/+page.svelte` (`navigate`).
  If the person agrees: `alerts/+page.svelte` and `customers/+page.svelte` (`navigate`).
- Pattern to follow: `src/routes/(app)/sar/+page.svelte`, `navigate` and `open` (RISC-58, `c35826a`).
- Users of `Modal`: customer profile, alerts list, alert investigation, transactions, screening history.
- Existing tests beside it, to stay unchanged (SA-2): `lib/components/Modal.svelte.spec.ts` (a click inside does not
  close), `acceptance/risc-54/AC3-panel-and-modal.svelte.spec.ts` (the customer link does not open the details; each
  link closes the window), `routes/(app)/cases/page.svelte.spec.ts`, `e2e/transactions.spec.ts`, `e2e/cases.spec.ts`.
- What runs it: a static build on any static host (`vite preview` in the pipeline); no job or scheduler. Each action
  reads from the in-browser mock API and writes only the browser's history. A failed read shows the page's error state.
- Open work on the same files: RISC-69 (pull request 32, in Review) edits comments beside `navigate` in transactions,
  alerts and customers. Expect a small text conflict for whichever merges second. RISC-70 (pull request 33) does not
  touch the files above.

### Size (`prime:slicing`)

One card: "moving around these pages works as in the old app" is one thing a person can try, in one sitting. A few lines
in three to five source files, plus tests. No other repository.

### Decisions a person will need (asked in Plan)

1. The numbered criteria.
2. Whether Alerts and Customers are fixed here too. The risk names only Transactions and Cases.
3. The consequence mark.

### Exit criteria

- Branch exists and is linked from the card: yes.
- Folder and test command: above. Tests before the change: 3,671 pass.
- One slice a person can try: yes, above.

## Plan, the card lead (ripley, lead-sandeep.kumar), 2026-12-24

**Waiting for a person: the criteria, the scope and the consequence mark below are proposals, asked on the card.**

### Proposed criteria

- **AC1** On Transactions, a customer link in a row (click, or Enter on the link) opens the customer without loading the
  app again; a click on it does not open the details; one Back returns to the same filtered list.
- **AC2** Every link in a details window (Transactions, Screening history) opens its page without loading the app again
  and the Transactions window closes. A click inside any such window still leaves it open; a click outside closes it.
- **AC3** On Cases, one Enter in the search box adds at most one step to the browser's history, so one Back returns to
  the list before the search. Enter again, or Table or Board pressed while on that view, adds none and sends no request.
- **AC4** The search box on Alerts, Transactions and Customers behaves as in AC3. (Only if item 2 is agreed.)
- **AC5** The old and new apps give the same result on every input of `RISC-71-sbs/run.mjs`: address, reload, history
  steps, open dialog, and address and search text after one Back. Left out: screen content, requests, scroll and focus.
- **AC6** The existing tests are unchanged and pass, the new tests pass, and the pipeline passes with its type checks and
  build. The reference has no linting and no coverage threshold, so none is added.

If item 2 is declined, AC4 goes, and AC5 leaves out the Alerts and Customers inputs and the Transactions search inputs.

### Scope

The risk names Transactions (links) and Cases (search). Alerts has the Cases fault in full, and Transactions and Customers
have its milder form. Each needs one line of the same kind. Proposed: fix them here.

### Consequence

Proposed mark: contained. It changes navigation inside the app, and touches no stored data, sign-in or money.
The shared modal is used by five pages, all in this repository.

### Known differences

None found between old and new after the change, in the probe below. Not covered by it: what "Left out" in AC5 lists, and
an address typed by hand with its filters in another order than the app writes them.

### Design

1. **Row link** (`transactions/+page.svelte`): the customer link no longer stops its click. The row's click handler
   ignores a click that began inside a link, as the SAR list's `open` does. The row's Enter handler stays as it is.
2. **Modal** (`lib/components/Modal.svelte`): the dialog no longer stops clicks. The backdrop closes only when the click
   landed on the backdrop itself (`event.target === event.currentTarget`). Page-wide click listeners will now see clicks
   inside a modal; there are two (`lib/actions.ts`, which closes open menus, and Admin system, which has no modal), and
   neither is harmed.
3. **Same address** (`navigate` on Cases; with item 2, on Alerts, Transactions and Customers): return early when the
   address asked for is the one pending, else the one shown. On Cases and Alerts, which navigate shallowly, the address
   shown is `page.state`'s search, else `page.url.search`. Customers keeps no pending address, so it compares with
   `page.url.search` only; the probe shows the box's event and the submit still make one step there.

### Probe

The design was applied to a throwaway copy of the source, built, and removed again; nothing of it is committed. The patch
is `probe.patch` in the card's scratch folder, 7 lines added and 4 removed in five files.

- Side-by-side: **56 inputs, 0 differ** (37 before).
- Existing unit tests, unchanged: 3,031 of 3,033 passed in the full run. The two failures were timeouts in
  `acceptance/risc-52/AC3-case-create-guards.svelte.spec.ts`, a page the probe does not touch. That folder and the modal's
  tests then passed, 118 of 118, with the probe still in. Taken as this machine under load; the pipeline decides.
- Not run on the probe: the existing e2e tests.

### Roadmap

1. Tests first: page and modal tests, and an e2e spec that marks `window` and counts history steps (AC1 to AC4); add
   Screening history's modal link to `run.mjs`; draft pull request; pipeline red.
2. Row link and modal (AC1, AC2).
3. Same-address rule on the agreed pages (AC3, AC4).
4. Side-by-side at zero (AC5), sensitivity check of each guard, pipeline green (AC6), pull request ready for review.

### Checkpoint

- State: Plan. Waits on the person's answer to the question on the card.
- Next: record the answer here with the `Consequence:` line; add the roadmap as tasks on the card; have the design read by
  a fresh reader. No specialist was available to this lead and the design has **not** been read by anyone else, so that
  exit criterion is open. Then Test design.
- Watch: pull request 32 (RISC-69) edits comments beside `navigate` in the same pages. Update from main before the build.
- To repeat the side-by-side: the old build is `ref/dist/riskguard` in the scratch folder; usage is at the top of `run.mjs`.

## Plan, answered, the card lead (ripley, lead-sandeep.kumar), 2026-12-24

sandeep.kumar answered RISC-Q152 on 2026-12-24 with all three defaults. That answer is the record of the criteria:

- **Criteria:** AC1 to AC6 as written under "Proposed criteria" above, AC4 included.
- **Scope:** Alerts, Transactions and Customers are fixed here too.

Consequence: contained (in-app navigation only, no stored data, sign-in or money)

### Design read again

No fresh reader was available: this lead's brief lists no specialists. The lead that resumed the card read the design
again against the criteria and the source, without having written it. That is weaker than a separate reader, so the
exit criterion "a helper with fresh context read the design" is **not met as written**. Findings:

1. **An apostrophe defeats the same-address rule.** The app writes `?q=o'brien`; the browser stores `?q=o%27brien`.
   Transactions and Customers compare with the browser's form, so a repeated search for O'Brien would still add a step,
   against AC4. The probe did not see it: no input had an apostrophe. *Resolved:* compare the two query strings decoded,
   in order, in one small shared function used by the four pages.
2. **Customers with no pending address.** While a change to B is on its way, asking for the address still shown (A) would
   be ignored, and the page would end on B. Today it ends on A. *Resolved:* Customers keeps a pending address for the
   comparison, as the other three do.
3. **Clicks now leave the modal.** No modal sits inside a clickable row, a label or a form on any of its five pages, so
   nothing new reacts to them. *No change.*
4. **Enter on a row's customer link** still runs the row's Enter handler, so the details open as the page leaves. The old
   app does the same, and AC1 speaks only of a click. *No change.*
5. **Links whose filters are at their defaults or in another order** (such as "My open alerts") add one step on the first
   Enter. Read from the old code, it compares the address as text, order included, so it does the same. *To be shown* by a
   new side-by-side input.

The SAR list has the rule without finding 1's decoding. It compares with the text it wrote itself, so it is affected at
most after opening such an address directly. Not in this card's criteria; left as it is.

### Design, as it will be built

Points 1 and 2 of the design stand. Point 3 becomes: `navigate` on Cases, Alerts, Transactions and Customers returns early
when the address asked for equals, decoded and in order, the one pending, else the one shown.

Inputs added to `run.mjs` for AC5: the customer link in Screening history's details; a search with an apostrophe, once and
twice, on the four pages; Enter in the empty box after "My open alerts" and "Cases awaiting SAR decision" addresses.

### Roadmap (also the card's tasks)

1. Tests first: page, modal and browser tests for AC1 to AC4, new side-by-side inputs, draft pull request, pipeline red.
2. Row link and modal (AC1, AC2).
3. Same-address rule on the four pages (AC3, AC4).
4. Side-by-side at zero (AC5), sensitivity check of each guard, pipeline green (AC6), pull request ready for review.

### Exit criteria

- Numbered criteria from a person: yes, RISC-Q152.
- Design and roadmap committed on the branch: yes.
- Read by a helper with fresh context: no, see above; every finding of the second reading is resolved or answered.

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-24

Tests committed before any build: `3c65ec7`, then `946fa25`, which moved AC5's record check into the unit step because the
pipeline stops at its first failing step. Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/34

| Criterion | Tests |
|---|---|
| AC1 | `e2e/risc-71-navigation.spec.ts`, 3 |
| AC2 | the same file, 7 |
| AC3 | the same file, 5; `src/acceptance/risc-71/same-address.svelte.spec.ts`, 9 (requests are counted here) |
| AC4 | the same file, 5; `same-address.svelte.spec.ts`, 18 |
| AC5 | `docs/cards/RISC-71-sbs/run.mjs`, run by hand; `src/acceptance/risc-71/AC5-side-by-side.spec.ts`, 2, checks its record |
| AC6 | `tests/acceptance/RISC-71-AC6-tests-unchanged.test.mjs`, 2; the rest is the pipeline itself |

### Red, before the build

- Pipeline on `946fa25`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51553035888. The unit step fails with
  19 failures, all from this card: 18 page tests and AC5's record check. **The browser tests did not run there**, because
  they come after the unit step.
- Browser tests on this machine, same commit's test file: 17 of 20 fail. Seven because the app was loaded again, eight
  because of an extra step after Enter or Enter again, two because of a step from Table or Board. Three pass, and guard
  behaviour to keep: a click on the row's link opens no details, and a click inside or outside each window.
- Side-by-side, 68 inputs: 47 differ, none could not run. This is the committed `result.json`.

### The tests can pass

The design was applied to the worktree, not committed, and removed again:

- the 27 page tests pass; `npm run check` and `npm run typecheck:e2e` pass;
- the whole main browser suite passes, 160 of 160, the 20 new ones included;
- side-by-side: 68 inputs, **0 differ**. "My open alerts" and "My active cases", then Enter, add one step in both apps, as
  finding 5 of the Plan expected.

Not run on the trial: the rest of the unit tests and the four other browser configurations.

### Sensitivity check for Build

Each guard is removed alone in a scratch copy, and the tests named must fail:

| Remove | Must fail |
|---|---|
| Transactions: `stopPropagation` put back on the row's link | AC1 click and Enter, "opens the customer in the app" |
| Transactions: the row's "began inside a link" check | AC1 "does not open the details" |
| Modal: `stopPropagation` put back on the dialog | AC2, the five links |
| Modal: the "landed on the backdrop itself" check | AC2, "a click inside the window leaves it open" |
| The early return, on each of the four pages in turn | that page's AC3 or AC4 tests |
| The decoding, comparing text only | AC4 with an apostrophe, on Transactions and Customers |
| Customers: the pending address | AC4 "one Enter" and "a search undone before it lands" on Customers |

### Exit criteria

- A test for every criterion, named by its number: yes.
- Committed before any build, draft pull request linked: yes.
- The pipeline shows the new tests failing: yes for AC3, AC4 and AC5; AC1 and AC2 were seen failing on this machine only.

### Checkpoint

- Why: this lead's context passed half its budget at the end of this stage. The card is released in Ready to build.
- State: criteria agreed, tests committed and red, nothing built. No open question. It waits on no other card.
- Next: Build, tasks 2 to 4. `trial.py <worktree>` in the card's scratch folder applies the design as tried above (seven
  small edits and the new `src/lib/same-search.ts`); review it and commit it by task. Then build, run `run.mjs` and
  commit `result.json` at 0 differences, run the sensitivity check, and rerun everything on the last commit.
- Old build for `run.mjs`: `ref/dist/riskguard` in the scratch folder.
- `playwright test risc-71` matches the scratch folder's own name and runs everything: use `risc-71-navigation`.
- Pull request 32 (RISC-69) edits comments beside `navigate` in transactions, alerts and customers. Merge main if it lands
  first. The pull request's text says "tests only": rewrite it at the end of Build.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-24

Main was merged in first (`ac90d16`, with RISC-69's scroll rule); there was no conflict. Then, one commit per task:

- `f921c81` task 2: the row link and the modal no longer stop clicks (AC1, AC2).
- `64837da` task 3: Cases, Alerts, Transactions and Customers ignore a navigation to the address they are at, compared
  decoded and in order, in `src/lib/same-search.ts` (AC3, AC4).
- `9c1ae27` task 4: the side-by-side record with the fix (AC5).

The build is the design as agreed; nothing departs from it. The card's tests and `run.mjs` are unchanged since `946fa25`.

### Results on `9c1ae27`

Pipeline, success: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51563632697
Acceptance checks 285, build output 2, unit 3,062 in 171 files, e2e 210 + 167 + 16 + 19 + 15 = 427.
**3,776 of 3,776 pass**, no retries reported.

| Criterion | Proof |
|---|---|
| AC1 | `e2e/risc-71-navigation.spec.ts`, 3 pass |
| AC2 | the same file, 7 pass |
| AC3 | the same file, 5 pass; `same-address.svelte.spec.ts`, 9 pass |
| AC4 | the same file, 5 pass; `same-address.svelte.spec.ts`, 18 pass |
| AC5 | side-by-side below, 0 of 68 differ; its record check, 2 pass |
| AC6 | the pipeline above; `RISC-71-AC6-tests-unchanged.test.mjs`, 2 pass, against main's tip `ac90d16` |

This section is itself a later commit. The runs repeated on it cannot be linked from inside it: they are in the pull
request's description.

### Side-by-side

- **Compared:** 68 inputs, the old production build (`cba2465`) and this one in Chromium. Outputs: the address after the
  action, whether the app was loaded again, history steps added, whether a dialog is open, and the address and the search
  box's text after one Back. **0 differ** (47 before the fix), none could not run.
- **Not compared:** screen content, requests, scroll and focus. Query strings are compared decoded.
- **Known differences:** none found.

### Sensitivity check

Each guard was removed alone in a scratch copy of `9c1ae27`, the app built again, and the card's 27 page tests and 20
browser tests run. With nothing removed all 47 pass. **All 10 removals are noticed, by the tests Test design named.**

| Removed | Page tests failing | Browser tests failing |
|---|---|---|
| Row link: `stopPropagation` put back | 0 | 2 (AC1 click, Enter) |
| Row: the "began inside a link" check | 0 | 1 (AC1 no details) |
| Modal: `stopPropagation` put back | 0 | 5 (AC2, the five links) |
| Modal: the "landed on the backdrop itself" check | 0 | 2 (AC2 click inside, both pages) |
| Early return, Cases | 6 (AC3) | 5 (AC3) |
| Early return, Alerts | 4 (AC4) | 1 (AC4) |
| Early return, Transactions | 4 (AC4) | 2 (AC4) |
| Early return, Customers | 4 (AC4) | 2 (AC4) |
| Decoding, text compared only | 2 (AC4 O'Brien, Transactions and Customers) | 2 (AC4 o'b, the same pages) |
| Customers: the pending address | 4 (AC4) | 0 |

### Decisions taken

- Screening history and Admin audit each hold their own identical `sameSearch`. They were left alone: this card's scope is
  four other pages. A later clean-up can point them at `src/lib/same-search.ts`.

### Exit criteria

- The pipeline on the latest commit passes, acceptance tests unchanged: yes on `9c1ae27`; for this section's commit, see
  the pull request.
- The pull request is ready for review: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/34

### Gaps

- Only Chromium was used, as in the rest of the pipeline.
- The Plan's design had no reader with fresh context (see "Design read again"). The blind review is the first one.

## Verify, Verify (Tess), 2026-12-24

Verdict: every criterion holds. Checked main `ac90d16` against head `f276a95` (this section is the only later change), in fresh clones, with the old app built from risc-lab. The change's source, this file and the builder's account were not read; the criteria were taken from the person's answers and the test names. One slip against source-blindness: one line of `src/lib/same-search.ts` (the function's signature) was read, to write mutants.

| Criterion | Test | Pipeline run on `f276a95` | Result |
|---|---|---|---|
| AC1 the customer link in a row | `e2e/risc-71-navigation.spec.ts` (3) | [51565568765](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51565568765) | pass |
| AC2 links in the details windows | same file (7) | same run | pass |
| AC3 Cases: one step per search, one Back | same file (5), `src/acceptance/risc-71/same-address.svelte.spec.ts` | same run | pass |
| AC4 Alerts, Transactions, Customers: the same | same file (5), same unit file | same run | pass |
| AC5 old and new match | `src/acceptance/risc-71/AC5-side-by-side.spec.ts` (2; it checks a stored record, so the proof is the run below) | same run | pass |
| AC6 existing tests unchanged and passing | `tests/acceptance/RISC-71-AC6-tests-unchanged.test.mjs` and the whole suite (3062 unit, 427 e2e, 285 file checks) | same run | pass |

Red run before the build: [51553922313](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51553922313), 19 unit tests failed (AC3, AC4, AC5). It stopped before the e2e step, so the pipeline never showed the AC1 and AC2 tests failing; the mutants below did, locally.

### Side by side

Old app, main and head, real production builds, Chromium desktop, en-US, UTC, clock fixed for all three, public web services replaced by the repository's fixtures. 197 scenarios (923 recorded states) on Cases, Alerts, Transactions, Customers and Screening history: eight search texts with quotes, reserved signs and Japanese; Enter once, twice and empty; Back and Forward; filters, sorting, Clear, Table and Board; row links and window links by click, Enter and Ctrl/Cmd-click; clicks inside, on and outside the window; four roles; 0 and 400 ms mock latency. Compared after every step: path and query, history length, whether the app was reloaded, search box, filters, heading, row count, first three rows (white space removed), board cards, open windows, number of tabs.

- Old against main: 131 scenarios differ (both faults reproduce).
- Old against head: 8 differ, all one group, below. One scenario (the customer rating window) could not start in either app, because its tab was not opened; it was rerun with an alert's window: 2 scenarios, no difference.
- The group: two different searches entered within about 10 ms of each other on Transactions, Customers or Screening history can leave one history step instead of two. Only a script can do it: at 10, 15, 20, 50, 100 and 200 ms there is no difference. Main does it too, and so does Screening history, whose page this card does not change, so the change did not cause it. Proposed category: outside the agreed inputs.

Not compared: white space in rows, colours and layout, console output, number of data requests (the unit tests count them), Firefox, Safari, phone size.

### Sensitivity check

Unchanged copy: 29 unit and 20 e2e tests pass. Each mutant was run against the card's tests.

| Mutant | Killed by |
|---|---|
| `Modal.svelte` as on main | AC2, 5 link tests |
| `Modal.svelte` as on main, its inner click guard removed | AC2, both inside/outside tests |
| Transactions page as on main | AC1 (2), AC4 (6) |
| Transactions page as on main, the link's row guard removed | AC1 "does not open the details", AC4 |
| Cases page as on main | AC3 (11) |
| Alerts page as on main | AC4 (5) |
| Customers page as on main | AC4 (6) |
| `sameSearch` always false; always true | AC3 and AC4 (28; 29) |
| `sameSearch` compares raw text | AC4 (4, the apostrophe) |
| One stored side-by-side result altered | AC5 |
| An existing test edited and committed | AC6 |

None survived.
