# RISC-70: keep keyboard and screen-reader focus after tab and menu clicks

Mitigation of risk RISC-66, option 1 chosen by a person (RISC-Q129): keep focus on the clicked link, one shared rule in
the app shell, with a test. Branch `card/RISC-70`, from `main` `aab0b83`.

## Assess, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

### Verdict

**Proceed with review**, my judgement. `prime:change-readiness` did not run: the machine's `python3` cannot parse
`change.py` (f-string with a backslash, line 816, needs Python 3.12), and running it with
`~/.local/bin/python3.12` needed a permission this unattended session does not have. Pim has no readiness assessment
for `risc-lab-svelte` (only `.prime/readiness/risc-lab`). Why proceed with review: the change is a few lines in the
signed-in shell, the full suite is green before it, and the side-by-side below already tells old from new on every
scenario the change is meant to fix, so a test built on it would notice a break.

### Application and commands

- Application: the repository root (SvelteKit 3, Svelte 5, adapter-static, Node 24 per `.nvmrc`; this machine has
  Node 24.22.3).
- Commands, as `.github/workflows/ci.yml` runs them and as `.prime/facts.md` already records ("Target build and
  test"): `node --test tests/acceptance/*.test.mjs`, `npm ci`, `npm run check`, `npm run typecheck:e2e`,
  `npm run build`, `node --test tests/build/*.test.mjs`, `npm run test:unit`, `npm run test:e2e`.
- My run script: `.prime/tmp/RISC-70/baseline.sh`, logs in `.prime/tmp/RISC-70/logs/`.

### Baseline at `aab0b83` (before any change)

| Step | Result |
|---|---|
| Acceptance checks | 262 of 262 pass |
| Check (svelte-check, core tsc) | 0 errors, 0 warnings, 653 files |
| Type check e2e | pass |
| Build | pass |
| Build output | 2 of 2 pass |
| Unit (Vitest) | 2990 of 2990 pass, 167 files |
| E2E (Playwright, five configs) | 140, 154, 16, 19 and 15 pass (344), 0 fail |

### Reference gates

Already in `.prime/facts.md` (RISC-6). Reference: `risc-lab` `cba2465`, built here from a scratch clone with Node
18.20.8 (`npx -p node@18`, `.prime/tmp/RISC-70/build-old.sh`).

### What runs the program, and how the old app handled focus

A static site: `npm run build` writes `build/` (`index.html` fallback), served by any static server; no job,
scheduler or files written. In the browser, SvelteKit's client router handles every in-app link and `goto()`.

- Old app (`risc-lab cba2465`): Angular's router never moves focus. `app-routing.module.ts` sets
  `scrollPositionRestoration: 'top'` (every navigation, Back and Forward included, goes to the top). The only focus
  code is `appAutofocus` (focus in a `setTimeout(0)`), used on the case-create search, the screening name and the
  confirm dialog's comment.
- New app: SvelteKit 3 (`node_modules/@sveltejs/kit/src/runtime/client/client.js`, `finish_navigation`, and
  `focus.js`, `scroll.js`). A navigation with `reset` true (the default for links and `goto`) blurs the active element
  before the update, then, if focus is on `body`, focuses `body` (or `[autofocus]`, or the `#hash` target) and scrolls
  to the top. **In Kit 3 one option, `reset` (link attribute `data-sveltekit-reset`), controls both the focus reset
  and the scroll to the top**; Kit 2's separate `keepfocus` and `noscroll` are gone. Turning it off on links would
  also stop the scroll to the top, which the old app did and which the existing test
  `e2e/risc-57-history-focus.spec.ts` checks for the history filters. So the shared rule has to keep focus and still
  scroll to the top. Several list pages already pass `goto(..., { reset: false })` and scroll to the top themselves
  in a `setTimeout` (screening history, watchlists, audit).

### Change map

- Lands in: `src/routes/(app)/+layout.svelte` (the signed-in shell: one rule for every link inside it, for example
  `data-sveltekit-reset="off"` on the shell and an `afterNavigate` that scrolls to the top for `link` and `goto`
  navigations but not `popstate`). Possibly `src/lib/layout/Topbar.svelte` (notification click is a `goto`) and the
  page `goto()` calls after a save (`alerts/[id]`, `cases/[id]`, `cases/new`, `customers/[id]`,
  `customers/onboard`, `sar`) if Plan keeps `goto` in scope.
- Entry points the rule covers: sidebar links (`src/lib/layout/Sidebar.svelte`), section tabs
  (`src/routes/(app)/admin/+layout.svelte`, `src/routes/(app)/screening/+layout.svelte`), account menu and global
  search links (`Topbar.svelte`), links in page bodies.
- Not touched: `src/lib/components/Tabs.svelte` (in-page buttons, no navigation), the login page (outside the
  shell), the per-page `setTimeout` scrolls (they keep working).
- Tests to watch: `e2e/risc-57-history-focus.spec.ts`, `e2e/risc-57-watchlists-back.spec.ts`,
  `e2e/shell-navigation.spec.ts`, `e2e/risc-15-shell.spec.ts`, `e2e/mobile.spec.ts`, `src/routes/layout.spec.ts`.
- Phone: the sidebar is moved off screen with `transform` (`src/app.css` 640) when the menu closes after a
  navigation, so a kept focus stays on an off-screen link. The old app's CSS is the same; Test design should compare
  it.

### Side by side, old build against new build

`docs/cards/RISC-70-sbs/` (probe `probe.ts`, config `playwright.config.ts`, `compare.mjs`, output `out/`, diff
`summary.txt`). Old: `risc-lab cba2465` built here; new: `aab0b83` build. Chromium desktop 1440x900, en-US, UTC,
administrator. For each navigation it records the focused element, the address, `scrollY`, and where one Tab press
lands next.

**37 scenarios, 32 differ** (53 fields). Groups:

| Group | Scenarios | Old | New | Example |
|---|---|---|---|---|
| Click or Enter on a sidebar link | 16 | focus on the link; Tab goes to the next link | focus on `body`; Tab goes to the first link, Dashboard | click Cases: old `a "Cases"`, Tab to Customers; new `body`, Tab to Dashboard |
| Click or Enter on a section tab (screening, admin) | 11 | focus on the tab; Tab goes on into the page | `body`; Tab to Dashboard | Audit trail: old Tab to "System & mock API"; new to Dashboard |
| A link that disappears on click (account menu, search result, a dashboard body link) | 4 | `body` in both, but Tab goes on from where the link was | Tab starts again from the top (Dashboard) | My open alerts: old Tab to "Refresh", new to Dashboard |
| Back after a sidebar click from a scrolled page | 1 | `scrollY` 0 | `scrollY` 184 (restored) | alerts scrolled to 300, Cases, Back |

Agree (5): the three that land on "Screen a name" (sidebar Screening by click and by Enter, and its tab: the page's
autofocus takes focus in both apps), a scripted click from a scrolled page (both `body`, both scroll to 0), and
Forward. The first three groups are this card. The fourth is the
scroll on Back and Forward, not focus: see decisions below.

### Other repositories

`risc-lab` is the reference, read only; nothing there changes. No other repository, shared contract or package is
involved.

### Size

One card: one outcome a person can try (Tab through the app after clicking a link and keep your place). No separate
card proposed. Tasks for Plan's roadmap: (1) the shared rule in the shell, keeping the scroll to the top; (2) the
`goto` calls, if in scope; (3) acceptance tests per criterion, built from the probe's scenarios; (4) side-by-side
again, phone included. Estimate well under the slice limits (tens of lines) and the card's 40 dollar budget.

### Decisions for Plan, each with my default

1. Scope of "navigation": sidebar, section tabs, account menu, search results and links in pages, as the old app.
   Default: all links inside the signed-in shell.
2. `goto()` after a click (notification, "create case", "file SAR", onboarding submit, the case-create submit).
   Default: in scope, so the next Tab continues from where the person was, as the old app.
3. Back and Forward scroll: the old app goes to the top, the new one restores the position (1 scenario). It is
   scroll, not focus. Default: not in this card; raised as a risk for a person to decide.
4. Screen-reader announcement: SvelteKit announces the new page title in a live region on each navigation; the old
   app announced nothing. Default: keep it (it helps and does not move focus).

## Plan, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

### Proposed criteria (the person's once agreed; the answer to Plan's question is their record)

- **AC1** After a click, or Enter, on a link inside the signed-in app (sidebar, section tabs, account menu, global
  search results, links in pages), keyboard focus is where the old app leaves it: on the link while the link is still
  on the page; when the link goes away (a menu that closes), focus is on the page and the next Tab goes on from
  where the link was, not from the top of the page.
- **AC2** After those navigations the window still goes to the top, as in the old app and today.
- **AC3** AC1 and AC2 also hold for buttons that open another page after a click: a notification, confirming "Escalate" on an
  alert, "Draft SAR" on a case, a row of the SAR list, "New case" on a customer, the onboarding submit and the
  new-case submit.
- **AC4** Old and new agree on the side by side of `docs/cards/RISC-70-sbs` for every scenario but Back and Forward
  scroll (see Known differences), comparing the focused element, the address, the scroll position and where the
  next Tab lands, with nothing masked; scenarios for AC3 and the phone menu are added to it.
- **AC5** The existing tests are unchanged and pass, the new tests pass, `npm run check` and `npm run typecheck:e2e`
  report no errors, and the pipeline is green on the pull request.

Reference gates (`.prime/facts.md`): type checking (reference `tsconfig.json` strict; the new app's `npm run check`
and `typecheck:e2e`) is in AC5; the bundle budgets are held by the existing build-output and first-load tests
(AC5, unchanged and pass); linting and coverage thresholds: none in the reference, none carried over.

### Known differences

| Group | Scenarios (of 37) | Proposed category |
|---|---|---|
| Focus after a click or Enter on a sidebar link or section tab | 27 | fixed by this card (AC1) |
| Next Tab after a link that goes away (menu, search result, page link) | 4 | fixed by this card (AC1) |
| Scroll after Back and Forward: old goes to the top, new restores the position | 1 | outside this card: RISC-69 covers the scroll-to-top issues (person's answer, RISC-Q147); no risk needed |
| SvelteKit announces the new page's title to screen readers on each navigation; the old app announced nothing | not measured by the probe; in `@sveltejs/kit` `root.svelte` | intended: keep it |
| The sign-in page (outside the signed-in app): focus after signing in | not compared | keep today's behaviour |

### Design

1. The shell (`src/routes/(app)/+layout.svelte`) puts `data-sveltekit-reset="off"` on its outer element, so SvelteKit
   neither blurs the clicked link nor sends focus and the Tab starting point to `body` for any link inside the
   signed-in app. Kit 3 ties the scroll to the top to the same option, so the shell's `afterNavigate` scrolls the
   window to the top when `navigation.type === 'link'`. Back and Forward (`popstate`) keep SvelteKit's default.
2. The seven script navigations of AC3 use one small helper beside the shell rule (for example
   `src/lib/navigation.ts`, `openPage(url)`: `goto(url, { reset: false })`, then scroll to the top), so they keep
   the place in the same way. The list filters' existing `goto(..., { reset: false })` calls are left alone: they
   already keep focus and scroll themselves.
3. Nothing else changes: the pages' autofocus still takes focus on "Screen a name" and new case, as in the old app.

### Roadmap (tasks, in order)

1. Acceptance tests, AC-numbered, from the probe's scenarios (end-to-end, desktop and phone), committed and failing
   before the build; the probe extended for AC3 and the phone menu.
2. The shell rule (design 1).
3. The helper and the seven script navigations (design 2).
4. Side by side again (AC4), pipeline green (AC5).

Estimate: tens of lines of source, well within the slice limits and the card's 40 dollar budget.

### Fresh reader

No Specialists line in the brief, so no fresh reader could be started. I read the design again against the
criteria in a later turn: see "Design read again" below.

### Design read again (the card lead, a later turn, against AC1 to AC5)

1. AC1's second half (next Tab after a link that goes away) rests on Chromium's own focus starting point once
   SvelteKit no longer sends it to `body`; the old app relied on the same. Expected, not yet shown: the first
   acceptance test of task 1 shows it. If it does not hold, it comes back to the person as a known difference, not a
   change of criterion. Answered.
2. The scroll in `afterNavigate` for `link` only: no in-app link has a `#hash` (searched `src/`, 0), so "to the
   top" is always right; a guard's redirect during a link navigation still ends at the top. Resolved.
3. AC3's escalate and onboarding buttons sit in a dialog or form that goes away, like the menus: same rule, same
   test shape. Resolved.
4. Phone: the menu closes on navigation and the kept focus stays on an off-screen sidebar link, as in the old app's
   identical CSS; AC4 adds the phone scenarios to prove it. Resolved.

Consequence (proposed, for the person): contained (focus and scroll in the browser only; no data, security, money
or other teams' code).

### Answer and exit criteria (the card lead, after RISC-Q147 was answered)

The person (sandeep.kumar, 2026-12-23 16:10) answered RISC-Q147: (1) AC1 to AC5 agreed as written above; (2) scroll
after Back and Forward is covered by RISC-69, so it is not a difference left by this card and needs no risk; the
page-title announcement stays; (3) consequence: contained.

- Numbered criteria written by a person: holds, AC1 to AC5 above, agreed in RISC-Q147.
- Design and roadmap committed on the branch: holds, commit `11c190a` and this one; roadmap also on the card's
  checklist (tasks 1 to 4).
- A helper with fresh context read the design: **gap**. The brief gives no Specialists line, so the card lead cannot
  start another agent. The design was read again by the card lead against each criterion (above), each finding
  resolved or answered. Recorded here and in the done comment.

## Test design, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

### Tests, one or more per criterion

`e2e/risc-70-focus.spec.ts` (main config, desktop project; the phone test sets a Pixel 7 screen itself), 18 tests:

| Criterion | Tests | Shows |
|---|---|---|
| AC1 | 7: sidebar click, sidebar Enter, section tabs of screening and admin (click and Enter), account menu links, global search result, a link in the page, phone menu link | focus stays on the link; where the link goes away, the next Tab is not in the sidebar and comes after the control used |
| AC2 | 3: sidebar click and Enter, a section tab, each from a scrolled window (400 px high) | the next page opens at `scrollY` 0 |
| AC3 | 7: notification, Escalate (confirm), Draft SAR, SAR list row, Open case on a customer, Create case, View customer profile after onboarding | each from a scrolled window: next page at the top, the next Tab goes on from where the person was (not the sidebar) |
| AC4 | `docs/cards/RISC-70-sbs/ac4.test.mjs` (node), outside the pipeline, after the probe | old and new agree on every field of every scenario (43, nothing masked) but `then Back to alerts | scrollY` (RISC-69's) |
| AC5 | observed: the pull request's pipeline on the last commit, and `git diff --name-status origin/main` showing no existing test file changed | |

The "seven buttons" of AC3 are the seven `goto()` calls after a click in `src`: Topbar notification, alert escalate,
case Draft SAR, cases/new submit (Create case), customer Open case, onboarding "View customer profile", SAR list row.
The probe (`probe.ts`) gained six scenarios for AC4: five of those buttons and the phone menu.

### How step 3 was done (each test can pass)

Expected outputs exist: the old app. The spec ran against the old build (`risc-lab cba2465`, served on 4771,
`BASE_URL`): **18 of 18 pass**, and 54 of 54 with `--repeat-each=3` (`.prime/tmp/RISC-70/logs/td-old2.log`,
`td-old-repeat.log`). One fault found and fixed this way: the escalate test scrolled before the alert had loaded on
the new app; it now waits for the heading. Where the old app's next Tab lands after an in-page button: the breadcrumb
link at the top of the new page ("SAR filings", "Cases"), inside the page, as the test expects.

### Against the new app before the build (`aab0b83` build, 4772)

15 fail, 3 pass (`logs/td-new.log`). Every failure is the missing behaviour, read one by one: AC1 and the phone test
"expected focused, received inactive" on the link; the menu, search, page-link and all seven AC3 tests "the next Tab
must not start again from the top of the page (it landed on Dashboard)". The three AC2 tests pass: the scroll to the
top is kept behaviour. AC4: the side by side (`summary.txt`) differs in 60 fields over 43 scenarios, and
`ac4.test.mjs` fails on them.

### Sensitivity check Build must run (AC2, kept behaviour)

With the shell rule in, remove the scroll to the top from the shell's `afterNavigate` (and from the helper for AC3):
the three AC2 tests and the AC3 tests' "at the top" step must then fail. Record it in Build.

### Pipeline

Draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/33, linked on the card. Run
https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51384319077 on `a0303aa` (the test commit):
every step before end-to-end passed; end-to-end **143 passed, 15 failed**, and the 15 are exactly the RISC-70 tests
that failed locally (AC1 7, AC3 7, phone 1), for the same reasons; the three AC2 tests pass (kept behaviour). AC4
runs outside the pipeline (needs the old build) and fails before the build, as above.

### Exit criteria

- Every criterion has an acceptance test whose name starts with its number: AC1 to AC4 yes; AC5 is observed (pipeline
  and file list), as written above.
- Tests committed before any build (`a0303aa`, no source change), draft pull request linked: yes.
- The pipeline on that commit shows the new tests failing: yes, run 51384319077.

## Build, the card lead (ripley, lead-sandeep.kumar), 2026-12-24

### The change (commit `053e80f`)

- `src/routes/(app)/+layout.svelte`: `data-sveltekit-reset="false"` on the shell, and `afterNavigate` calls
  `scrollToTopAfterLink` (scrolls to the top for `link` navigations only; Back and Forward keep SvelteKit's own).
- `src/lib/layout/keep-place.ts`: `openPage(url, from?)` calls `goto(url)` unchanged (so the existing unit tests that
  assert `goto` was called with one argument stay as they are), then puts the place back: focus on the control if it
  is still in the page; if it went with the page, a stand-in at the start of `main` (the old app's next Tab went on
  from the new page's breadcrumb); if it went with a menu or dialog outside `main`, a stand-in where it was; if
  nothing held focus (a button disabled while its request runs), the start of `main`.
- The seven `goto()` calls after a click now call `openPage` (Topbar notification, alert Escalate, case Draft SAR,
  cases/new Create case, customer Open case, onboarding View customer profile, SAR list row with `event.target`).

### Results on `053e80f` (logs in `.prime/tmp/RISC-70/logs/`, `b-*.log`)

| Step | Result |
|---|---|
| Acceptance checks | 262 of 262 pass |
| Check | 0 errors, 0 warnings, 654 files |
| Type check e2e | pass |
| Build, build output | pass, 2 of 2 |
| Unit | 2990 of 2990 pass |
| E2E main config | 156 pass, **2 fail** (both RISC-70, below); every existing test passes |
| E2E pages, onboarding, alert detail, profile | 154, 16, 19, 15 pass, 0 fail |
| RISC-70 spec | **16 of 18** pass (before the build: 3 of 18) |

The two failures, read one by one; neither is the change's behaviour:

1. **AC1 Enter on a sidebar link** (`e2e/risc-70-focus.spec.ts:76`): the test reads the sidebar's link names right
   after `app.open`, before the new app has drawn the sidebar. A probe printed `[]` at that moment (twice), so
   `next` is `undefined` and the locator matches all 9 links. The old app draws its sidebar before the load event,
   which is why it passed there. The click test, which reads the names after each navigation, passes. A test fault:
   per `stage-build.md` step 3 not edited, asked (RISC-70 question, item 1).
2. **AC3 a row of the SAR list**: `/sar/[id]` is still the placeholder in this app (`Placeholder.svelte`, no control
   in `main`), so after the row click there is nothing for the next Tab to land on in the page and it leaves the
   document (`body`). Draft SAR passes only because its toast's Dismiss button follows. The filing page comes with
   RISC-59 (pull request #30, open). Trial merge of `origin/card/RISC-59` into this branch, not committed and undone:
   the spec gives **17 of 18** (only item 1 fails), the side by side 2 differing fields. Asked (item 2).

### Sensitivity check (AC2, AC3's "at the top")

Mutant, not committed and undone: `scrollToTopAfterLink` never scrolls, and `openPage` calls
`goto(url, { reset: false })` (no scroll). Result (`logs/sens-ac2.log`): the three AC2 tests fail, and four of the
seven AC3 tests fail (notification, Escalate, SAR row, Create case). Draft SAR, Open case and View customer profile
still pass under the mutant: their next page is short enough at 400 px that the browser itself clamps the scroll to
0, so their "at the top" step cannot tell. Recorded, not changed.

### Side by side again (AC4)

`docs/cards/RISC-70-sbs/summary.txt` on `053e80f`: 43 scenarios, **4 differing fields** (60 before the build).

| Scenario | Field | Old | New | Why |
|---|---|---|---|---|
| tab click /screening Watchlists | nextTab | button "OFAC SDNUS Treasury…" | button "OFAC SDN US Treasury…" | same button; the probe's description is its `textContent`, and the new markup has whitespace between the child elements |
| AC3 notification | nextTab | button[Account menu] "PSPriya SharmaL1 Analyst" | button[Account menu] "PS Priya Sharma L1 Analyst" | same button, same reason |
| AC3 draft SAR | nextTab | a "SAR filings" | button[Dismiss] (toast) | SAR filing page is a placeholder (RISC-59) |
| AC3 SAR row | nextTab | a "SAR filings" | body | same |

With RISC-59 merged in trial, only the two whitespace rows remain. `ac4.test.mjs` fails on these (nothing masked).
Asked (item 3).

### Question to the person (RISC-70, Build), with defaults

1. AC1 Enter test reads the sidebar before it is drawn. Default: add one wait (`await expect(app.nav().getByRole('link',
   { name: 'Administration' })).toBeVisible()`) before it reads the names; no assertion changes.
2. AC3 SAR row needs the SAR filing page. Default: this card waits on RISC-59 (`relay card link RISC-59 --blocks
   RISC-70`); after #30 merges, the branch takes main and the test runs unchanged.
3. AC4's two whitespace-only rows (same control, text spacing). Default: accept as known differences, and let
   `ac4.test.mjs` compare the probe's descriptions with whitespace removed.

## Checkpoint (Build, 2026-12-24)

- Build is done but for the three items above; the card is parked in Build with one question.
- Next step after the answer: apply item 1 and 3 as answered (or not), take main once RISC-59 is merged, rerun
  the RISC-70 spec, `ac4.test.mjs` after the side by side (commands: `npx --prefix <work> playwright test -c
  <work>/playwright.config.ts --project=desktop risc-70-focus`; side by side with
  `docs/cards/RISC-70-sbs/playwright.config.ts`, then `compare.mjs`, then `node --test ac4.test.mjs`), full suite,
  pipeline green, PR #33 ready, card to Ready for review.
- Waits on: the person's answer; RISC-59 if item 2 is agreed.

## Checkpoint (Test design)

Written at the end of Test design, 2026-12-23, because the card lead's context passed half its budget. Card left in
Ready to build, claim released.

- Learned: SvelteKit 3's link option is `data-sveltekit-reset="false"` (values `''`, `true`, `false`; not `off`).
  With `reset` off, Kit neither blurs, nor resets focus, nor scrolls. `afterNavigate` runs after Kit's scroll and
  focus reset. The pages' autofocus is the `use:autofocus` action (setTimeout), not the `autofocus` attribute, so
  turning `reset` off does not lose it.
- **Decision for Build (design 2 changed, machinery):** existing unit tests assert `goto` was called with one argument
  (`src/acceptance/risc-48/AC2-page-requests.svelte.spec.ts:141`, `risc-48/AC4-sar-busy.svelte.spec.ts:92`,
  `risc-52/AC3-case-create-submit.svelte.spec.ts:119`: `toHaveBeenCalledWith('/sar/...')`), so the helper must not
  call `goto(url, { reset: false })`: that changes existing tests' outcome. Instead the helper calls `goto(url)` (Kit
  scrolls to the top) and then puts the place back: focus on the control if still in the page, else a stand-in
  focused at the control's old spot and removed (Chromium keeps the Tab starting point there), else the start of
  `main` (a button disabled while its request runs no longer holds focus). The old app's next Tab after an in-page
  button lands on the new page's breadcrumb, at the start of `main`.
- Unfinished work, not committed: `.prime/tmp/RISC-70/build-wip.patch` (the shell rule in `+layout.svelte` and
  `src/lib/layout/keep-place.ts` with `scrollToTopAfterLink` and `openPage`). Not yet run. Apply with
  `git -C <worktree> apply <patch>`.
- Next steps: (1) apply the patch, `npm run build`, run `e2e/risc-70-focus.spec.ts` (script
  `.prime/tmp/RISC-70/td-run.sh <base url> <label>`, serving the build with `docs/cards/RISC-53-verify/spa-serve.mjs`
  on 4772); (2) swap the seven `goto(...)` calls for `openPage(...)` (Topbar `openNotification`, alerts/[id]
  `confirmEscalate`, cases/[id] `draftSar`, cases/new submit, customers/[id] `openCase`, onboarding "View customer
  profile", sar list `open(event, s)` passing `event.target`); (3) full suite (`.prime/tmp/RISC-70/baseline.sh`),
  sensitivity check for AC2 (above), side by side and AC4 (`.prime/tmp/RISC-70/sbs-run.sh <label>`, stops any server
  on 4771/4772 first); (4) pull request ready, card to Ready for review.
- Waits on no card.

## Build, resumed, the card lead (ripley, lead-sandeep.kumar), 2026-12-24

This section supersedes both checkpoints above; nothing is open.

### Answers acted on (RISC-Q150, answered by hardayal, all defaults)

1. The AC1 Enter test waits for the sidebar before reading its names; no assertion changed.
2. RISC-59 is Done and merged (#30). The agreed `blocks` link is recorded, main is merged into this branch, and the
   SAR row test passes unchanged.
3. `ac4.test.mjs` compares the next Tab's description with whitespace removed. This alone was not enough: the first run
   still failed on the Watchlists row (`logs/sbs-final-ac4.log`), because `probe.ts` cut the text at 40 characters
   before the test removed the spaces, so the two texts ended one letter apart. My decision: the probe now records the
   whole text, for both apps. That compares more, and ignores nothing beyond the answer.

### Changed by taking main

RISC-69 brought one scroll rule in the root layout (`src/lib/layout/scroll-to-top.ts`) that goes to the top after every
navigation, links in the shell included. This card's own `scrollToTopAfterLink` did the same a second time, so it is
removed. The shell keeps `data-sveltekit-reset="false"`; the seven buttons keep `openPage`. This replaces the scroll
part of design 1.

### Results

Full suite, run locally on `f90fc72` (logs in `.prime/tmp/RISC-70/logs/final/`):

| Step | Result |
|---|---|
| Acceptance checks | 285 of 285 |
| Check, type check e2e, build, build output | pass, 0 errors, 0 warnings |
| Unit | 3062 of 3062 |
| E2E main, pages, onboarding, alert detail, profile | 228, 167, 16, 19, 15 pass, 0 fail |
| RISC-70 spec (in e2e main) | 18 of 18 |

Pipeline on `f90fc72`: success, https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51608455822.
Later commits change only `docs/cards/` (the probe, its output, this file); the done comment links the last run.

Side by side (AC4): 43 scenarios in each app, comparing focus, address, scroll and next Tab; `ac4.test.mjs` passes.
Two fields differ, in the spacing of the same button's text only (accepted, above). The scroll after Back, still
listed as a known difference in the test, now agrees as well (both 0) through RISC-69.

Sensitivity, redone because the scroll now lives elsewhere: with every scroll to the top removed from
`scroll-to-top.ts` and `openPage` calling `goto(url, { reset: false })`, 8 of 18 fail (`logs/td-sens2.log`): the three
AC2 tests and five of the seven AC3 tests. Open case and View customer profile still pass: their "at the top" step
cannot tell here. Mutant undone, source unchanged, rebuilt.

### Exit criteria

- Pipeline on the latest commit passes: see the done comment. Acceptance tests unchanged but for the one wait and the
  whitespace comparison a person approved; no existing test file changed (`git diff --name-status origin/main` over
  `e2e`, `tests`, `src/acceptance` lists only the new `e2e/risc-70-focus.spec.ts`).
- Pull request ready for review: #33.

## Build, after the blind review, the card lead (ripley, lead-sandeep.kumar), 2026-12-28

Finding (sent back on `4217ec9`): on a page with unsaved edits, a sidebar link or a notification followed by "Discard
changes" sends the next Tab to Dashboard. **Confirmed**: `confirm-leave.ts` repeats the navigation with a plain `goto`.

### What the old app does there (measured, not known before)

`probe.ts` gained eight scenarios (sidebar link, link in the page, account menu link, notification; Discard by click
and by Enter). In all eight, in each app:

| App | Focus after Discard | First Tab | Second Tab |
|---|---|---|---|
| Old | `body` | `body` (past the end of the page) | Dashboard |
| New, as on this branch | `body` | Dashboard | Alerts |
| New, with the trial fix, sidebar link | the link used, Customers | the next link, SAR filings | Collapse sidebar |
| New, with the trial fix, the other three | `body` | a control in the new page | the control after it |

So the old app loses the person's place here too: its dialog sits at the end of the document and takes the place with
it. The criteria pull apart: AC1 says "where the old app leaves it" and also "on the link while the link is still on
the page"; AC4 says old and new agree. The reviewer's fix meets the second half of AC1 and breaks AC4 in these
scenarios. What the program does here is the person's to decide, so it is asked and not built on the branch.

### Trial of the reviewer's fix (not committed)

Patch: `.prime/tmp/RISC-70/discard-fix.patch` (`confirm-leave.ts` takes the place before the question opens and
`keep-place.ts` puts it back; new spec `e2e/risc-70-discard-focus.spec.ts`, 6 tests). On `4217ec9`:

- The 6 new tests fail without the fix (`logs/discard-before.log`) and pass with it; the 18 existing RISC-70 tests pass
  both ways (`logs/trial-spec.log`).
- Check and type check e2e pass; unit 3062 of 3062. The full end-to-end suite was not run on the trial.

### State of the branch

Source and tests are unchanged since `4217ec9`. The side by side now has 51 scenarios and 18 differing fields: the two
accepted spacing rows and 16 from the new scenarios, so **`ac4.test.mjs` fails until the question is answered** (it
runs outside the pipeline). Back or Forward followed by Discard was not measured.

## Checkpoint (Build, 2026-12-28)

- Waits on: the person's answer on Discard.
- If "keep the place": `git -C <worktree> apply .prime/tmp/RISC-70/discard-fix.patch` (path from the programme folder),
  list the eight `discard ...` scenarios as known differences in `ac4.test.mjs`, citing the answer.
- If "as the old app": place the Tab start at the end of the document after Discard, with tests for that.
- If "leave as is": list the scenarios as known differences; no source change.
- Then: full suite (`final.sh`), side by side (`sbs-run.sh`), pipeline green, reply to the reviewer, card to Ready for
  review with `--release`.

## Build, Discard as the old app, the card lead (ripley, lead-sandeep.kumar), 2026-12-28

This section supersedes the checkpoint above; nothing is open.

**Answer acted on** (RISC-Q158, sandeep.kumar): (b), copy the old app exactly; after Discard the place is lost. So the
blind reviewer's finding is answered by the person's decision, and the trial fix was not used.

**Change** (commit `1dda18b`): `confirm-leave.ts` repeats the navigation with `goto(to.url, { reset: false })`.
SvelteKit then leaves focus alone, so the Tab starting point stays at the end of the document, where the question was,
as in the old app. Scroll to the top comes from RISC-69's rule. Back followed by Discard, not measured before, already
agreed with the old app.

**Tests** (new file `e2e/risc-70-discard-focus.spec.ts`; no earlier test changed since `e2b1b48`):

| Run | Result |
|---|---|
| AC4 tests on the old app | 8 of 8 pass |
| Pipeline on the tests alone, `1491354` | 6 fail (the two Back tests pass), as intended: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52261663332 |
| With the change, AC2 test for a scrolled form added after it (`8755f3e`) | 9 of 9 pass on both apps; the 18 earlier RISC-70 tests pass |
| Mutant: no scroll to the top after a navigation (undone) | the new AC2 test and the three earlier AC2 tests fail |

**Full suite**, local, on `8755f3e` (`logs/final/`): acceptance 285, check and type check clean, build output 2, unit
3062, end-to-end 237, 167, 16, 19 and 15; 0 fail. The pipeline on the last commit is linked in the done comment.

**Side by side**: 57 scenarios per app (six more: Back then Discard, and the question open or cancelled), comparing
focus, address, scroll and next Tab (second Tab too in the Discard and Cancel ones). `ac4.test.mjs`, unchanged, passes.
Three fields differ, all only in the accepted spacing of the Tab target's text; the third is the account menu button
again, in a new scenario. Run on `1dda18b`'s source; `8755f3e` adds only a test.

**Known limit, chosen**: on a page with unsaved edits, a link then Discard still loses the keyboard user's place, as
in the old app.

## Verify, Verify (Tess), 2026-12-28

**Verdict: SEND BACK.** The app does what was asked on every path tried. Two parts of it, for the buttons that open another page, can break with every test green. One old/new scroll difference, which `main` also has, still needs the person's category.

Checked: main `a28be36`, head `51d59ab`, old app risc-lab `cba2465`. AC1 to AC5 were taken from the person's answers on the card, because the card file is closed to a verifier.

### Criteria

| Criterion | Test | Pipeline on `51d59ab` ([run 52264643809](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52264643809)) | Red run | Result |
|---|---|---|---|---|
| AC1 focus stays on the link, or Tab goes on from there | `e2e/risc-70-focus.spec.ts`, 8 tests | pass | [51384319077](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51384319077) | holds |
| AC2 the window still goes to the top | 3 tests there, 1 in `risc-70-discard-focus.spec.ts` | pass | none: `main` already does this | holds |
| AC3 the same for the buttons that open another page | 7 tests there | pass | 51384319077 | behaviour holds; **tests miss two breaks (below)** |
| AC4 old and new agree, Discard loses the place as in the old app | 8 tests in `risc-70-discard-focus.spec.ts`, and my side by side | pass | [52261663332](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52261663332) (6 of the 8; the two Back tests passed there already) | Discard agrees; **one scroll difference needs a category (below)** |
| AC5 existing tests unchanged, pipeline green | whole pipeline: 3062 unit tests; 237 + 167 + 16 + 19 + 15 browser tests | pass | - | holds; no existing test file changed. Since its red run the focus spec gained only the one wait the person agreed |

### What to fix: two breaks no test notices

Each fault was made in a throwaway clone, built, and run against both of the card's specs (27 tests, all passed). My side by side shows the difference in the browser.

1. **A notification that opens an alert.** In the old app and at the head, the next Tab lands on "Account menu". With any of these faults it lands inside the page, on the "Alerts" link, skipping "Account menu":
   - `src/lib/layout/keep-place.ts:38`, `if (` to `if (true || `
   - line 38, `&&` to `||`
   - line 58, `if (` to `if (false && `

   The only notification test uses "Case awaiting review", and checks only that Tab lands somewhere after the bell, which a control inside the page satisfies. A test is needed that opens an alert from a notification and expects "Account menu" focused after one Tab.
2. **Nothing holds focus after such a button.** In the old app and at the head nothing is focused once the new page is open. With line 44 or line 71 of the same file removed, focus stays on an unnamed `span`. Line 44 shows it for alert notifications; line 71 for Escalate, Draft SAR, Open case and a SAR list row. The tests look only at where the next Tab goes. A check that nothing holds focus is needed for both kinds.

### For the person, through the card lead: one difference with no category

Clicking the link of the page you are already on (sidebar or section tab), from a scrolled position: the old app leaves the scroll where it is, the new app goes to the top. 24 of 669 inputs, for example Alerts in the sidebar while on Alerts. `main` does the same, so this card did not cause it, but no answer accepts it and AC4 says old and new agree. Proposed: intended, keep the new behaviour.

### Side by side

Fresh clones and builds of `main`, the head and the old app, in Chromium, window 1440 x 500. For each input: address, page title, scroll position, what holds focus, and where the first and second Tab land.

- **Every control that changes the page.** 504 kinds of control on 21 pages were pressed in the old app, as admin, investigator, analyst and officer. The links, and the buttons and rows that changed the address, gave 669 inputs (click, and Enter where it applies). Head differs from old in 24, all the difference above; `main` differs in 445.
- **142 scripted paths.** Notifications, account menu, global search, transaction panel, Escalate, unsaved edits on four forms (Discard, Stay, Escape; by sidebar, page link and Forward), Back and Forward, two quick links, phone menu, typing in list searches, sign-out. Focus and scroll agree in all 134 that could be compared. In 8 the address differs: after refusing to leave on Forward, the old app's address bar shows the page not opened, the new app's shows the page you are on. `main` does the same; outside this card. The other 8 (refuse, then Forward again) cannot be repeated in the old app for the same reason.
- **Slow responses (350 ms).** 291 in-page and top-bar inputs and 134 of the paths: the same two groups and nothing else that repeats. Six customer-page inputs failed in the old app because my probe was too early, and agreed on a rerun of that page with a longer wait. One unsaved-SAR path once showed no question at the head; 40 repeats on each app all showed it.
- **Not compared:** white space inside names (the person accepted this). Transaction rows that show a time relative to now differ between runs made at different times.

### Sensitivity

43 faults: the whole change undone, each of the 9 changed existing files put back, and 33 one-line faults made by script in the added TypeScript.

- Undoing the whole change fails 23 of 27 tests; each file put back fails at least one.
- Of the 33, tests noticed 14 and missed 19. I put the 19 through 280 of my side-by-side inputs: 5 change what a user gets (the two breaks above) and 14 showed no repeatable effect there.

### Limits

- Chromium only. Firefox and Safari were not installed here and are not in the pipeline, and Safari treats focus on a clicked link differently.
- The old app was built with Node 24, not its usual Node 18, which my session could not start.
- I did not open the change's source. The fault script printed line numbers and the kind of edit only.
- The repository's own side-by-side test under `docs/cards/` was not read or run, because that folder is closed to a verifier.

## Build, after Verify, the card lead (ripley, lead-sandeep.kumar), 2026-12-29

Source unchanged since `51d59ab`. Verify's two test gaps are closed; its one uncategorised difference is asked.

**Tests** (new file `e2e/risc-70-place.spec.ts`, 8 tests, all AC3; no earlier test changed):

- A notification that opens an alert, and one that opens a case, by click and by Enter: nothing holds focus on the new
  page, and one Tab lands on "Account menu" (4 tests).
- Escalate, Draft SAR, a SAR list row and Open case: nothing holds focus on the new page (4 tests).

| Run (Chromium, local; logs in `.prime/tmp/RISC-70/logs/place-*.log`) | Result |
|---|---|
| New spec on the old app | 8 of 8 pass |
| All RISC-70 specs on the head | 35 of 35 pass |
| Fault: line 38 of `keep-place.ts`, `if (true \|\| ` | the 4 notification tests fail |
| Fault: line 38, `&&` to `\|\|` | the 4 notification tests fail |
| Fault: line 58, `if (false && ` | the 4 notification tests fail |
| Fault: line 44 removed | the 4 notification tests fail |
| Fault: line 71 removed | the 4 other tests fail |

Each fault was built and run on its own, then undone. These tests cover behaviour that already worked, so there is no
red pipeline run for them; the faults stand in for it.

**Side by side**, rerun: 57 scenarios per app, `ac4.test.mjs` passes, output identical to the committed one. It has no
scenario for a click on the current page's own link.

**The open difference.** From a scrolled page, a click on the link of the page already open (sidebar or section tab):
the old app leaves the scroll where it is, the new app goes to the top (Verify: 24 of 669 inputs). It comes from
RISC-69's shared rule in `src/lib/layout/scroll-to-top.ts` and is on `main`. No answer on RISC-69 or RISC-70 covers it,
so it is asked.

## Checkpoint (Build, 2026-12-29)

- Waits on: the person's answer on the click on the current page's own link.
- If "keep": add the scenario to `probe.ts`, list its `scrollY` as known in `ac4.test.mjs` citing the answer, and add a
  row to the pull request's known differences. No source change.
- If "copy the old app": in `scroll-to-top.ts` skip the scroll for a `link` navigation to the address already open;
  tests first; rerun RISC-69's scroll specs.
- Then: full suite, side by side (`sbs-run.sh`), pipeline green, card to Ready for review with `--release`.

## Build, the page already open, the card lead (ripley, lead-sandeep.kumar), 2026-12-29

The person answered RISC-Q159 with (b): copy the old app, so the scroll stays on a click on the link or tab of the page
already open. This replaces the Checkpoint above.

**The change** (commit `fd16119`). The old router ignored a navigation to the address already open.
`src/lib/layout/same-page.ts` recognises one: a link or a button's `goto` that ends on the address the address bar showed
before it. SvelteKit's own `from.url` cannot be used, because on lists whose filters are shallow navigations it keeps the
list's first address. Three places use it:

- `scroll-to-top.ts` (RISC-69's rule) does not scroll.
- `Topbar.svelte` and the shell's `+layout.svelte` do not close their menus.
- `keep-place.ts`: `openPage` turns SvelteKit's own scroll off for that address (a notification for the open alert).

**Decision I took: the menus.** The answer names the scroll only. The side by side showed that the old shell closes the
account menu, search results and phone menu when a navigation ends, so after an ignored one they stay open with focus on
the link. The new app closed them and lost the focus. AC1 (focus where the old app leaves it, on the link while it is
still on the page) and AC4 (old and new agree) decide this, so the old app is copied. On a phone this means that tapping
the current page's link leaves the menu open over the page. To undo only this, remove the `samePage` line in
`Topbar.svelte` and in the shell's `+layout.svelte`, with the three menu tests.

**Tests**: new file `e2e/risc-70-same-page.spec.ts`, 15 tests (AC4 12, AC2 3). No existing test file on `main` is
changed, and no earlier test of this card.

| Run | Result |
|---|---|
| Old app | 15 of 15 pass |
| Pipeline before the fix, [52471981723](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52471981723) on `6a587d4` (first 12 tests) | 10 fail, all in the new file; 247 pass |
| Pipeline before the fix, [52473662301](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52473662301) on `5af6f75` (all 15) | 13 fail, all in the new file; 247 pass |
| After the fix, local: the RISC-70, 69, 57 and 15 specs | 135 of 135 pass |
| After the fix, local: acceptance, check, e2e type check, build, build output, unit (3062) | pass |

The two that pass before the fix are the AC2 guards: a list's own link after paging still goes to the top. The first
version of the fix broke the alerts one, which is why the address bar is read.

The full end-to-end suite did not run locally: port 4317 was held by a process outside this card, which I left alone.
The pipeline on the last commit is its proof; the run is linked in the done comment.

**Sensitivity**: eight one-line faults, each built and run alone against the new file, then undone.

| Fault | Tests that fail |
|---|---|
| scroll rule always scrolls | 12 |
| nothing counts as the same page | 13 |
| every link counts as the same page | 4 |
| links only, not buttons | 1 (notification) |
| SvelteKit's `from.url` instead of the address bar | 1 (alerts after paging) |
| `openPage` keeps SvelteKit's scroll | 1 (notification) |
| top bar menus close | 2 |
| phone menu closes | 1 |

**Side by side**: 76 scenarios per app (19 new: sidebar links, section tabs, account menu, phone menu, notification).
`ac4.test.mjs` passes, comparing focus, address, scroll and next Tab. It leaves out the spacing inside the next Tab's
text (4 fields, accepted in RISC-Q150) and the scroll after Back (RISC-Q147). Two earlier runs failed and are not
counted: one probe step clicked without focusing the control, which a person's click does in Chromium, and one run
overlapped a rebuild of the app.

Limits: Chromium only. An ignored click in the old app also does not reload the page's data; that is not compared here.

## Verify, Verify (Tess), 2026-12-29

Verdict: every criterion holds. Checked main `a28be36` against head `5640556`, and both against the old app (`risc-lab` main, built with Node 18). The only commit after `5640556` is this section.

Sources: the criteria as summarised in the person's answered question (this file was not read), the four answers, the pipeline, and my own runs. The side-by-side was judged first; the changed lines were read only afterwards, to place the mutants.

### Criteria

Pipeline on `5640556`: [run 52476792194](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52476792194), success, no retries: 3062 unit tests; 260, 167, 16, 19 and 15 e2e tests. All 50 tests of this card passed there. The same 50 also pass against the old app, so they state its behaviour.

| Criterion | Tests (`e2e/`) | Red run | Result |
|---|---|---|---|
| AC1 focus stays on the link, or Tab goes on from there | `risc-70-focus` AC1 (8) | [51384319077](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51384319077), 15 failed | Holds |
| AC2 the window goes to the top | `risc-70-focus` AC2 (3), `risc-70-discard-focus` AC2 (1), `risc-70-same-page` AC2 (3) | kept behaviour; my mutant "never scrolls to the top" fails it | Holds |
| AC3 the same for the seven buttons | `risc-70-focus` AC3 (7), `risc-70-place` AC3 (8) | 51384319077 (the first seven); my mutant "bell loses the place" fails four of the later eight | Holds |
| AC4 old and new agree | `risc-70-discard-focus` AC4 (8), `risc-70-same-page` AC4 (12); my side by side | same page: [52473662301](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52473662301), 13 failed; Discard: my mutant "Discard as main did" fails 6 | Holds, see below |
| AC5 existing tests unchanged, pipeline green | no existing test, config or workflow file in the diff | | Holds |

The pipeline does not run the old app, so the comparison itself (AC4) rests on side-by-side runs outside it.

### Side by side

Own probe, Chromium, 835 records per app: 829 usable, 6 unusable in every app (they ask for a second search result that does not exist). Each case records address, scroll, open menus, focused control, the next two Tab stops, the stop before, and page errors.
Inputs: every sidebar link from 20 pages, all section tabs, one link of each address shape inside each page, account menu, search, notifications, the seven buttons, Discard / Keep / Escape on an edited form, Back and Forward, paging and filters, odd addresses, modified clicks, quick double clicks, a phone. By mouse, by Enter and by script; from a scrolled page.
Not compared: white space inside control names (the accepted spacing difference), names past 40 characters, and the page-title announcement (kept by the person's answer).

| Comparison | Differ |
|---|---|
| old against main | 440 |
| old against head | 8 |
| old against head, 250 ms data latency | 7 |

In the latency run one job on head (54 tab cases) stopped on a page-load timeout while this computer's disk was full; rerun alone, all 54 equal the old app.

The differences left:
1. Seven (six with latency): notifications, Draft SAR, Open case and a SAR row, activated by a script with no focus or pointer. The next Tab goes on in the new page; in the old app it starts at the top. With a mouse or a key, which is what a person does, old and new agree. A limit of the probe's input, not a finding.
2. One: from a scrolled page, a link to another page, then the current page's own link before the other page has opened. The new app keeps the scroll; the old app ends at the top, because it had opened the other page already. This follows the person's answer (the scroll stays on the link of the page already open), and is named in the accept question. It depends on timing.

Extra: Discard from a rule and from onboarding, and Keep editing / Escape after a notification: old and head agree in all.

### Sensitivity

20 mutants of my own on a clone of head, run against the 100 tests of RISC-70 and RISC-69 (baseline: 100 pass). 18 were caught:
- undoing the link rule (21 tests fail); each of the seven buttons back to a plain navigation (each caught); Discard as main did; same page scrolls; never scrolls; menus close on the same page (top bar, phone); same-page check loosened to ignore the query, or narrowed to links or to buttons; the place put first in its parent; a button to the same page resets.
- Two in `keep-place.ts` were not: skipping the "control still in the page" branch, and skipping the "place was in the page's content" branch. The full probe on each gave head's results in all 829 usable cases but the timing-dependent one above. Set aside as equivalent: no input I found reaches a difference.

### Gaps outside the criteria

- Only Chromium was run, here and in the pipeline. Safari and Firefox place focus differently after a mouse click on a button.
- No screen reader was run.
