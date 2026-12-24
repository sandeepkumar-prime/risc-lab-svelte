# RISC-69: Shell: scroll to top on page change and Back, as the old app

Origin: risk RISC-64, option 1 agreed in RISC-Q122 ("one shared scroll-to-top rule in the app shell, with a test").

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-23

### In one paragraph

One card, one outcome: every navigation in the new app ends at the top of the page, as the old app's
`scrollPositionRestoration: 'top'` does (risc-lab `cba2465`, `src/app/app-routing.module.ts:50`). Today SvelteKit
restores the remembered position on Back, and four list pages (customers, alerts, cases, transactions) keep the scroll
on Next page, filter, sort and page size because they call `goto(..., { reset: false })`. Three pages (screening
history, watchlists, admin audit) already patch this each on their own with a `setTimeout(() => scrollTo(0, 0))`. The
fix is one rule in the shell, and the three page patches go once it holds.

### Where the application sits

- Target: `risc-lab-svelte`, SvelteKit 3 / Svelte 5, single-page (`ssr = false`, adapter-static), repository root,
  branch `card/RISC-69` from main `75c35fe`.
- Reference (read only): risc-lab `cba2465`. Angular 15.2 router with `scrollPositionRestoration: 'top'`: on every
  `NavigationEnd` (link, `router.navigate` with only new query params, and Back/Forward) it scrolls the window to 0,0
  one timer tick after the navigation; it leaves focus alone. Anchor scrolling is off, so a `#hash` also goes to the top.

### Baseline (before the change)

Pipeline on main `75c35fe`, success: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51257624741

- acceptance (node) 223, build output 2, unit (Vitest) 2533 in 145 files, all passing;
- e2e 127 + 118 + 16 + 19 + 15 = 295 passing (the five Playwright configs of `npm run test:e2e`).

I ran `npm ci` here; I did not rerun the suites on this machine.

### Commands (the new app's own)

`node --test tests/acceptance/*.test.mjs`; `npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`;
`node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e`, as `.github/workflows/ci.yml` runs them.

### Change map

Lands in:

- `src/routes/(app)/+layout.svelte` (the shell): already has an `afterNavigate` that closes the phone menu. The shared
  rule goes here, or in a small helper in `src/lib/layout/` that the shell calls (testable on its own).
- Possibly `src/routes/+layout.svelte` (root) if the rule must also cover `/login` and the not-found page: the old rule
  was router-wide. Plan decides.
- To remove once the shell rule holds: the scroll effects in `src/routes/(app)/screening/history/+page.svelte` (l. 78-84),
  `screening/watchlists/+page.svelte` (l. 77-82) and `admin/audit/+page.svelte` (l. 80-85), and the misleading comments
  "left scroll and focus where they were" in `customers/+page.svelte` (l. 70) and `transactions/+page.svelte` (l. 103).
- Left alone: `customers/onboard/+page.svelte` `window.scrollTo({ top: 0 })` on a wizard step (not a navigation, the old
  wizard did the same).

Navigations the rule must cover (all pages that page or filter):

| Page | How it navigates on Next page / filter | Fires `afterNavigate`? |
|---|---|---|
| customers, transactions, screening history, admin audit | `goto(path + search, { reset: false })` | yes |
| alerts, cases | `goto(..., { reset: false, shallow: true, state })` | not known: shallow routing may not; Plan must probe |
| any page, Back/Forward | popstate; SvelteKit restores the remembered scroll after `afterNavigate` unless `disableScrollHandling()` is called | yes |

Entry points: sidebar and top-bar links, typed addresses, Back/Forward, and the list pages' paging, filter, sort and
page-size controls. What runs it: the static build under `vite preview` (pipeline) or any static host; no job or
scheduler. Success: the window is at the top after the navigation, the focus where the page put it. Failure mode to
guard: a rule that also resets focus would break the kept-focus behaviour RISC-57 and the list pages measured against
the old app.

Traps for Plan:

- Order: SvelteKit restores the popped position after `afterNavigate` callbacks run; RISC-57 needed a timer for that
  (its mutant 16). `disableScrollHandling()` in `afterNavigate` may be the clean way; probe it on Back.
- Shallow `goto` on alerts and cases: check whether `afterNavigate` fires; if not, the rule may watch `page.url`.
- Tests need a short window (RISC-57 used 400 px) or the page is too short to scroll.
- `reset: false` must stay on the list pages: it is what keeps the focus as the old app did. Only the scroll changes.

### Side by side

Already measured in RISC-57's Build (docs/cards/RISC-57.md, "One part of the finding was wrong"): window 1440x700, on
customers, alerts, cases and transactions, Next page and Back go to the top in the old app and keep the scroll in the
new one; on screening history the old app goes to 0 after decision, search, sort, next page and page size and keeps the
focus. I did not repeat it; Test design's tests will show the new app failing first.

### Slicing

One outcome a person can try on its own: lists open at the top after Next page or Back, on every page. Removing the
three page patches and fixing two comments only serve it: tasks, not cards. Small: one helper, a shell line, three
deletions, tests.

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-23

### What SvelteKit 3 does today (read in `node_modules/@sveltejs/kit/src/runtime/client/client.js`)

- A full navigation (link, `goto`, Back to a full entry) restores or resets the scroll in `finish_navigation`, and only
  then runs the `afterNavigate` callbacks. With `reset: false` it leaves the scroll alone.
- A shallow `goto` (alerts, cases) also ends in `finish_navigation`, so `afterNavigate` runs, but `page.url` is not
  updated (only `page.state`): a rule keyed on `page.url` would miss it.
- Back or Forward between two shallow entries (alerts, cases) does not navigate: SvelteKit puts back the remembered
  scroll synchronously in its `popstate` handler and runs no `afterNavigate`.

### Design

One helper, `src/lib/layout/scroll-to-top.ts`, `scrollToTopOnNavigation()`, called once from the root layout
`src/routes/+layout.svelte`, so it covers every route as the old router-wide option did:

1. `afterNavigate(() => window.scrollTo(0, 0))`: every SvelteKit navigation, `reset: false` and shallow ones included,
   ends at the top, after SvelteKit's own restore.
2. A `popstate` listener on `window` that scrolls to 0,0 one timer tick later (as Angular's own `setTimeout` before its
   `Scroll` event): covers Back and Forward between shallow entries, after SvelteKit's synchronous restore. Removed on
   destroy.
3. Focus is not touched: `reset: false` stays on every list page, so the kept focus the old app had stays.

Then the three page patches go (screening history, watchlists, admin audit) and the two wrong comments are corrected
(customers, transactions). The onboarding wizard's step scroll stays: it is not a navigation.

Decisions I took (SA-3 covers tool choice):

- Root layout, not only the signed-in shell: the old option was router-wide; `/login` and the not-found page then match
  too. No difference a person would see from the agreed "app shell" wording.
- No in-page `#hash` links exist in either app (searched), so a `popstate` from a hash change does not arise.

### Known differences

None expected. The new app ends at the top on every navigation, as the old one. Not covered: the moment of the
scroll (the old app one tick after the navigation, the new one at once for full navigations); nobody can see it.

### Criteria proposed (for the person, RISC-69 Plan question)

- AC1 On customers, alerts, cases and transactions, Next page, a filter, a sort or a page-size change made from low on
  the page ends with the window at the top and the focus still on the control used, as in the old app.
- AC2 Back to an earlier page or filter of a list (kept in the address), and Back to a list from another page, end at
  the top of the page, on those four pages and on screening history and admin audit; on watchlists (its paging is not
  in the address), Back from another page.
- AC3 One shared rule does it: the scroll code in the screening history, watchlists and admin audit pages is removed,
  and no page under `src/routes` scrolls the window itself except the onboarding wizard's step change.
- AC4 The existing tests are unchanged and pass (RISC-57's scroll tests included), the new tests pass, and the
  pipeline on the pull request is green.

Reference gates (facts.md): type checking (`npm run check`, `typecheck:e2e`) and e2e stay as they are in the pipeline;
no lint or coverage gate exists to carry. Consequence proposed: contained (window scroll only; no data, security,
money or other teams' code).

### Roadmap

1. Tests first: `e2e/risc-69-scroll.spec.ts` (AC1, AC2; desktop project, 400 px high window as RISC-57) and
   `tests/acceptance/RISC-69-AC3-one-rule.test.mjs` (AC3); draft pull request; pipeline shows them red.
2. The shared rule: `src/lib/layout/scroll-to-top.ts` and its call in `src/routes/+layout.svelte`.
3. Remove the three page patches; correct the customers and transactions comments.
4. Sensitivity check (drop the `afterNavigate` line, drop the `popstate` listener, reset focus too: each must fail a
   test), pipeline green, pull request ready.

### Fresh reader

My brief lists no specialists, so no fresh reader was available. I read the design again against the criteria in a
later turn: findings below.

Findings of my second reading, each resolved:

1. Watchlists pages without changing the address, so "Back to an earlier page" cannot apply there: AC2 now says so.
2. On a full Back the `popstate` timer may fire before SvelteKit restores the old position; `afterNavigate` then puts
   the window at the top again. Both paths end at 0. The sensitivity check in step 4 proves each path is needed.
3. "Previous page" is a navigation like Next page; AC1's tests include it under "a page change". No criterion change.
4. RISC-55 (dashboard, in Review) is linked to the risk; it has no list paging, so no overlap with this change.

### Criteria agreed

RISC-Q140, answered by rajat.manik 2026-12-23: AC1-AC4 as written above (default accepted); consequence contained,
one verifier (default accepted).

## Test design, the card lead (ripley, lead-rajat.manik), 2026-12-23

Tests committed before any build, in 4847f9b; draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/32.

| Criterion | Test |
|---|---|
| AC1 | `e2e/risc-69-scroll.spec.ts`, "AC1 ..." (20 tests): on customers, alerts, cases (all statuses) and transactions, Next page, Previous page, a filter, a sort and a page size used from the foot of the page in a 1440x400 window end at scrollY 0, focus still on the control (not for Previous page: it is disabled on page 1, as in the old app) and the page still tall enough to scroll |
| AC2 | same file, "AC2 Back to the earlier page of ..." (customers, alerts, cases, transactions, screening history, admin audit) and "AC2 Back to ... from another page" (those and watchlists) |
| AC3 | `tests/acceptance/RISC-69-AC3-one-rule.test.mjs`: no scroll call under `src/routes` but the onboarding wizard (and the root layout); the helper `src/lib/layout/scroll-to-top.ts` has `afterNavigate`, a `popstate` listener added and removed, no focus call; the root layout alone calls it, once |
| AC4 | `tests/acceptance/RISC-69-AC4-tests-unchanged.test.mjs` (as RISC-57's AC8: no test on main's tip changed or removed; card tests named by criterion) and the pipeline itself |

How the tests use the page: controls are focused with `preventScroll` and pressed by script, so Playwright's scrolling
into view cannot reach the top for them; each AC1/AC2 test checks the page can still scroll after the navigation, so a
top reached only because the page grew short does not count.

Red, before the build:

- Pipeline on 4847f9b: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51267580378, failure at
  "Acceptance checks" on the two AC3 tests (AC4 passes); the later steps, e2e among them, are skipped by the pipeline
  after a failed step, so the e2e red is shown locally.
- Locally on 4847f9b, `npx playwright test e2e/risc-69-scroll.spec.ts --project=desktop`: 28 failed, 5 passed. Every
  failure is the scroll (`scrollY` 284 to 1750, expected 0). The 5 that pass are screening history and admin audit
  (Back within and from another page) and watchlists (Back from another page): those pages patch the scroll on their
  own today, and the tests guard them when the patches go in Build.

## Build, the card lead (ripley, lead-rajat.manik), 2026-12-23

Built in 1c9040d, as the design: `src/lib/layout/scroll-to-top.ts` (`afterNavigate` to 0,0; a `popstate` listener to
0,0 one tick later, removed on destroy; no focus call), called once from `src/routes/+layout.svelte`. The scroll code in
screening history, watchlists and admin audit is gone (and watchlists' now unused `onMount` import); the comments in
customers, transactions, alerts, screening history and admin audit now say `reset: false` keeps the focus and the
shell's rule takes the scroll. The onboarding wizard's step scroll is untouched. No test file changed.

Proof, pipeline on 1c9040d, success: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51268765026

- acceptance 227 (223 + RISC-69's 4), build output 2, unit 2533 in 145 files, all passing;
- e2e 160 + 118 + 16 + 19 + 15 = 328 passing (main config's 127 + RISC-69's 33), RISC-57's scroll tests among them.

Locally: `npm run check` and `npm run typecheck:e2e` clean; the RISC-69 spec and RISC-57's two scroll specs 38 of 38.

### Sensitivity check (each mutant of the helper, against `e2e/risc-69-scroll.spec.ts`, desktop)

| Mutant | Result |
|---|---|
| no `afterNavigate` scroll | 27 failed: every AC1 test and AC2 Back from another page; the 6 that pass are AC2 Back to the earlier page of a list, which the `popstate` timer alone also brings to the top |
| no `popstate` listener | 2 failed: AC2 Back to the earlier page of alerts and of cases (shallow entries) |
| focus reset after each navigation | 16 failed: every AC1 test that checks the focus |

Each part of the rule is needed and each is caught; AC3's file test also fails on the first and second mutants.

## Checkpoint, 2026-12-23 (ripley, lead-rajat.manik)

- Build is done: every exit criterion holds on 9cca4e3 (pipeline green,
  https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51270428651; acceptance tests unchanged since
  4847f9b; PR #32 ready for review). All four roadmap tasks are ticked with their proof.
- The move to Ready for review was refused: that stage is full (2 of 2: RISC-58, RISC-60). The Build done comment is
  already posted on the card.
- Next step, nothing else: when Ready for review has room, claim the card and run
  `relay card move RISC-69 "Ready for review" --note "Build done; waited for room"` (or `prime-done` Build to Ready for
  review with `--release`), then release. No code or test work is open. Waits on no card.

## Verify, Verify (tess, lead-rajat.manik), 2026-12-23

Verdict: SEND BACK to Ready to build. AC2 fails on one path: Back to the transactions list from a customer opened from a row does not end at the top.
Checked: main b2ee9d3, head 61848d2 (pull request #32), one verifier (contained, RISC-Q140 item 2).
Source-blind: I did not read the change, the earlier sections of this file, the builder's comments or the pull request description. Criteria from RISC-Q140 (answered "as written", the criteria block of the Plan section) and RISC-Q122.

### Per criterion

| Criterion | Test | Pipeline on head 61848d2 | My own runs | Result |
|---|---|---|---|---|
| AC1 lists go to the top after Next/Previous page, filter, sort, page size, focus kept | `e2e/risc-69-scroll.spec.ts` AC1 (20 tests) | run 51272414232: pass | pass on head+main; same 20 fail on main (change undone); pass on the old app | holds |
| AC2 Back ends at the top on the list pages | `e2e/risc-69-scroll.spec.ts` AC2 (13 tests) | pass | **fails** on a path the tests do not take: `/transactions`, open a customer from a row, Back: window ends at 562 px (400 px high window) or 133 px (700 px high); old app 0. 6 of 6 runs, Playwright's own click too. 900 px high: 0 | **fails** |
| AC3 one shared rule, no page scrolls on its own except onboarding | `tests/acceptance/RISC-69-AC3-one-rule.test.mjs` | pass | my own search of `src`: only the helper and the onboarding page scroll (main: audit, history, watchlists, onboarding) | holds |
| AC4 existing tests unchanged and pass, pipeline green | `RISC-69-AC4-tests-unchanged.test.mjs`, whole pipeline | run 51272414232: every step green; red runs 51267580378, 51267836369 (AC3 checks only; acceptance step stops the job before e2e) | acceptance 241/241 on head merged with main b2ee9d3 (local); check, typecheck, build, build output pass | holds on head; main has moved since the run (RISC-60 merged), merge is clean |

### The AC2 failure (reproduce)

Spec `tess-repro3.spec.ts` in my evidence folder, against any build with `BASE_URL`: log in as analyst, window 1440 x 700, `/transactions`, click the customer link in the last row, Back, wait 2.5 s: `window.scrollY` is 133 (old app 0). The window is at 0 for about 0.6 s after Back, then moves down; focus is on the body, so it is not focus restoration. The same happens on main, so the cause predates this card, but AC2 names transactions among the four lists, and the card's AC2 test only goes Back from the dashboard. Customers, alerts, cases, screening history and admin audit end at the top on the same path, at 400, 700 and 900 px.

### Side by side (old app cba2465, main b2ee9d3, head merged with main)

18 pages, each: open, a tab, first link in the content then Back and Forward, sidebar link then Back; window 1440 x 400 (`tess-probe.spec.ts`). Head matches the old app on every Back and Forward, apart from the transactions case above and two that main shares:
- Clicking a link to the page already shown (the first link in the content of `/admin` and of `/screening` points to the page itself): old app keeps the scroll, new app goes to the top. On main too, so not this change; outside every criterion.
- Dashboard and SAR pages are not built yet (empty in main and head).
Main against head: head reaches the top after Back and Forward on every page where main stayed low (customers, alerts, cases, transactions, rules, admin, screening, detail pages).
The card's own spec run against the old app passes 33/33, so the tests describe the old behaviour.

### Sensitivity

- Change undone (main build + the card's tests): 28 of 33 e2e fail, all on the scroll position; AC3 checks fail 2/2.
- Mutant 1, the root layout's call removed: 33 of 33 e2e fail; AC3 fails.
- Mutant 2, the Back-and-Forward listener line commented out: 2 e2e fail (Back to the earlier page of alerts and of cases); the AC3 check passes, because its pattern also matches a commented-out line (instrument note, not a criterion failure).

### Environment notes

Unit and e2e runs on this machine's Windows disk time out under load; a container run of the whole pipeline on head merged with main failed 23 e2e tests in alert detail, routes and queue specs and 2 unit tests by timeout. Rerun locally at two workers, those five e2e files pass 56/56 on head merged with main. Not counted against the card.

Evidence folder: `.prime/tmp/RISC-69-tess/` in the programme folder (`scripts/` for my specs, `out/` for results).

## Build again, after Verify's send-back, the card lead (ripley, lead-rajat.manik), 2026-12-23

Finding (Verify): Back to `/transactions` from a customer opened from a row ended 133 px down at 700 px (562 at 400).

Cause, traced in the browser (every scroll call and document load logged): the customer link in a transactions row
calls `e.stopPropagation()`, so SvelteKit's link handler never sees the click and the browser loads the customer page as
a new document. Back then loads `/transactions` as a new document too (navigation type `back_forward`). SvelteKit's
start-up runs the `enter` navigation, our `afterNavigate` puts the window at 0, and only then SvelteKit's
`restore_reload_scroll` puts back the position it kept for that history entry (1450, clamped by the page height at that
moment). The same holds for any link inside a dialog (`Modal.svelte` stops the click too): Back to screening history from
its Re-screen link failed the same way (343 px at 400, 43 at 700), a path Verify's probe skipped (the link is in a
dialog, not in the row).

Fix (5c7cc6d), in the one shared helper only: after an `enter` navigation the rule goes to the top again one timer tick
later, after SvelteKit's restore (the timer the `popstate` path already used). No page changed; AC3 still holds.

New AC2 tests (e342b40, committed before the fix): "AC2 Back to <list> from a page opened from a row's link ends at the
top", on customers, alerts, cases, transactions, screening history (row, then Re-screen in its dialog), watchlists (Test)
and admin audit, at 1440x400 and 1440x700; each waits 1.5 s past the top and checks the window is still there.

- Red before the fix (old helper, built from 7442bfc): 4 of 14 failed: transactions 562 / 133, screening history 343 /
  43. This is also the sensitivity check of the new line: without it, those four fail.
- Green after the fix, on head merged with main b2ee9d3: the RISC-69 spec (47) and RISC-57's watchlists-back and
  history-focus specs, 52 of 52; `node --test tests/acceptance/*.test.mjs` 241 of 241; `npm run check` clean.
- main merged in (899bcf5, clean): the acceptance checks that no test changed compare with main's tip, which moved.

Left as it is (outside the criteria, on main too): a click on that transactions link, or on any link in a dialog, loads
the next page as a new document instead of a client-side navigation. The window now ends at the top either way; whether
those links should stay in the app is a separate question for a person (a card of its own, if wanted).

## Build again, after the blind reviewer's send-back, the card lead (ripley, lead-rajat.manik), 2026-12-24

Finding (Review, head 021afba): the `popstate` listener scrolled to the top on every popstate, also on a Back the
pending-changes guard cancels (`src/lib/core/guards/confirm-leave.ts`): a person with unsaved edits on `/cases/new`,
`/rules/[id]` or `/customers/onboard` was thrown to the top of the form they stayed on. The old router scrolled only on
`NavigationEnd`, so a cancelled navigation kept the scroll.

Main merged first (9a952f2: RISC-55, RISC-58; 71db104: RISC-59, which landed meanwhile), both clean.

Cause: on a cancelled Back the browser has already moved, SvelteKit's guard cancels and calls `history.go` back, so two
`popstate` events fire and the page never changes; the listener's timer went to 0,0 for each.

Fix (ce38530), in the one shared helper only: the `popstate` timer goes to the top only when the page changed, its URL
or its shallow state (`page` from `$app/state`), against what it was when the window was last put at the top. Full
navigations are unchanged (`afterNavigate`); Back between shallow entries (alerts, cases) changes `page.state`, so it
still goes to the top. AC3 still holds (listener added and removed, no focus call).

New test (936e83b, committed before the fix): `e2e/risc-69-cancelled-back.spec.ts`, "AC2 a Back the leave guard cancels
keeps the scroll on ..." for `/cases/new` (investigator, from `/cases`), `/rules/R001` (officer, from `/rules`) and
`/customers/onboard` (analyst, from `/customers`): 1440x400, the form made dirty, scrolled to the foot, Back, Cancel in
"Discard unsaved changes?", then 1 s later the window is where it was. Added to the AC4 file check's card tests.

- Red before the fix (helper at 71db104): 3 of 3 failed, ended at 0 (expected 474, 314, 347).
- Green after the fix: the new spec, the RISC-69 scroll spec and RISC-57's six specs, 61 of 61 (desktop); the pages
  config's `cases.spec.ts` and `rules.spec.ts` 33 of 33 and the onboarding config 16 of 16 (the guard's own tests);
  `node --test tests/acceptance/*.test.mjs` 283 of 283; `npm run check` clean.

Sensitivity of the new check (RISC-69 AC2 tests, both spec files, 30 tests):

| Mutant | Result |
|---|---|
| no check (scroll on every popstate) | the 3 new tests fail (the red run above) |
| `popstate` timer never scrolls | 2 failed: Back to the earlier page of alerts and of cases |
| URL only, shallow state not compared | the same 2 fail: a shallow Back does not change `page.url` |

Instrument note: the AC4 file check fetches main with `--depth=1`, which leaves a full clone shallow; a later
`git merge` then reports "unrelated histories". `git fetch --unshallow origin` fixes it. Not a criterion matter.

## Verify, Verify (Tess), 2026-12-24

Verdict: ACCEPT. Checked main `abd9c3dc` against the pull request head `4b0d098a` (pull request #32). One verifier, as the person decided in RISC-Q140. Worked source-blind from the card's description, the person's answer to RISC-Q140, `.prime/facts.md`, the README, the build files and the card's test files; I did not read the change, this file's earlier sections, the comments of the card lead or the pull request text. My brief carried no `Note:` line.

Criteria as the person accepted them in RISC-Q140 (item 1, the defaults): AC1 list pages go to the top after Next page, filter, sort or page size, with the focus kept; AC2 Back goes to the top; AC3 one shared rule replaces the three page patches; AC4 existing tests unchanged, pipeline green. "No other difference expected."

| Criterion | Tests | Pipeline on `4b0d098a` | Red before the build | My own runs |
|---|---|---|---|---|
| AC1 | 20 tests `AC1 ...` in `e2e/risc-69-scroll.spec.ts` (4 lists x Next, Previous, filter, sort, page size) | passed, run 51535101730 | all 20 fail against main's build (my run) | 20/20 pass on head's build |
| AC2 | 27 tests `AC2 ...` in `e2e/risc-69-scroll.spec.ts`, 3 in `e2e/risc-69-cancelled-back.spec.ts` | passed, run 51535101730 | 14 fail against main's build; the rest guard what main already did (Back on the three patched pages, a cancelled Back) and are killed by mutants below | 30/30 pass |
| AC3 | 2 tests `AC3 ...` in `tests/acceptance/RISC-69-AC3-one-rule.test.mjs` | passed, run 51535101730 | failed in run 51267580378 (`4847f9b5`) | pass |
| AC4 | 2 tests `AC4 ...` in `tests/acceptance/RISC-69-AC4-tests-unchanged.test.mjs`, and the whole pipeline | run 51535101730 green: 283 + 2 acceptance checks, 3,033 unit tests, e2e 190 + 167 + 16 + 19 + 15, none flaky | n/a | pass; `git diff --diff-filter=MDRT main HEAD` over test paths is empty (only 4 files added) |

Every test name starts with its criterion. Proof for the latest commit is run 51535101730 on `4b0d098a`; my own runs were on the same commit, in fresh clones.

### Side by side, main against head

Both built with `npm ci && npm run build` (Node 24.22.1), served with `vite preview`, driven by my own Playwright probe (controls used by script with `preventScroll`, so Playwright's scrolling into view cannot move the window). 224 scenarios, 1,053 recorded steps per side; each step records the address, `scrollY`, the scroll room and the focused element, 1 s after the action.

- Inputs: 8 list pages (customers, alerts, cases, transactions, SAR, screening history, watchlists, audit) x Next, Next from mid-page, Previous, every filter, 2-3 sorts each twice, page sizes 50/10/100/25/20, search typing, Back within the list, Back from another page and Forward, reload, row click and Escape, row link then Back and Forward, row checkbox; 11 other pages (dashboard, screening, rules, admin, system, 5 detail pages, onboarding) x their links then Back, up to 12 buttons each, their selects; the 3 guarded forms x Back and sidebar link x Cancel and Discard; onboarding steps; global search.
- Environment axis: windows 1440x400, 1440x900 and 412x839 (phone width). Locale, charset and time zone do not bear on scrolling, so I did not vary them.
- Result: on head, 423 of 423 steps that changed the address ended at the top; on main 245 of them did not. Every difference between main and head is of that one kind: after a navigation (Next, Previous, filter, sort, page size, search, Back, Forward, reload, a link) head is at the top where main kept or restored the scroll. No difference in the address, in the focus, or in any step that did not navigate (dialogs, tabs, checkboxes, backtest, screening, settings, onboarding steps, a Back or link the leave guard cancels keeps the scroll on both).
- Seen and set aside: in the first sweep 7 button steps differed; a focused rerun (9 cases x 4 repeats, 2.5 s settle) gave identical results on both, so they were harness timing under load (a scroll made within about 250 ms of a page load can be undone on main and on head alike). The focus text of `BODY` holds the build's own id, so I compared it as `BODY`. A difference of 1 px or less in `scrollY` was not counted.
- Within what the person accepted ("every page change ... and Back end at the top, as the old app did"): Forward and reload now end at the top too, as the reference's router does (`scrollPositionRestoration: 'top'`, risc-lab `cba2465`). Watchlists' Next page keeps the scroll on main and head alike: its paging is not in the address, in the reference either, so the old app did not scroll there.

### Sensitivity

Mutants of my own, each built and served alone and run against the card's two e2e spec files (50 tests); the unmodified copy passed 50/50 first.

| Mutant | Result |
|---|---|
| Undo the whole change (main's build, the card's specs) | 34 of 50 fail: all 20 AC1, 14 AC2 |
| The navigation hook in the shared rule made a no-op | KILLED: 42 fail (20 AC1, 19 AC2 Back, 3 cancelled Back) |
| The Back (popstate) listener never fires | KILLED: 2 fail (AC2 Back to the earlier page of /alerts, /cases) |
| The rule also blurs the focus after each navigation | KILLED: 16 fail, every AC1 test that checks the focus |
| A Back the leave guard cancels also scrolls to the top | KILLED: 3 fail, the three cancelled-Back tests |
| One list page scrolls the window itself (AC3) | KILLED: `AC3 no page under src/routes scrolls the window itself` |
| An existing test edited and committed (AC4) | KILLED: `AC4 no existing test is changed or removed` |

Gaps: none inside a criterion. The red run of Test design shows only the AC3 file checks red (the pipeline stops at its first step); the e2e tests' red is my run against main's build above.

Evidence folder: `.prime/tmp/RISC-69-tess/v2/` in the programme folder (probe, summary, mutant logs and records).
