# RISC-72: Visible text of the migrated pages matches the old app (no lost spaces)

Origin: risk RISC-68 (raised from RISC-36's Verify finding on the counterparty country chips), option 1 agreed in
RISC-Q131: "compare the visible text of the migrated pages with the old app and fix what differs", with tests.

## Assess, the card lead (ripley, lead-rajat.manik), 2026-12-24

### In one paragraph

One card, one outcome: a person can trust that no migrated page shows its words or symbols run together where the old
page had a space. Svelte 5 trims whitespace at the start and end of an element's content, where Angular (with
`preserveWhitespaces` off) keeps it; Angular drops whitespace-only text between elements, where Svelte keeps one
space. Earlier cards hit both (RISC-12 ` *`, RISC-27 `Structuring31`, RISC-36 chips, RISC-53 middle dot, RISC-61
You chip) and fixed each where a test or verifier saw it. A side-by-side sweep of 324 page states on both apps today
finds **no whitespace difference left**. So the card's work is mostly the guard: a committed test that compares the
new app's visible text, whitespace kept, with a record from the old app, and fixes for anything it finds.

### Change readiness

Proceed with review (`prime:change-readiness`, intent with `playwright.config.ts` and the alerts detail page as the
files in scope): no assessment of these areas, the CI gate and a mutation canary were not measured, and the head is not
built yet. It notes `playwright.pages.config.ts` usually changes with `playwright.config.ts`. Nothing here blocks the
card; the blind review and the sensitivity check answer the unmeasured parts.

### Where the application sits

- Target: `risc-lab-svelte`, SvelteKit 3 / Svelte 5, single-page (adapter-static), repository root, branch
  `card/RISC-72` from main `ac90d16`.
- Reference (read only): risc-lab `cba2465`, Angular 15 (no `preserveWhitespaces` in `angular.json` or
  `src/main.ts`: Angular's default, off). Served for the sweep from a scratch clone, never the person's copy.

### Baseline (before the change)

Pipeline on main `ac90d16`, success: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51559544262

- acceptance (node) 283, build output 2, unit (Vitest) 3033 in 169 files, all passing;
- e2e 190 + 167 + 16 + 19 + 15 = 407 passing (the five Playwright configs of `npm run test:e2e`).

I ran `npm ci` and `npm run build` here; I did not rerun the suites on this machine.

### Commands (the new app's own)

`node --test tests/acceptance/*.test.mjs`; `npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`;
`node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e`, as `.github/workflows/ci.yml` runs them.
Reference gates are already in `.prime/facts.md`.

### Change map

- What runs it: the browser, nothing else. `npm run build` writes the static site; `vite preview` serves it for the
  e2e configs (`playwright.config.ts` `webServer`, port from the config, `BASE_URL` overrides). No job, file or
  scheduler is involved: a failed run leaves nothing behind but Playwright's `test-results/`.
- Where a fix would land: the page or component whose markup trims or adds the space, in `src/routes/(app)/**` or
  `src/lib/components/**`, `src/lib/layout/**`. Today none needs one.
- Where the test lands: `e2e/risc-72-visible-text.spec.ts` (desktop project of `playwright.config.ts`, which matches
  `**/*.spec.ts`; the mobile states need the mobile project's `testMatch` to list it) and its record
  `e2e/fixtures/risc-72-visible-text.json`, taken from the old app by the same spec in a capture mode, as RISC-30's
  `e2e/risc-30-profile-text.spec.ts` does with `AC5_CAPTURE=1`.
- Other repositories: only risc-lab, the reference, read here and never changed. No shared contract is touched.

### Side by side (old `cba2465` via `ng serve` on Node 18, new `ac90d16` via `vite preview`)

Compared: `document.body.innerText` after each state, which keeps every rendered space (a space lost between two
inline boxes shows as words run together). Nothing normalised. Persona Compliance Officer, Administrator and L1
Analyst; en-US, UTC; clock fixed at 2026-12-20T10:00Z where the old app's debounce allows it.

| Sweep | States | Identical | Whitespace-only differences | Other differences |
|---|---|---|---|---|
| Page loads, 33 routes (incl. not-found and login), every tab, account and notification menus, desktop 1440x900 | 73 | 71 | 0 | 2 |
| The same at 412x915 (mobile) | 73 | 71 | 0 | 2 |
| Each button, tab and summary in `main` of 21 routes, clicked once from a fresh load | 157 compared (161 old, 164 new) | 79 | 0 | 78 |
| Login errors, global search (4 queries), screening (3 names), empty lists (5), form errors (new case, onboarding), transaction drawer, mobile menu | 19 | 18 | 0 | 1 |

Every "other" difference falls in one of four groups, none a lost space:

1. SvelteKit's route announcer: after a client-side navigation the new app adds a visually hidden live region
   holding the page title (`Alerts · RiskGuard`); innerText counts it, the eye does not. 77 of the 78 click states.
   Example: `/alerts [CUSTOMER]` sort, new text ends `Alerts · RiskGuard`.
2. The framework line on Admin > System: old `Angular 15 · NgModules · RxJS 7`, new `SvelteKit 3 · Svelte 5`
   (RISC-62, agreed there).
3. A fixed clock stops the old app's RxJS debounce, so Watchlists stays at `… entries` on the old side. With the real
   clock both are identical (2 of 2).
4. A running countdown on the transaction drawer, one second apart between the runs (`05:00` / `04:59`).

Keys present on one side only: Watchlists' sort headers and pager (the old app never left `…` under the fixed
clock), and Transactions' channel chips and SAR's Next page (not found by name on the new side at that moment);
covered by the page-load sweep and RISC-57/58's own tests.

Sensitivity: on `/alerts/AL-00006` of the new app, trimming the edge whitespace of text nodes as Svelte does (the
fault RISC-36 fixed) changes the innerText (`🇧🇾 BY🇩🇪 DE`), so the comparison sees that kind of fault. Removing
whitespace-only nodes between block elements changes nothing, as it should.

Scripts and output: `.prime/tmp/RISC-72/sbs/` in the programme folder (`sweep.mjs`, `sweep2.mjs`, `sweep3.mjs`,
`compare.py`, `sens.mjs`, `ref*.json`, `new*.json`, `compare*.txt`).

Not covered: states reached only by multi-step flows (a whole case or SAR workflow, the onboarding past step 1,
which RISC-13 compared step by step), toasts after they fade, hover tooltips, error states from injected faults,
dark theme, other locales and time zones.

### Slicing

One outcome (the visible text matches, and a test keeps it so): one card. The record, the test and any fix are its
tasks. No separate card, no other repository. Budget: well inside $40.

### Decisions a person will need (for Plan)

1. The criteria (Plan proposes them), including what the comparison leaves out: the hidden route announcer, the
   framework line, a running countdown. Default: leave those three out.
2. The red run: no difference exists today, so the new test passes on its first commit. Default: the card is exempt
   from "new tests failing", and a sensitivity check (the RISC-36 fault put back) shows the test fails when a space
   goes.
3. Consequence mark: contained (tests only, unless a fix is found; no data, security or money).

## Plan, the card lead (ripley, lead-rajat.manik), 2026-12-24

### Design

- One spec, `e2e/risc-72-visible-text.spec.ts`, in the shape RISC-30's profile-text spec already uses: it drives a
  fixed list of page states and reads the visible text of each (`document.body.innerText`, every rendered space kept,
  no whitespace normalised). With `RISC72_CAPTURE=1` and `BASE_URL` at the old build it writes the record
  `e2e/fixtures/risc-72-visible-text.json`; otherwise it compares the new app's text with the record, state by state
  (`expect.soft`, so one run names every state that differs, with the line that differs).
- The states, from Assess's sweeps: every route as each of three personas (officer, admin, analyst), each tab, the
  account and notification menus, each dialog, panel or sort a button in `main` opens, login and form errors,
  global search, screening, empty lists, the transaction drawer; desktop in the `desktop` project, the page loads and
  the mobile menu again in the `mobile` project (its `testMatch` gains the file).
- Masked, and only these: the SvelteKit route announcer (`#svelte-announcer` is removed before reading, it is
  visually hidden), the framework line on Admin > System (RISC-62), and the countdown on the transaction drawer
  (digits of `mm:ss` only). The clock is fixed at one instant, except for the states that need the old app's
  debounce (Watchlists, global search), which hold no relative time.
- Fixes: none known today. If the record, once taken in full, shows a state that differs, the fix goes in the
  markup that draws it (`{' '}` where Svelte trims an edge space, abutting tags where Angular dropped a
  whitespace-only node), one commit per fix, and the state stays in the test.
- Rules for the spec (from the fresh reader):
  - The state list is a fixed table in the spec (`STATES`: id, persona, project, route, the control clicked by its
    accessible name, the element awaited before reading). It is written at Test design from Assess's sweeps
    (`ref2.json` keys found on both sides) and is the list AC1 refers to. It includes `/alerts/AL-00006`. A listed
    state that cannot be reached fails the test; a state with no entry in the record fails; nothing is skipped.
  - Each state starts from a new browser context (empty storage), signs in, loads the route, makes at most one
    click, then reads. Sign-out is not a state.
  - Raw `innerText`, split on `\n` only: no trimming, no collapsing (RISC-30's `lines()` is not used). Masks are exact:
    remove `#svelte-announcer` and the `.toasts` region, replace the framework line, replace `\d\d:\d\d` on the
    transaction drawer only.
  - Clock: `page.clock.install({ time: NOW })` for every state, so time starts at one instant and still runs (the old
    app's RxJS debounce fires); checked on the old app at Test design. Reading happens after the awaited element
    shows plus a fixed `clock.runFor`.
  - The test passes with `retries: 0`; the pull request's run must report no flaky test.
  - Capture runs with `--workers=1`. The record starts with metadata: risc-lab `cba2465`, served by `ng serve` on
    Node 18 from a scratch clone (`.prime/tmp/RISC-72/ref` in the programme folder; never the person's copy), Chromium
    version, capture command, date. The record changes only by a capture from `cba2465`, in a commit of its own;
    fixes change only `src/`.
  - States are chosen by `testInfo.project.name`: desktop runs all; mobile runs the page loads and the mobile menu.
- Existing tests are not touched (SA-2): the one change to an existing test file is adding the spec to the mobile
  project's `testMatch` in `playwright.config.ts`; the other four configs do not run it. The record is taken once from risc-lab `cba2465` and committed; how to
  take it again is in the spec's header.

### Known differences

| Group | Example | Proposed category |
|---|---|---|
| SvelteKit's hidden route announcer reads the page title after a client-side navigation | `/alerts` sort, new text ends `Alerts · RiskGuard` | Keep today's behaviour (not visible; it helps screen readers); left out of the comparison |
| Framework line on Admin > System | old `Angular 15 · NgModules · RxJS 7`, new `SvelteKit 3 · Svelte 5` | Intended (RISC-62) |
| A running countdown on the transaction drawer | `05:00` / `04:59` | Outside the agreed inputs (time passes); digits masked |
| Text outside `innerText`: input values, placeholders, `aria-label`, `title`, CSS `content`; toasts | - | Not compared, outside this card |
| Controls only one side exposed by name in the sweep (Transactions channel chips, SAR Next page, Watchlists sort and pager) | - | In the state table, found by role and name on both; if one side lacks it, the test fails and that is a finding |
| Not compared | multi-step case and SAR workflows, onboarding past step 1, faded toasts, hover tooltips, injected faults, dark theme, other locales and zones | Outside this card |

### Criteria proposed (for the person, RISC-72 Plan question)

- AC1 A committed test compares the visible text of the new app (`innerText`, every space kept) with a record taken
  from the old app (risc-lab `cba2465`), for the states in the spec's state table: every route as the Compliance
  Officer, Administrator and L1 Analyst at desktop and mobile size, each tab, the account and notification menus,
  what each button in a page's main area opens, login and form errors, search, empty lists. It leaves out only the
  hidden route announcer, toasts, the framework line on Admin > System, the digits of a running countdown, and text
  that is not on screen as text (input values, placeholders, labels for assistive technology, tooltips). It passes
  in the pipeline with no retry.
- AC2 Every state where the new text differs from the record is fixed in the new app so it shows the old text; the
  record changes only by a capture from `cba2465` in a commit of its own.
- AC3 The test fails, naming the state and the line, when a space the old page shows is taken away (RISC-36's
  counterparty chip fault put back) and when one is added (RISC-61's space before the You chip put back).
- AC4 The existing tests are unchanged and pass (the spec's one line in `playwright.config.ts`'s mobile `testMatch`
  aside), and the pipeline passes on the pull request.

Reference gates (`.prime/facts.md`): type checking of the e2e tests carries over (`npm run typecheck:e2e`, the
new spec is under `e2e/tsconfig.json`); unit runner, linting and coverage are not touched by a test-only change.

Red run: no difference exists today, so the new test passes on its first commit. Proposed: exempt from "the new tests
fail first"; AC3's sensitivity check proves the test can fail instead.

Consequence (proposed, for the person): contained (tests only unless a fix is found; no data, security or money).

### Roadmap

1. Spec with capture mode and the state table; mobile `testMatch`; record from the old build, own commit.
2. Run against the new app; fix each state that differs, one commit each (none expected).
3. Sensitivity check, both faults, in a scratch copy; record state, line and command here.
4. Pipeline green on the pull request with no flaky test; e2e job time against main's noted; ready for review.

### Fresh reader (Archie, 2026-12-24)

14 findings, all taken into the design, criteria or roadmap above: 1 fixed state table, unreachable or unrecorded
state fails; 2 fresh context per state; 3 capture with one worker, missing entry fails; 4 record metadata, capture-only
commits; 5 AC3 covers a lost and an added space; 6 `clock.install` everywhere; 7 toasts masked, read after an awaited
element, no retries; 8 text outside `innerText` named as left out; 9 red-run exemption asked; 10 raw text, no
normalising; 11 personas in AC1; 12 config change named, states by project; 13 roadmap steps added; 14 where the
old app is served from, in the spec header.

## Test design, the card lead (ripley, lead-rajat.manik), 2026-12-24

Criteria AC1-AC4 agreed by rajat.manik in RISC-Q155 (all defaults, consequence contained, exempt from "the new tests
fail first"). Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/35

### The tests

| Criterion | Test | Where |
|---|---|---|
| AC1 | `AC1 <state id>`, one test per state of `STATES` (265: 231 desktop, 34 mobile); `AC1 the record holds every state of the table, and no other` | `e2e/risc-72-visible-text.spec.ts` (desktop and mobile projects of `playwright.config.ts`) |
| AC2 | `AC2 the record was taken from risc-lab cba2465`; `AC2 each commit that changes the record changes nothing else` (fixes come later in `src/`, and each AC1 state passes) | `tests/acceptance/RISC-72-AC2-record.test.mjs` |
| AC3 | `AC3 a space lost at the edge of an element (RISC-36 counterparty chips) is named by state and line`; `AC3 a space added before an element (RISC-61 You chip) is named by state and line`. Each reaches a recorded state, checks it matches, puts the fault back in the page, and checks the comparison names the state and the line | the spec above, desktop |
| AC4 | `AC4 no existing test is changed or removed`; `AC4 the one change to playwright.config.ts adds the spec to the mobile project`; `AC4 the card tests are present and every test in them starts with its criterion` | `tests/acceptance/RISC-72-AC4-tests-unchanged.test.mjs` |

The state table: Assess's three sweeps, as the design says. Page loads of 32 routes as officer, admin and analyst (and
signed out `/login`), desktop and mobile; each tab but the first on six detail pages; the account and notification
menus for each persona; 147 controls in `main` (each enabled button, tab and summary of 21 routes, by aria-label or
text, as the admin), including the four the Assess sweep found on one side only (Transactions ACH, CARD, CRYPTO;
SAR Next page) and Watchlists' sort headers and pager; login errors, global search (4), new case and onboarding
errors, screening (3), five empty lists, the transaction drawer, the mobile menu. Disabled controls (every Previous
page, Rules Discard and Publish, SAR Save draft, SAR-00528's typology boxes) are not states: a click does nothing.

How a state is read: a new context; the clock installed at NOW 2026-12-20T10:00Z and held at SEED (10:00:30Z),
moved only by the test, from the login page until the user is signed in and the mock database is stored; then it runs
(timers and the old app's RxJS debounce need a moving clock). Why: the mock database seeds itself from the clock, and
the old app seeds at a later moment than the new one, so the pipeline's first two runs showed seed times one minute
apart (Transactions 09:44 / 09:43; CS-02005's timeline 01:55 / 01:54). Four captures of nine sample states (old, new,
old, new) with the clock held were identical. Then: load the route; wait until the text has not changed over four
250 ms steps of the clock; one action; the same wait; read `innerText` with the announcer and `.toasts` hidden; mask
the framework line and, on the drawer only, `mm:ss`. The spec's describe sets
`retries: 0`, whatever the config says.

The mobile project lists every AC1 test and skips the desktop-only states with the reason "not a mobile state"
(Playwright knows the project only when a test runs). Those skips are not states left out: each runs in the desktop
project.

### The record

Captured by the spec itself (`RISC72_CAPTURE=1`, `--workers=1`, `--retries=0`) from risc-lab `cba2465` served by
`ng serve` on Node 18.20.8 from the scratch clone `.prime/tmp/RISC-72/ref` (programme folder), Chromium 159. Every
state was reached on the old app: none failed to capture. Its `meta` holds the source, browser, command, clock and
date. It was taken again after each change to how the clock is held, each time in a commit of its own.

### Red run

Exempt (RISC-Q155 item 2): no difference exists today, so AC1 passes on its first commit; AC3 proves the comparison
fails on a lost and on an added space, and roadmap step 3 repeats that with the faults put back in the source.

## Build, the card lead (ripley, lead-rajat.manik), 2026-12-24

### Roadmap

1. Spec, state table, mobile `testMatch`, record from the old build in its own commit: done (`e8fcd1c`, `fcb5cf8`,
   `103ef95`, `6452185` the spec; records `d0fb630`, `2d6a352`, `6957327`, the last one in use).
2. Run against the new app, fix each state that differs: no state differs. Every AC1 test passes in the pipeline on
   `61a3d9c` (run 51635100159). No change to `src/`.
3. Sensitivity check, faults put back in the source: done, below.
4. Pipeline green on the pull request, no flaky test; job time noted; ready for review: below.

### Sensitivity check (roadmap step 3)

Each fault on its own, in a scratch worktree of `61a3d9c` (removed after), built and served by `vite preview`, the
spec run from the card's worktree with `BASE_URL` at the copy, `--retries=0`:

| Fault put back | Source change | States run | Result |
|---|---|---|---|
| RISC-36, space lost after each counterparty country | `alerts/[id]/+page.svelte`: `{code}{' '}</span>` back to `{code} </span>` (Svelte trims it) | the 8 `/alerts/AL-00006` states, desktop | 2 fail, the two that show the Overview: `officer /alerts/AL-00006: line 60 differs: old app "🇧🇾 BY 🇩🇪 DE", new app "🇧🇾 BY🇩🇪 DE"`, and the same for `admin /alerts/AL-00006 [Overview]`. The 6 on other tabs pass, as they should (the summary is not on them) |
| RISC-61, space added before the You chip | `admin/+page.svelte`: the `{#if}` of the chip back on its own line after `</strong>` | `admin /admin`, desktop and mobile | both fail: `admin /admin: line 104 differs: old app "Arjun MehtaYou", new app "Arjun Mehta You"` (line 107 on mobile) |

Command: `BASE_URL=http://127.0.0.1:4382 npx playwright test e2e/risc-72-visible-text.spec.ts --project=desktop
--workers=1 --retries=0 --grep "AC1 .*/alerts/AL-00006"` (and `--grep "AC1 admin /admin$"` with both projects).

AC3's two tests do the same in the page (DOM faults) on every pipeline run.

### Pipeline and time

Run 51635100159 on `61a3d9c`: acceptance 290, build output 2, unit 3062, e2e 479 + 167 + 16 + 19 + 15 passed, none
failed, none flaky (the spec's describe sets `retries: 0`), 201 skipped (the mobile project's desktop-only AC1
states and AC3). Job 14m49s against main's 11m; the first Playwright config 8.2m against 2.9m. The job's limit is
20 minutes (`ci.yml`, not changed): about 5 minutes of room are left. A later card that adds much e2e time should
know it.

A local run on the new app (two workers, WSL) passed 264 states; 5 failed only because a parallel run in the same
folder deleted Playwright's `test-results` artefacts under it (ENOENT on the trace), not on text.

### Notes for the reviewer and verifier

- The record changes only by capture (AC2 checks it). Capture needs the old app: steps in the spec's header.
- The state ids are the record's keys; the mobile project keeps its own entries.

## Checkpoint, the card lead (ripley, lead-rajat.manik), 2026-12-24

Stopped at a person's request (through the coordinator), in Build, roadmap steps 1-3 done.

- Learned: the mock database seeds itself from the clock, and the old app seeds later than the new one; the clock
  is held at SEED through sign-in until the database is stored (spec `reach()`), or times differ by a minute.
  Capture must run with `--workers=1` (each test rewrites the record). A capture or run in the same folder as another
  run deletes the other's `test-results`.
- Decisions: no fix to `src/` (no state differs); record `6957327` is the one in use; disabled controls are not states.
- Open: the pipeline on `b8ed2b2` (docs only, after green run 51635100159 on `61a3d9c`) was still running when I
  stopped: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51639559642
- Next step (roadmap 4): when that run is green with no flaky test, `gh pr ready 35`, tick task 4, and
  `prime-done RISC-72 --stage Build --to "Ready for review" --release`. If it fails, read the failed log first.
- Waits on no card.

## Verify, Verify, 2026-12-27

Verdict: SEND BACK to Ready to build. Checked main a28be36 against head 36d91e7 (pull request #35). Blind: I read the criteria only as the person agreed them in RISC-Q155 (the item text on the tracker), not this file's earlier sections. A Relay history read showed me the blind reviewer's done comment by accident; nothing below rests on it.

Pipeline: run 51642072042 (job ci) on the merge of 36d91e7 into a28be36, green. Main has not moved since. RISC-72 spec in it: desktop 231 states + record check + 2 AC3 tests passed, 1 skipped (mobile-only state); mobile 34 states + record check passed, 200 skipped by design (desktop-only states and AC3).

| Criterion | Test | Result |
|---|---|---|
| AC1 each listed state compared with spaces kept, leaving out only announcer, toasts, framework line, countdown digits, non-screen text | `AC1 <state>` in e2e/risc-72-visible-text.spec.ts | Fails as agreed: the mask on `admin /transactions first row opened` replaces every `\d\d:\d\d` on the page (25 table times and the drawer's "Date & time"), and neither app shows any countdown there. Mutant below survives. |
| AC2 fixes for differences | RISC-72-AC2-record.test.mjs | Holds: no app difference exists; record regenerated by me from risc-lab cba2465 equals the committed one byte for byte apart from `meta` (date, port). |
| AC3 fails on a lost and an added space | `AC3 ...` tests | Holds; loosening the line comparison (whitespace ignored) makes both fail. |
| AC4 existing tests pass | pipeline + RISC-72-AC4 file checks | Holds. |

Side by side (my own Playwright script, not the spec): old risc-lab cba2465 (ng serve, Node 18) against head build, 36 desktop and 31 mobile states (page loads for three personas, three tabs, the drawer, a failed sign-in), raw innerText with announcer and toasts hidden, nothing else masked. Environment A: en-US, UTC, public APIs stubbed with e2e/fixtures; environment B: ar-EG, Asia/Kolkata, public APIs offline. Both: one difference, the framework line on Admin > System (agreed, RISC-62). My old-app capture in A equals the record on all 65 shared states.

Sensitivity (mutants in a scratch clone, built and served, spec run with BASE_URL):
- Undo the change (card's tests run on main): 4 of 5 file checks fail. KILLED.
- Lost space between flag and country on customer detail: `AC1 officer /customers/C10001` fails, desktop and mobile. KILLED.
- Lost space after "·" in the timeline: `AC1 officer /cases/CS-02005 tab Timeline 4` fails. KILLED.
- Line comparison ignores whitespace: both AC3 tests fail. KILLED.
- Drawer "Date & time" format HH:mm changed to mm:HH (09:44 shows 44:09): `AC1 admin /transactions first row opened` passes. SURVIVED. No other state opens the drawer, so its time is compared nowhere.

For the builder: mask only the countdown's own element or text on that state (or drop the mask if there is none), so table times and the drawer's date are compared; the mutant above must then fail.

## Build again, after Verify's send-back, the card lead (ripley, lead-rajat.manik), 2026-12-27

Verify's finding (AC1): the mask on `admin /transactions first row opened` replaced every `\d\d:\d\d` (the 25 table
times and the drawer's Date & time), and neither app shows a countdown there; a drawer time drawn as `44:09` for
`09:44` passed. Agreed: hide only a countdown's digits (RISC-Q155). Taken:

- No listed state shows a running countdown. The `05:00 / 04:59` Assess saw on the drawer was its Date & time, seeded a
  moment apart on the two sides before the clock was held through sign-in. So the mask and the state's `countdown`
  flag are removed (`6a618a4`): every time on every state is compared. The spec's header says why.
- The record for that one state taken again from risc-lab `cba2465` (`ng serve`, Node 18.20.8, scratch clone,
  `RISC72_CAPTURE=1 ... --project=desktop --workers=1 --retries=0 --grep "AC1 admin /transactions first row opened"`),
  in a commit of its own (`1857497`): only that state's 26 time lines and `meta.taken` change.
- Two checks added, desktop, in the spec: `AC1 a changed time format in the transaction drawer's Date & time is named
  by state and line` and `AC1 a changed time format in the transactions table is named by state and line` (each swaps
  `HH:mm` to `mm:HH` in the page and checks the comparison names the state and the line).
- Sensitivity, Verify's mutant in the source: in a scratch worktree, `transactions/+page.svelte` drawer format
  `'EEEE, MMM d, y, HH:mm'` to `'EEEE, MMM d, y, mm:HH'`, built and served by `vite preview`; `AC1 admin /transactions
  first row opened` fails: `line 244 differs: old app "Sunday, Dec 20, 2026, 09:44", new app "Sunday, Dec 20, 2026,
  44:09"`. KILLED (it survived before).
- Main `a28be36` has not moved since it was merged in; no merge needed.
- Local, new app built from `1857497` and served by `vite preview`, whole spec, desktop and mobile, `--retries=0`:
  271 passed, 0 failed, 203 skipped (desktop-only states and checks in the mobile project).
- Pipeline run 52146223452 on `4cd11cd` (merged with main `a28be36`), job ci, success: acceptance 290, build output 2,
  unit 3062, e2e 481 + 167 + 16 + 19 + 15 passed, 0 failed, 0 flaky, 203 skipped. Job 18m44s against the 20-minute
  limit (`ci.yml`, not changed); the first Playwright config took 10.6m (8.2m on the last run, two tests added here,
  about 20 s). Little room is left: a later card that adds e2e time, or a slow runner, can hit the limit.

## Verify, Verify (Tess), 2026-12-28

Verdict: SEND BACK to Ready to build. Checked main `a28be36` against head `4a6a855`.
Summary: no text differs from the old app and the test catches lost and added spaces, but AC1's committed state table
visits only 4 of 27 routes as the Administrator and 4 as the L1 Analyst (and none of the 3 Admin routes as the Compliance Officer).

Worked source-blind from the card's description, the person's answer RISC-Q155 (AC1-AC4 as worded in the Plan section
the question cites, read at `ed11df0` only), `.prime/facts.md`, the build files and the tests. One verifier (the person
marked the card contained). The brief carried no Note line. Commit subjects in `git log` named an earlier Verify
send-back; I did not read it.

| AC | Test | Run | Result |
|---|---|---|---|
| AC1 | `e2e/risc-72-visible-text.spec.ts` "AC1 ..." (236 desktop, 35 mobile, record check, 2 time checks) | [pipeline on 4a6a855](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52148600612), attempt 1, no retry, 0 flaky | Passes, but **the table misses states AC1 names** (below) |
| AC2 | `tests/acceptance/RISC-72-AC2-record.test.mjs`; record in commits of its own (`d0fb630`, `2d6a352`, `6957327`, `1857497`, each the fixture alone) | same run | Holds: no difference to fix; my own capture of the old app matches the record (below) |
| AC3 | "AC3 a space lost ..." and "AC3 a space added ..." | same run | Holds, and my own source mutants are caught (below) |
| AC4 | `tests/acceptance/RISC-72-AC4-tests-unchanged.test.mjs`; diff against main changes no existing file but the one `testMatch` line | same run, whole pipeline green | Holds |

Red run: exempt by the person's answer (RISC-Q155 item 2); AC3 and my mutants stand in.

### The gap (AC1)
AC1 says the table holds "every route as the Compliance Officer, Administrator and L1 Analyst at desktop and mobile size".
The app has 27 routes in the table's set (25 pages, the unknown customer and the not-found page). The table loads
24 of them as the Compliance Officer (not `/admin`, `/admin/audit`, `/admin/system`, which that role may open),
4 as the Administrator (`/admin`, `/admin/audit`, `/admin/system`, `/dashboard`) and 4 as the L1 Analyst
(`/dashboard`, `/alerts`, `/alerts/AL-00051`, `/cases`). About 49 route-and-role page loads per size are missing.
The Administrator's button clicks reach more routes on desktop, but not as page loads and not on mobile.
Builder: add the missing route-and-role page loads (desktop and mobile) to the table and the record, captured from `cba2465`
in a commit of its own. My run below found no difference on any of them today, so this should be a test-only change.

### Side by side (my own path, `docs/cards/RISC-72-verify/probe.mjs`)
- Main against head: the app is the same. No file under `src`, `static` or the build config changes; the two production
  builds are identical byte for byte except SvelteKit's build-time version stamp (`_app/version.json`, `index.html`).
- Old (`cba2465`, `ng serve`, Node 18 in Docker) against new (head, `vite preview`): 27 routes x 4 roles (Compliance
  Officer, Administrator, L1 Analyst, Investigator) x desktop and Pixel 7 = 216 states, live network on (the test harness
  blocks the two public data URLs; my probe did not). Compared `document.body.innerText` as raw text, with the route
  announcer and toasts hidden and the framework line replaced on both sides (the exclusions AC1 agreed). 213 identical;
  3 differed on Admin > System only by the FX rates row arriving late in my probe; rerun with an 8 s wait: 8 of 8 identical.
  `sbs-summary.txt`.
- Instrument: my old-app capture against the committed record, the 64 page-load states both hold, as raw joined text:
  58 identical; 6 differ only where the record holds the offline fallback (47 countries, list starting Australia) because
  the existing harness (`e2e/support/fixtures.ts`, RISC-11) aborts the country URL, and my probe ran online (250 countries).
  Not a mask this card added. `record-check.txt`.

### Sensitivity (my own mutants, `mutants.diff`)
- M1, RISC-36's fault in the app source (the space after each counterparty country dropped): AC1 fails on
  `officer /alerts/AL-00006`, desktop line 60 and mobile line 57, old `"🇧🇾 BY 🇩🇪 DE"`, new `"🇧🇾 BY🇩🇪 DE"`.
- M2, RISC-61's fault (a space before the You chip): AC1 fails on `admin /admin`, desktop line 107 and mobile line 104.
- Both killed on both sizes, naming state and line. A mutant only an L1 Analyst or Administrator sees on a route the
  table leaves out would survive: that is the gap above.

### Other
- Local full run of the spec on head (WSL, 4 workers, loaded machine): 270 passed, 1 failed on the login page not
  loading within 5 s (`officer /cases/CS-02005 tab Evidence 1`); it passed alone on rerun. Environmental, not a text
  difference; the pipeline run is the proof.

## Build again, after Verify's second send-back, the card lead (ripley, lead-rajat.manik), 2026-12-28

Verify's finding (AC1): the state table loaded 4 of 27 routes as the Administrator and 4 as the L1 Analyst, and none
of the 3 Admin routes as the Compliance Officer; AC1 asks for every route as each of the three, desktop and mobile.
The operator's note: add them, record from `cba2465` in its own commit, keep the CI job under 20 minutes by reusing
one signed-in browser per role and size, and report the CI time. Taken:

- `WALKS` in the spec (`c5ae417`): all 27 routes (25 pages, the unknown customer `C99999`, `/nowhere`) as the officer,
  admin and analyst. One test per role and size signs in once, the clock held through sign-in as before, then loads
  each route in a fixed order; before each the clock moves on to a minute of its own (SEED + n minutes) and runs while
  the page loads and settles. Each route is a step named by its state id; a difference fails softly, so one run names
  every state and line that differs. The per-state page loads moved into the walks under the same ids, except
  `signed out /login`, `officer /alerts/AL-00006` and `admin /admin`, which stay a test each because AC3 puts its
  faults into them. Page loads per size: 82 (27 x 3 and the login page), 49 more than before, as Verify counted.
- An L1 Analyst sent to the dashboard from a route it may not open (`/admin`, `/rules`, `/sar` ...) is recorded as
  the old app shows it, so a change in where the new app sends it fails too.
- The record (`f3eb967`, the fixture alone): taken from risc-lab `cba2465`, `ng serve` on Node 18.20.8 from the scratch
  clone `.prime/tmp/RISC-72/ref`, Chromium 159, `RISC72_CAPTURE=1 BASE_URL=http://localhost:4390 npx playwright test
  e2e/risc-72-visible-text.spec.ts --project=desktop --project=mobile --workers=1 --retries=0 --grep "route as the"`;
  all 6 walks reached every route. 49 states added per size (record now 280 desktop, 83 mobile); the three dashboards
  change only by the clock, `just now` to `1m ago` in the activity list (the walk moves the clock a minute first). No
  other entry changes.
- Time: the trace was the cost, not sign-in. The config's `retain-on-failure` records every test; with it a walk took
  207 s locally against 24 s without, a per-state test about 13 s against 4.5 s. The spec now sets `test.use({ trace:
  'off' })` for itself only (`e545c46`); a failure already names the state and line. `playwright.config.ts` unchanged.
- New app (local, `vite preview` of this branch): the 6 walks and the record check pass, desktop and mobile; no state
  differs. AC2 and AC4 checks pass; `typecheck:e2e` passes.
- Sensitivity, a walk state: RISC-36's fault put back in a scratch worktree (`alerts/[id]/+page.svelte` line 242,
  `{code}{' '}</span>` to `{code} </span>`), built and served; the admin and analyst walks fail on both sizes, naming
  only that state: `admin /alerts/AL-00006: line 60 differs: old app "🇧🇾 BY 🇩🇪 DE", new app "🇧🇾 BY🇩🇪 DE"` (57 on
  mobile), and `analyst /alerts/AL-00006` line 56 (53 on mobile). Scratch copy removed.
- Pipeline run 52279818846 on `e545c46`, job ci, success: acceptance 290, build output 2, unit 3062, e2e 427 + 167 +
  16 + 19 + 15 passed, 0 failed, 0 flaky, 203 skipped. **Job 12m31s** against the 20-minute limit (13m37s on 4a6a855,
  18m44s at worst before); the first Playwright config 6.4m (was 8.2 to 10.6m); each walk 8.5 to 9.3 s.

## Verify, Verify, 2026-12-28

Verdict: SEND BACK to Ready to build. Main a28be36, head 3790e6b (pull request #35). Checked blind: criteria from the
card's Plan question RISC-Q155 and the person's answer (defaults taken) and the "Criteria proposed" section as it stood
when the person answered (ed11df0); no other part of this file, no builder comment, no commit body, no pull request text.
No `Note:` line was in the brief. Evidence: `docs/cards/RISC-72-verify-tess-1228/`.

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 | `e2e/risc-72-visible-text.spec.ts` "AC1 ..." (217 tests, desktop and mobile) | [run 52282201797](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52282201797) on 3790e6b, no retry, none flaky; local rerun 217 passed, retries 0 | **Fails: states are missing.** See below |
| AC2 | `tests/acceptance/RISC-72-AC2-record.test.mjs` | same run, "Acceptance checks" | Holds: the record changed in 5 commits, each touching only the record; my own capture from risc-lab cba2465 matches it (below) |
| AC3 | spec "AC3 a space lost ..." and "AC3 a space added ..." | same run | Holds: both pass; my mutants below |
| AC4 | `tests/acceptance/RISC-72-AC4-tests-unchanged.test.mjs`; the pipeline | same run, all steps green | Holds: only new files and the one `testMatch` line in `playwright.config.ts` changed against main |

**The AC1 gap.** AC1 lists "what each button in a page's main area opens". `/cases/CS-02005` is a page in the table
(its tabs are states, and it is in the route walks), but two buttons in its main area are clicked by no state:
**Close without SAR** and **Mark SAR filed** (they show only for a case in that status; the table clicks the case
page's buttons on CS-02051 only). The same holds for **Close case** on a case in CS-02010's status. I compared what the
three open, old app against new, with my own script (`clicks.mjs`): the text matches today, spaces included. So
nothing is broken; the committed test cannot see a regression there. Other unclicked buttons I found are the same
button on another record of a page type already covered (Edit, Open case, Complete KYC review, Run backtest), or
onboarding's step buttons, which open nothing (the page stays on step 1 in both apps).

**Side by side.** App code main against head: identical (`git diff --quiet` over `src`, `static`, `svelte.config.js`,
`vite.config.ts`, `package.json`, `package-lock.json`), so main and head behave alike by construction. Old app
(risc-lab cba2465, ng serve, Node 18) against new (head build, vite preview): my own probe (`probe.mjs`, its own clock
of 2026-11-03, a two-minute step per route, 32 routes including five records the table does not use) over 3 roles x
desktop and mobile = 192 route loads, raw `innerText` compared with nothing masked: equal everywhere except the
framework line on Admin > System (agreed) and one probe artefact (onboarding's country list not yet filled for admin
on mobile after a 200 ms real wait; with longer waits both apps show all 251 options).

**Instrument.** I took the record again from cba2465 with the spec's capture mode in a scratch worktree, record
deleted first: 363 of 363 states equal, meta equal; the raw bytes differ only by the order of keys (the same size,
1,050,376 bytes; sorted, byte-identical). No mask beyond the agreed ones: `masked()` replaces only the two framework
lines, and the hidden `.toasts` container holds only toasts in both apps.

**Sensitivity** (`app-mutants.diff`, `test-mutant.diff`):
- Space lost at the counterparty flags (`{' '}` removed, alert detail): killed, "BY 🇩🇪 DE" named by state and line,
  desktop and mobile, in the table states and the analyst and admin route walks.
- Space added before the You chip (`{' '}` added, Admin): killed, "Arjun Mehta You" named, desktop and mobile. (A
  first try with a bare space inside `{#if}` compiled to nothing: an equivalent mutant, not counted.)
- Space lost on the rules list, a page only the route walks load: killed in the officer and admin walks, both sizes.
- The comparison loosened to ignore all whitespace: both AC3 tests fail.

Builder: add states that click Close without SAR and Mark SAR filed on CS-02005 and Close case on a case in
CS-02010's status (and any other button that shows only in a status the table does not load), take the record again
from cba2465 in a commit of its own, keep the job inside its limit.

## Build again, after Verify's third send-back, the card lead (ripley, lead-rajat.manik), 2026-12-30

Verify's finding (AC1): no state clicked Close without SAR or Mark SAR filed (CS-02005) or Close case (CS-02010's
status). The operator's note: first list every button in the main area of every page in AC1, status-only ones
included, add a state that clicks each, record from `cba2465` in its own commit, keep CI under 20 minutes, and post
the full list with the state that covers each before review. Taken:

- **The list** (`RISC-72-buttons/`): `sweep.mjs` loaded every page and every record (249 alerts, 55 cases, 29 SARs,
  140 customers, 10 rules, and the 17 other routes) as the officer, admin and analyst, and listed each button, tab and
  summary in `main` (the spec's `CONTROLS`); `tabs.mjs` then opened every tab of every alert, case and customer as
  the admin. Mock latency set to 0 for the sweep, so no page was read while loading (a first run with the default
  latency missed tabs on about 45 customers). Old app (`cba2465`) and new gave the same list, roles included. A
  first click's buttons in main were listed too (dialogs in main, pagers, filters, results, edit forms).
  Result, by page type and name: 170 found on load, of which 143 were already clicked, 14 disabled on load, 13 not
  clicked; more shown only in a tab or after a click; all now have a state or are disabled (a click does nothing).
  The full list with the state for each: `RISC-72-buttons/buttons.txt`.
- **The states** (`5dea319`, `145da68`, `59fb52c`): `CLICK_WALKS`, 46 desktop states as the Administrator in three
  walks. Status-only: Approve closure, Escalate for SAR, Return to investigator (CS-02053, pending review); Close case
  (CS-02010, SAR filed); Close without SAR, Mark SAR filed (CS-02005, escalated); Reopen case (CS-02007, closed);
  File with regulator (SAR-00503, approved). Onboarding's four step buttons. Second clicks: the alert dialogs' Close
  alert, Cancel, Close, Create new case, Escalate; the case summary's Save and Cancel; Remove an evidence file;
  Override rating; Freeze; Unfreeze (C10024, a frozen account); Remove subject and Save draft on a SAR; Change on a
  new case from a customer; No match, Escalate, Confirm true match on a screening result; Previous page on the eight
  paged lists; Clear on three filters and the flagged toggle; Discard and Publish on a rule once a threshold moved.
  Each walk signs in once (the clock held, as the route walks), and puts the local storage back before each state, so
  a click that changes a record does not reach the next state; each state has a minute of its own.
- **The record** (`f4df8b9`, `a739b84`, `0851d99`, each the fixture alone): taken from risc-lab `cba2465`, `ng serve`
  on Node 18.20.8 from `.prime/tmp/RISC-72/ref`, `RISC72_CAPTURE=1 BASE_URL=http://localhost:4390 npx playwright test
  e2e/risc-72-visible-text.spec.ts --project=desktop --workers=1 --retries=0 --grep "each other button"`. No earlier
  entry changed, except the three screening states, a minute later after Unfreeze went in before them.
- **New app** (local, `vite preview` of this branch with main `64143d8` merged): the whole spec passes, desktop and
  mobile, 220 passed, 0 failed, retries 0; AC2 and AC4 checks pass; `typecheck:e2e` passes. No state differs.
- **Sensitivity**: the confirm dialog's required mark put back without its space (`<em>*</em>`, scratch worktree,
  built and served): the first walk fails, naming each case state whose dialog has a required comment, e.g.
  `admin /cases/CS-02005 [Close without SAR]: line 104 differs: old app "Comment *", new app "Comment*"`; the two
  with an optional comment pass. Scratch copy removed.
- **Not states**, and why: buttons disabled wherever they show (Add note until text is typed; Freeze on a closed
  account; Previous page on a first page, Save draft before a change, Discard and Publish before a change: each of
  these is clicked once enabled); buttons in dialogs outside `main` (the case and SAR confirm dialogs' own Cancel and
  confirm), as AC1 names the main area; a third click (what a second click's dialog opens).
- **Time**: the three walks take 16 to 19 s each in the pipeline (2 workers). Run 52590410429 on `f4df8b9`: job ci
  17m43s against the 20-minute limit; most of the growth since 3790e6b's 17m16s is main's RISC-70 specs and a slow
  unit step (3m27s), not these walks.

## Build again, after the blind reviewer's send-back, the card lead (ripley, lead-rajat.manik), 2026-12-30

Finding: `admin /alerts/AL-00051 [Escalate to case] [Close]` failed once in a full run under load (`line 89 differs:
old app (no line), new app "Escalate to investigation"`): the text was read while the closed dialog was still in the
page. Cause: both apps animate dialogs on the browser's own clock (Angular's `@fade`, Svelte's `in:`/`out:`
transitions, both Web Animations), which the test's installed clock does not move, and a closing dialog keeps its
text in `innerText` until its animation ends. `settled()` saw the text unchanged over four steps during the fade.
The operator's note: wait until the dialog is gone before reading, the same for every click state that opens or
closes a dialog or drawer, three full runs desktop and mobile with no retries, CI under 20 minutes.

- **Fix** (`f859d74`, spec only, record unchanged): `settled()` counts a reading as settled only when no finite
  animation runs in the page (`atRest()`, endless spinners not counted), so every state, each click that opens or
  closes a dialog or the transaction drawer (a dialog too) included, is read with no dialog moving. A click on a
  control inside a dialog (`clickAndWait()`) also waits on the real clock, up to 2 s, until that control has left
  the page with its dialog. No record entry changed: the old app's record already showed each dialog gone.
- **Three full runs in a row** (local, `vite preview` of `f859d74`, the whole spec, `--project=desktop
  --project=mobile --retries=0`, 4 workers, as the reviewer ran it): run 1, 220 passed, 0 failed, 206 skipped (14.1m);
  run 2, 220 passed, 0 failed (12.4m); run 3, 220 passed, 0 failed (10.6m). Skipped are the mobile project's
  desktop-only states, as before. Logs were kept in the session's scratch folder only.
- **Pipeline**: run 52740744766 on `f859d74`, job ci green in 13m32s (limit 20 minutes): acceptance and unit pass;
  e2e 480 + 167 + 16 + 19 + 15 passed, none failed, none flaky.

## Verify, Verify (Tess), 2026-12-31

Verdict: every criterion holds. Checked main `64143d8` against head `9894cdb` (head holds main), without reading this file, the builder's comments or the pull request text.

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 each listed state's visible text matches the old app, spaces kept | `e2e/risc-72-visible-text.spec.ts`, AC1 tests, desktop and mobile | [pipeline 52745031702](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/52745031702) on `9894cdb` | pass |
| AC2 fixes for differences; the record comes from the old app | `tests/acceptance/RISC-72-AC2-record.test.mjs` | same run | pass; no fix was needed, `src/` is the same as main |
| AC3 fails on a lost and on an added space | the two AC3 tests of the spec | same run | pass |
| AC4 existing tests pass, unchanged | `tests/acceptance/RISC-72-AC4-tests-unchanged.test.mjs`, and the whole pipeline | same run | pass |

Red run: the person exempted this card from "tests fail first". The earlier failed runs [51593165240](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51593165240) and [51605663393](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51605663393) stay on record: the differences I read in their logs were clock times one minute apart, not spaces.

**Side by side**
- Main and head build to the same files, except `_app/version.json` and `index.html`; `src/` does not differ.
- The record, taken again by me with the spec's own capture mode from a fresh clone of risc-lab `cba2465` (its production build, Node 18): all 409 states (326 desktop, 83 mobile) equal the committed record. Only the order of the keys and the date in `meta` differ.
- My own sweep (`RISC-72-verify-tess-1231/sweep.mjs`), old app against head, another date than the spec's, storage seeded once by the old app and given to both, raw `innerText`: 2150 states (each of 249 alerts, 55 cases, 29 SARs, 140 customers, 10 rules, and every tab but the first), 0 differ.
- Environment: 26 routes, as Administrator and L1 Analyst, in de-DE with Asia/Kolkata, ar-EG with America/St_Johns, and at 390 and 820 pixels wide: 208 page loads, 4 differ, all the accepted framework line on Admin > System.
- Eight states outside the list (a changed or out-of-range rule threshold, filters, searches, a ticked row; `extra.mjs`): 0 differ. In two of them (customer search, audit search) the text did not change after the action, so those two show little. A ninth, a note being typed, could not be driven by my script on either app and is not evidence.
- Left out of my comparisons: the hidden route announcer and the toasts. My first environment sweep held the clock fixed and showed 9 more differences: "… entries" on the old Watchlists page (8) and one sign-in time (1). With a running clock the old page shows "180 entries", as the new one does; with a running clock and separate storage for each page, none of the 9 came back.

**Sensitivity** (mine, in copies)

| Mutant | Test that failed |
|---|---|
| Space after the country code on an alert removed | AC1 officer /alerts/AL-00006 (mobile) |
| Space added before the You chip | AC1 admin /admin (mobile) |
| Space lost in the Freeze account dialog's message | AC1 buttons a dialog, a tab or a result in main brings up |
| The spec ignores spaces | AC3 a space added |
| The spec masks hh:mm times | AC1 a changed time format |
| A state dropped from the spec's list | AC1 the record holds every state |
| The record changed together with another file | AC2 each commit that changes the record changes nothing else |
| The record's source changed | AC2 the record was taken from risc-lab cba2465 |
| An existing spec edited | AC4 no existing test is changed or removed |
| Space between a tab's label and its count removed | none: equivalent. The tab is an inline-flex box, so that space is never drawn |

**Gap outside the criteria:** the pipeline job took about 18.5 of its 20 minutes on `9894cdb` (the last run on main: under 10). A slower runner could stop it at the limit.
