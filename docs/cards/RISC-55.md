# RISC-55: Dashboard, dashboard page

Card: port the old Dashboard page (risc-lab `cba2465`, `src/app/features/dashboard/dashboard.component.ts` and `.html`, 31 + 99 lines) to `src/routes/(app)/dashboard/+page.svelte`, a placeholder today (RISC-15, RISC-Q42).

## Assess, the card lead (ripley, lead-hardayal), 2026-12-21

### In one paragraph

Everything the page needs is on main: `dashboard.summary()` and its mock (RISC-24), the components (StatCard, BarList, LineChart, DonutChart, EmptyState, ErrorState, Badge, Avatar, PageHeader, Icon, HasRole), `withLoadState`, `relativeTime` and `isPast`. What is missing is the page itself and the reference's `e2e/dashboard.spec.ts` in the page-spec run. Of the 15 reference specs about the dashboard that this card can turn on, 14 fail on main today, all because the page is a placeholder. About 150 lines of page and 25 of e2e config: one slice.

Change readiness (`prime:change-readiness`, `--intent` with the page and `playwright.pages.config.ts`): **proceed with review**. Not "proceed" only because there is no codebase assessment, no measured CI gate and no canary for a planned change; nothing points at a risk. It notes `playwright.config.ts` usually changes with the page-spec config: here only its desktop `testIgnore` gets `dashboard.spec.ts` (see Change map). Card: `~/.readiness/work/changes/Port-the-reference-Dashboard-page-to-2026-12-21.md` on the runner's machine; log `.prime/tmp/RISC-55/change-readiness.log` in the programme folder.

### Where the application sits

- New app: `risc-lab-svelte` (repository root), worktree `.prime/tmp/RISC-55/work` in the programme folder, branch `card/RISC-55` from main `ead3dc0` (pushed; linked from the card).
- Reference (read only): `risc-lab` at `cba2465`: `src/app/features/dashboard/dashboard.component.{ts,html}`, `core/services/compliance.service.ts` (`DashboardService.summary`: `GET /api/dashboard/summary`), `shared/load-state.ts`, `e2e/dashboard.spec.ts` (11 specs).

### Baseline (before the change)

Main `ead3dc0`, pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50739537626 (success): acceptance checks 129 of 129, build output 2 of 2, unit 2230 of 2230 in 111 files, e2e 115 (main config) + 49 (page specs) + 16 + 19 + 15 (the other three configs), none failed. Log: `.prime/tmp/RISC-55/main-ci.log` in the programme folder.

### Commands (the new app's own)

`npm ci`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/acceptance/*.test.mjs`; `node --test tests/build/*.test.mjs`; `npm run test:unit`; `npm run test:e2e` (all Playwright configs; builds and previews on 4317 itself, or `BASE_URL`). Pipeline: `.github/workflows/ci.yml`, job `ci`. Local runs go in `mcr.microsoft.com/playwright:v1.65.2-noble` with the worktree at `/w` and `CI=1` (`.prime/facts.md`).

### Change map

- Lands in:
  - `src/routes/(app)/dashboard/+page.svelte` (17-line placeholder): the old component and template. Greeting built once when the page is made, from the browser's local hour (`< 12` morning, `< 18` afternoon, else evening) and the first word of `auth.user.name` (empty when no user); `<svelte:head>` title `Dashboard · RiskGuard` stays. Refresh button and "My queue" link (`/alerts?status=open&assignee=me`) in the page header. `withLoadState(dashboard.summary())`, made again by Refresh and by ErrorState's retry (the old `refresh$` with `switchMap`: only the latest load counts). Loading: four card skeletons and two panel skeletons. Error: ErrorState with the message. Data: four StatCards (labels, hints, icons, tones, links and query params as the old template; "Active cases" tone red when `overdueCases` is not 0, else violet), Alert volume (LineChart, unit "alerts", chip "Avg. handling <n>h"), Customer risk (DonutChart, colours `#10b981 #f59e0b #f97316 #ef4444`, caption "customers"), Alerts by scenario and Case pipeline (BarList), Top rules (30 days) table (rule code a link to `/rules/<id>` for `compliance_officer` and `admin`, plain text otherwise; FP rate `text-danger` over 70), SLA at risk (EmptyState "No SLA risks" when empty; each alert links to `/alerts/<id>` with Badge, customer, id · rule, "Overdue "/"Due " + relative time, `text-danger` when past; "View all" to `/alerts?status=open&sort=dueAt&dir=asc`), Recent activity (Avatar size 28, actor, details, action · entity · relative time; "Audit trail" link to `/admin/audit` for `compliance_officer` and `admin`).
  - `e2e/dashboard.spec.ts`: new, byte-identical to the reference's (its fixtures file is already identical: blob `a5d6fef`).
  - `playwright.config.ts`: `dashboard.spec.ts` joins the desktop project's `testIgnore`, as `cases.spec.ts` and the others did; the deferred list stays as RISC-15's acceptance test pins it.
  - `playwright.pages.config.ts`: a `dashboardSpecs` list (11 dashboard specs; auth's "signs in with e-mail and password and lands on the dashboard" and "a persona button signs in with one click"; the `/dashboard` smoke row; the `/dashboard` phone row) and two projects of their own (desktop over `dashboard.spec.ts`, `auth.spec.ts`, `resilience.spec.ts`; phone over `ref-mobile.spec.ts`), as RISC-51 did, since earlier cards' acceptance tests pin their own lists.
- Uses, on main: `dashboard.summary` (`src/lib/core/services/dashboard.ts`), `auth` (`auth.svelte.ts`), `withLoadState` (`src/lib/load-state.svelte.ts`), `relativeTime`, `isPast` (`src/lib/format.ts`), the components in `src/lib/components/`. Mock back end `GET /api/dashboard/summary` (`src/lib/core/mock/mock-api.ts`): nothing to add.
- Entry points: a person on `/dashboard` (where sign-in lands, the root redirect, the sidebar's first link, "Back to dashboard" on the not-found page). What runs it: the static build served by `vite preview` (pipeline) or any static host; no job or scheduler. On success the page shows the summary; it writes nothing. On failure the api's message shows in ErrorState with Retry; a rejected token sends the person to `/login?expired=1` (RISC-11).

### The old app's gates

In `.prime/facts.md` (Reference gates); nothing new to add.

### Side-by-side

The reference's dashboard specs, run unchanged against the new app's main build (`ead3dc0`, Playwright image, retries 0) with a scratch config (`.prime/tmp/RISC-55/sbs-risc55.config.ts`, not committed); the reference side is RISC-6's baseline (`docs/cards/RISC-6-e2e-baseline.txt`), where all 15 pass.

| Spec | Reference `cba2465` | New app `ead3dc0` |
|---|---|---|
| `dashboard.spec.ts` "Dashboard" (11) | 11 pass | 11 fail |
| `auth.spec.ts` "signs in with e-mail and password and lands on the dashboard", "a persona button signs in with one click" | 2 pass | 2 fail |
| `resilience.spec.ts` "Smoke: every route renders without errors /dashboard" | pass | fail |
| `mobile.spec.ts` "/dashboard has no horizontal page scroll" (here `ref-mobile.spec.ts`) | pass | pass (on the placeholder) |

Input count 15, differences 14, one group: the page is a placeholder, so the greeting heading, stat cards, panels and buttons are missing. Example: "greets the signed-in user by first name": `getByRole('heading', { name: /^Good (morning|afternoon|evening), Priya$/, level: 1 })` not found. Log: `.prime/tmp/RISC-55/sbs-new.log` in the programme folder.

Not this card: shell-navigation's "every sidebar link opens its page with the right heading and document title" needs every feature page; it stays deferred.

### INVEST and slice (`prime:slicing`)

One slice. Size: about 150 lines of page and 25 of config and spec wiring, under the 400 limit; roadmap of four steps. Independent: needs only what is on main. Valuable and testable: the page a person lands on after sign-in, with 15 reference specs. No split.

### Decisions for Plan (each with my proposed default)

1. Criteria: the 15 specs pass unchanged in the page-spec run; the page's states and role rules match the old template (component tests); existing tests unchanged, check, build and pipeline green. Default: as in Plan's proposed criteria.
2. Known differences: none expected. Default: none, old quirks kept.
3. Consequence: contained (client-side page over the in-browser mock back end). Default: contained.

### Decisions I took (SA-3)

- Card branch moved to the latest main (`ead3dc0`, RISC-51 merged) before any commit; the person's checkout was at `b1d8136`.
- Local runs in Playwright's image (no Linux npm on this machine); push over HTTPS.
- `bin/prime-card` fails on this machine (its first line carries a Windows line ending); I read the card with `relay card get` and run the other `bin` scripts through `python3`.

## Plan, the card lead (ripley, lead-hardayal), 2026-12-21

### In one paragraph

Replace the placeholder with the old component and template, over components and services already on main. One small service change: `dashboard.summary` takes an optional abort signal (as `dashboard.search` does), so a Refresh cancels the load before it, as the old `switchMap` did. The reference's `e2e/dashboard.spec.ts` comes over byte-identical and its specs, with the four other dashboard rows, run in two page-spec projects of their own. No difference from the old page is expected.

### Design

- `src/lib/core/services/dashboard.ts`: `summary: (signal?: AbortSignal) => api.get<DashboardSummary>('/api/dashboard/summary', { signal })`. Calls without a signal behave as today (RISC-24's tests unchanged).
- `src/routes/(app)/dashboard/dashboard.ts` (new, pure, copies of the old code so they test without a browser):
  - `greeting(hour, name)`: `Good morning` below 12, `Good afternoon` below 18, else `Good evening`, then `, ` and the first space-separated word of the name (empty when no user).
  - `RISK_COLORS = ['#10b981', '#f59e0b', '#f97316', '#ef4444']`.
  - `casesTone(overdue)`: `red` when not 0, else `violet`.
- `src/routes/(app)/dashboard/+page.svelte`:
  - greeting computed once when the page is made, from `new Date().getHours()` and `auth.user?.name` (the old constructor: it does not follow a later sign-in or the clock).
  - `load()`: aborts the previous controller, makes a new one, `state = withLoadState(dashboard.summary(signal))`; called once at start, by Refresh and by ErrorState's `onretry`. A superseded load's result is never shown.
  - Template: the old template block for block (Change map in Assess lists each binding). Rule codes and the Audit trail link through `HasRole roles={['compliance_officer', 'admin']}` (rule code fallback: plain text). Overdue: `isPast(dueAt)`; text `Overdue ` or `Due ` + `relativeTime(dueAt)`.
  - Loading: four `skeleton skeleton--card` in `grid grid--stats`, two `skeleton skeleton--panel` in `grid grid--2-1 mt`. Classes as the old template, so the global stylesheet (RISC-14) lays it out.
- e2e: `e2e/dashboard.spec.ts` copied byte-identical from risc-lab `cba2465`; `playwright.config.ts` desktop `testIgnore` gains `**/dashboard.spec.ts` (its deferred list is left alone: RISC-15's AC1 test pins it); `playwright.pages.config.ts` gains `dashboardSpecs` (15 titles: the 11 "Dashboard" specs, auth's two landing specs, the `/dashboard` smoke row, the `/dashboard` phone row) and projects `dashboard-desktop` (`dashboard.spec.ts`, `auth.spec.ts`, `resilience.spec.ts`) and `dashboard-phone` (`ref-mobile.spec.ts`), each with `grep: dashboardSpecs`, so no earlier card's pinned list changes.

### Roadmap

1. Test design: e2e spec copy and config lists, acceptance tests named by criterion (component tests over the page with the mock back end, unit tests over `dashboard.ts`).
2. `dashboard.summary` signal and `dashboard.ts`.
3. The page.
4. Pipeline green with the acceptance tests unchanged; sensitivity check; pull request ready for review.

### Known differences (the person's to categorise; my proposed category)

None proposed. Kept as the old page does, quirks included: the greeting is fixed when the page opens (it does not change at noon while the page stays open); with no user the greeting ends in ", "; the loading skeletons show again on every Refresh.

### Criteria (proposed here; agreed as written in RISC-Q106, below)

- AC1: The page-spec run passes, unchanged from risc-lab `cba2465`, the 11 specs of `e2e/dashboard.spec.ts`, auth's "signs in with e-mail and password and lands on the dashboard" and "a persona button signs in with one click", the `/dashboard` smoke row of `e2e/resilience.spec.ts` and the `/dashboard` phone row of the reference's `e2e/mobile.spec.ts`.
- AC2: The greeting equals the old one at the hour edges (11:59, 12:00, 17:59, 18:00) and for a one-word, a two-word and no user's name, shown by unit tests.
- AC3: On the rendered page with the mock back end: while loading, the skeletons; on a failed load, the error message and a Retry that loads again; on success, each stat card's value, hint, tone and link, each panel's data, the SLA empty state when there is none, "Overdue" or "Due" with the danger mark for a past due time, FP rate marked over 70; rule codes as links and the Audit trail link only for compliance officers and admins; Refresh and Retry cancel a load still in flight and show only the latest. Shown by component tests.
- AC4:
  - `npm run check`, `npm run typecheck:e2e` and `npm run build` pass.
  - The existing tests are unchanged and pass, the build budgets among them.
  - The new tests pass.
  - The pipeline passes on the last commit.

**Reference gates** (`.prime/facts.md`): type checking (reference `tsconfig.json`, strict): AC4 through `npm run check` and `npm run typecheck:e2e`; unit and e2e runners (Vitest; `playwright.config.ts`, `playwright.pages.config.ts`): AC1 to AC4; build budgets (reference `angular.json`): AC4 through `tests/build/RISC-11-AC7-component-styles.test.mjs` and `e2e/risc-15-budget.spec.ts`; linting and coverage thresholds: none in the reference, none here.

**Proposed consequence:** contained. A read-only client-side page over the mock back end in `localStorage`: no real data, money, security or other teams' code.

### Decisions I took (SA-3)

- The greeting and tone rules in a pure module, as RISC-47 did with its rules, so AC2 runs without a browser.
- Cancelling a superseded load with the request's abort signal rather than only ignoring its answer: the old `switchMap` cancelled the request, and the loading indicator (RISC-24) follows requests, so ignoring alone would keep the indicator on longer than the old page.
- Acceptance test names `RISC-55-ACn-…`.

### Fresh reader (exit criterion)

No specialist is listed in this run's brief, so no fresh agent could be started. I read the design again against the proposed criteria, the old component and template and the reference spec. Findings, each resolved:

1. The "high-risk KPI" spec expects `riskLevel=high(%2C|,)critical`: StatCard writes `,` plainly (Angular's encoding), so the link matches. No change.
2. The "analysts see rule codes" spec signs out and in as an officer on the same page: HasRole follows `auth.user`, but the greeting is fixed at creation. Sign-out leaves the page and sign-in lands on a new one, so the greeting is made again, as in the old app. No change.
3. The `/dashboard` phone row passes on the placeholder today, so on its own it proves nothing; AC1 keeps it because it is the reference's check that the full page has no horizontal scroll. No change.
4. The old `refresh$` is a `BehaviorSubject`, so the first load starts at once: `load()` is called on creation, not on mount after a tick. Design says "called once at start". Resolved.
5. RISC-24's AC3 test pins the dashboard requests the shell and page make: an optional signal adds no request. Test design runs it with the page in place. No change.

Second read, by a lead with fresh context (this run did not write the design), 2026-12-21: checked the design against main. `withLoadState` returns `{ current }` (the page reads `state.current`); `api.get` already takes `{ signal }` (as `dashboard.search` uses it); every component the template needs is in `src/lib/components/`; RISC-24's AC3 summary test spies on `api.get` and reads only the first argument (the path), so adding `{ signal }` keeps it unchanged and passing (SA-2). No new finding.

### Criteria agreed (RISC-Q106, answered by hardayal, 2026-12-21 10:37)

1. AC1 to AC4 as written under "Criteria" above (default accepted): these are the card's criteria.
2. Known differences: none; the old quirks are kept (greeting fixed when the page opens, ", " with no user, skeletons on every Refresh).
3. Consequence: contained.

Consequence: contained (a read-only client-side page over the in-browser mock back end: no real data, money, security or other teams' code)

## Test design, the card lead (ripley, lead-hardayal), 2026-12-21

Tests committed before any build: `7557e57`, then `9db174b` (main `8907ffd` merged in: RISC-53's transaction projects and RISC-55's dashboard projects side by side in `playwright.pages.config.ts`, `transactions.spec.ts` and `dashboard.spec.ts` both in the main desktop `testIgnore`; the AC1 helper also counts `transactionListSpecs` as an "other list"; two `it.each` tables put on one line so AC4's name check reads them). Draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/23 (linked).

### Criterion, test, where it runs

| Criterion | Test | Runs in |
|---|---|---|
| AC1 | `tests/acceptance/RISC-55-AC1-dashboard-specs.test.mjs` (7): `dashboard.spec.ts` blob `d7dd8c4e…` and its 11 titles; auth, resilience, ref-mobile blobs unchanged; `dashboardSpecs` anchored; projects `dashboard-desktop` and `dashboard-phone` select exactly the 15 titles out of every title of the four files; no other list or run takes them; the main run leaves `dashboard.spec.ts` out and keeps the two landing tests and the phone row deferred; pinned lines kept. That the 15 pass: the pipeline's E2E step (observed). | `node --test` |
| AC2 | `src/acceptance/risc-55/AC2-greeting.spec.ts` (7): `greeting(hour, name)` at 11, 12, 17, 18, 0, 23; one-word, two-word, no name; every hour for four names against the old `buildGreeting` (copied into `modules.ts` as `oldGreeting`). `AC2-page-greeting.svelte.spec.ts` (2): the rendered h1 is the old greeting for this hour, as analyst and admin. | Vitest `server`; `client` |
| AC3 | `AC3-dashboard-page.svelte.spec.ts` (14): skeletons while loading; error message and "Try again" that loads again; four stat cards (label, value, hint, tone, link); Active cases violet at 0 overdue, red at 3; Alert volume chip and chart; Customer risk legend, total, caption, colours in order; bar lists; Top rules with FP 70 plain, 71 marked; SLA items (link, badge, customer, id · rule, Overdue marked / Due plain) and View all; SLA empty state; Recent activity; Refresh shows skeletons, aborts the superseded request's signal, only the latest answer shows; a retry's load is aborted by a later Refresh. `AC3-dashboard-roles.svelte.spec.ts` (4): officer and admin see rule links to `/rules/<id>` and Audit trail; analyst and investigator see plain codes and no Audit trail. | Vitest `client` |
| AC4 | `tests/acceptance/RISC-55-AC4-tests-unchanged.test.mjs` (2): no test file changed or removed against main's tip; the six card test files present, every name `AC<n> …`. Check, typecheck:e2e, build, all tests and the pipeline: observed on the last commit. | `node --test`; the pipeline |

### How step 3 was done (each test can pass)

No recorded outputs of the old page exist beyond the reference e2e (Assess's side-by-side: 15 pass on the reference). A stand-in implementation following the Plan's design (`dashboard.ts`, `+page.svelte`, `dashboard.summary(signal)`) was written in the worktree, not committed, and saved at `.prime/tmp/RISC-55/standin/` in the programme folder (`+page.svelte`, `dashboard.ts`, `service-dashboard.ts`). Against it, in the Playwright image: the four Vitest files 27 of 27 pass, RISC-24's tests pass (log `td-standin.log`, `td-standin2.log`); `npm run check` 0 errors (`td-check.log`). One test fault found and fixed: the error-state check read the whole alert's text; it now reads the message paragraph. The node checks: RISC-55 AC1 7 of 7 and AC4's name check pass; every "no existing test changed" check fails only locally (`git ls-remote origin` over SSH has no key here) and runs in the pipeline.

### Pipeline on the test commit

Run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50785133269 on `9db174b` (failure, as expected). Acceptance checks, Check, Type check e2e, Build and Build output pass (so RISC-55 AC1's 7 and AC4's 2 node checks pass, and every earlier card's "tests unchanged" check). Unit tests: 4 files failed, 114 passed; the 20 failing tests are exactly the new ones, each for the missing page: `AC2-greeting` "dashboard.ts is missing (RISC-55 is not built yet)"; `AC2-page-greeting` the h1 reads the placeholder's "Dashboard"; every AC3 page and roles test times out waiting for the panels or skeletons the placeholder does not draw. No earlier test failed. E2E skipped after the unit step, so AC1's 15 e2e specs did not run here; Assess's side-by-side (`ead3dc0`) showed 14 of 15 fail on the placeholder and the `/dashboard` phone row passes on it. Log: `.prime/tmp/RISC-55/td-ci.log` in the programme folder.

## Checkpoint (ripley, 2026-12-21, context past half its budget)

- Done: Plan finished (criteria agreed in RISC-Q106; consequence contained); Test design finished (tests above, draft PR #23 linked, pipeline read). Card moved to Ready to build and released.
- Next (Build): copy the stand-in from `.prime/tmp/RISC-55/standin/` in the programme folder (`+page.svelte` and `dashboard.ts` to `src/routes/(app)/dashboard/`, `service-dashboard.ts` to `src/lib/core/services/dashboard.ts`); it passed all 27 card unit tests and `npm run check` locally. Then the full pipeline (E2E included: AC1's 15), the four sensitivity checks above, mark PR #23 ready, move to Ready for review.
- Notes: commits as in `.prime/facts.md`, push over HTTPS (`https://github.com/sandeepkumar-prime/risc-lab-svelte.git`; SSH has no host key here). Main moves fast: merge main before pushing (PR #23 was conflicting once, and a conflicting PR runs no pipeline). Locally, every "no existing test changed" check fails only on `git ls-remote` over SSH.

### Sensitivity check Build must run

Behaviour is new on this app (the page is a placeholder), so the tests must fail first. Build also runs, on the finished page: (1) make `greeting` use `<= 12`: AC2 "hour edges" must fail; (2) drop `controller?.abort()` from `load()`: AC3 "Refresh … cancels" must fail; (3) make `casesTone` always `violet`: AC3 "3 overdue … red" must fail; (4) drop the `HasRole` around Audit trail: AC3 roles "analyst … no Audit trail" must fail.

## Build, the card lead (ripley, lead-hardayal), 2026-12-21

Build commit `4514db5`: the Test design stand-in, unchanged, as the page (`src/routes/(app)/dashboard/+page.svelte`), the rules (`dashboard.ts`) and `dashboard.summary(signal?)`. Since the test commit `1f80bbb` only these three files and one line of `playwright.pages.config.ts` changed: no test file.

### Fault found and fixed

The merge commit `9db174b` left a stray `<<<<<<< HEAD` line in `playwright.pages.config.ts` (line 89), so that config did not load and every page-spec run would have failed. The test-commit pipeline did not show it because its E2E step was skipped after the unit step failed, and `typecheck:e2e` does not include that file. The line is removed in `4514db5`; no list or project changed.

### Pipeline on the build commit

Run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50795655597 on `4514db5`: success. Acceptance checks 151 of 151 (RISC-55 AC1's 7 and AC4's 2 among them); Check, Type check e2e, Build pass; Build output 2 of 2; unit 2273 of 2273 in 118 files (RISC-55's 27: AC2 7 + 2, AC3 14 + 4); E2E 115 + 75 + 16 + 19 + 15 passed, none failed, the page-spec run including all 15 AC1 specs in `dashboard-desktop` (14) and `dashboard-phone` (1). Log: `.prime/tmp/RISC-55/build-ci.log` in the programme folder.

### Sensitivity (Playwright image, retries 0)

Each mutant applied to the finished page, its test file run, the file restored (`git status` clean after). Log `build-sensitivity.log`, script `sensitivity.sh`.

| Mutant | Expected to fail | Result |
|---|---|---|
| 1 `hour <= 12` | AC2 hour edges | 5 AC2 tests fail (edges, every hour for 4 names) |
| 2 no `controller?.abort()` | AC3 Refresh cancels | 2 fail (Refresh; Try again then Refresh) |
| 3 `casesTone` always violet | AC3 3 overdue red | 2 fail (stat cards; 3 overdue red) |
| 4 Audit trail without `HasRole` | AC3 roles | 2 fail (analyst; investigator) |

### Local runs

In the Playwright image: `npm run check` 0 errors, `typecheck:e2e` and `build` pass, RISC-55 and RISC-24 unit files 63 of 63. The full local unit run shows 11 failures in earlier cards' files that read git history or golden files through git: the worktree's `.git` points to a host path the container cannot see. They pass in the pipeline (2273 of 2273); not a fault of this card.

## Build after the blind review, the card lead (ripley, lead-hardayal), 2026-12-22

The blind reviewer found the page faithful to the old one but six faults put into it left the card's 27 unit tests green. The page is unchanged; the tests were short.

- New file `src/acceptance/risc-55/AC3-dashboard-bindings.svelte.spec.ts` (8 tests, all AC3), beside the others, which are unchanged. AC4's list of six card files is left as it was, so it does not name this seventh.
- Main `edc88bd` merged in (`f86bf75`): the pull request conflicted in `playwright.config.ts` and `playwright.pages.config.ts` (RISC-52's, RISC-56's and other cards' lists beside this one's); both sides kept. AC1's 7 node checks pass on the result.

### Findings and the test that now fails

| Reviewer's fault | Test |
|---|---|
| No cancel on leaving the page | "leaving while the first load is in flight …", "leaving while a Refresh is in flight …" |
| Chart fed the case pipeline | "Alert volume: the chart draws the daily alert trend, and its tooltip counts "alerts"" |
| Chart unit "cases" | the same |
| SLA badge from status, not priority | "SLA at risk: the badge shows the priority of the alert, in its tone" |
| Avatar named by action, not actor | "Recent activity: each avatar is named for the actor, 28 pixels wide" |
| Changed page subtitle | "the page header: subtitle, Refresh and My queue with their icons, and the document title" |

Two more tests cover faults of the same kind the reviewer did not name: the panels' rows, headings, subtitles and columns; the icons.

### Sensitivity

`.prime/tmp/RISC-55/mutants2.mjs` in the programme folder, run in the Playwright image over a scratch copy of the page: the unchanged page passes 35 of 35 card unit tests; each of 17 faults (the reviewer's seven and ten more: avatar size, My queue link and icon, chip, stat card and empty-state icons, a panel subtitle, a column heading, the document title, a grid class) fails at least one. Log `mutants2.log` there.

### Pipeline

`npm run check` has 0 errors locally. The pipeline on the branch's last commit, which carries this section, is linked from the card's Build comment and from pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/23.

## Verify, Verify (Tess), 2026-12-22

**Verdict: sent back to Build.** The page behaves as the old one in every reachable input I ran, but no test guards one behaviour the person chose to keep: the greeting is fixed when the page opens.

Checked blind at head `f1d4f44` (up to date with main `edc88bd`), against risc-lab `cba2465`. The wording of AC1 to AC4 used here is the one in the answered question on the tracker, since the full text is in this file, which I did not read. I read the card's tests and the Playwright configuration. For three mutants I also saw three source lines (the page's `title` line, the `greeting` signature, `RISK_COLORS`), after the side-by-side run was done.

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 the old 15 dashboard checks pass unchanged | `RISC-55-AC1-dashboard-specs.test.mjs`; the 15 specs in the two dashboard projects | [head](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50997728630) | Holds: 15 of 15 passed. The four spec files have the same git blobs as risc-lab `cba2465` (compared by me) |
| AC2 the greeting matches at the hour edges | `AC2-greeting.spec.ts`, `AC2-page-greeting.svelte.spec.ts` | head | Tests passed and behaviour matches, but **a test is missing** (finding 1) |
| AC3 loading, error, data and role rules match | `AC3-dashboard-page`, `-bindings`, `-roles` | head | Holds: 26 tests passed |
| AC4 existing tests unchanged, pipeline green | `RISC-55-AC4-tests-unchanged.test.mjs`; the whole pipeline | head | Holds: 2,420 unit tests in 131 files and every end-to-end run passed |

Red run: [50786133899](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50786133899), "Unit tests" step, 4 of the card's test files failing (20 tests) before the build. `AC3-dashboard-bindings` was added later, after review, so it has no red run; the mutants below show it can fail. The other card tests are unchanged since `9db174b`.

### Finding 1: nothing notices a greeting that changes while the page is open
The person's answer (item 2) keeps "greeting fixed when the page opens". The page does this today: opened at 11:59 and refreshed at 12:30, old and new both still say "Good morning, Priya", and both say "Good afternoon, Priya" after leaving and coming back. But two mutants survive all 35 unit tests and all 15 dashboard end-to-end checks:
- the greeting recomputed as the clock moves;
- the greeting derived from the signed-in user instead of read once.

Reproduce: in `+page.svelte` replace `const title = untrack(() => greeting(...))` with `const title = $derived(greeting(...))`, or with the interval version in `RISC-55-verify/mutants-2.mjs`, and run `npx vitest --run src/acceptance/risc-55`: 35 pass.
Needed: a new AC2 test that opens the page before noon, moves the clock past noon, presses Refresh, and expects the greeting unchanged; and that a changed user name does not change it either. No source change is needed.

### Side by side
Production builds of both apps, the same stored data and clock, Chromium: 153 inputs (8 users, 6 hours, 6 time zones, 7 locales, phone, 9 user names, empty, missing and odd values in the data the summary is built from, due times around now, outage, rejected sessions). Compared: address, document title, visible text, full-page screenshot bytes, uncaught errors, and the element tree of `<main>`.
- Visible text equal in 148, screenshot bytes equal in 151, address, title and error count equal in all 153.
- Both apps generate the same seed, byte for byte.
- 30 recorded steps on each side (loading, Refresh, Refresh twice, outage, Try again, all 18 links by click, chart tooltip): same.
- Not compared in the element tree: attributes on `<app-*>` host elements, `<router-outlet>`, the `<app-dashboard>` host, `routerlink`, framework marker attributes and classes, comments, white space next to a tag.

Differences, none reachable through the app, so not findings:
- An alert or rule id holding `/`, `?`, `#` or null is escaped in the old link and not in the new one (6 inputs). Ids come only from the seed (`AL-00184`, `R001`).
- A session whose user has no name: the old app shows a blank page, the new one "Good morning, ". Every seeded user has a name.
- Rule data missing from storage: both show the error state; the minified variable in the engine's message differs ("M" and "i is not iterable").
- Three rejected sessions land on the sign-in page, same address and same screenshot; the only text difference is one line, "Sign in · RiskGuard", that appears in the new page's body text and not in its screenshot (it looks like the framework's page announcer for screen readers). That page is not this card's.

### Sensitivity
18 mutants of my own applied: 16 killed, 2 survived (finding 1). Three patterns found no match on the first try: the greeting and risk colour ones were rewritten and rerun (in the counts), the "overdue tone" one never matched, so it was not tested as a mutant (`AC3 with 0/3 overdue cases` covers both tones). Recipes, results and harness: `docs/cards/RISC-55-verify/`.


## Build after Verify, the card lead (ripley, lead-hardayal), 2026-12-22

Verify found the page right but no test that notices a greeting which changes while the page is open (finding 1). The page is unchanged; the test is added.

- New file `src/acceptance/risc-55/AC2-greeting-fixed.svelte.spec.ts` (2 tests, both AC2), beside the others, which are unchanged. AC4's list of card files is left as it was, so it does not name this file.
  - Opened at 11:59, the clock moved to 12:30, then Refresh: the heading stays "Good morning, Priya". Opened again: "Good afternoon, Priya", which shows the moved clock does reach the page.
  - The signed-in user's name changed through `auth.refreshProfile()`: the heading is unchanged, before and after Refresh.
- Only `Date` is faked, so a page that followed the clock with a timer would still do so. Each summary answer has its own open alert count, so the test knows Refresh finished.
- Main `2459cfa` (RISC-57) merged in, with no conflict.

### Sensitivity

In the Playwright image, on a scratch copy of the merged branch: the unchanged page passes 37 of 37 card unit tests. Script `.prime/tmp/RISC-55/mutants3.mjs` and log `mutants3.log` in the programme folder.

| Mutant | Result |
|---|---|
| Greeting derived from the user (Verify's) | killed, 1 test |
| Greeting recomputed on an interval (Verify's) | killed, 2 tests |
| Greeting recomputed on Refresh (added here) | killed, 2 tests |

The new tests pass on the page as it was already built, so they have no red run in the pipeline; the mutants are what show they can fail.

### Pipeline

`npm run check` has 0 errors in the same image. The pipeline on the branch's last commit, which carries this section, is linked from the card's Build comment and from pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/23.

## Build after the third blind review, the card lead (ripley, lead-hardayal), 2026-12-22

The blind reviewer found one fault that left all 37 card unit tests green: SLA at risk showing only its first two alerts. The earlier tests fed that panel two alerts, so they could not see a shortened list. The page is unchanged; the test is added.

- New file `src/acceptance/risc-55/AC3-dashboard-rows.svelte.spec.ts` (2 tests, both AC3), beside the others, which are unchanged. AC4's list of card files is left as it was, so it does not name this file.
  - SLA at risk against the mock back end's own summary: all six alerts, in order, each with its link, badge, customer, id and rule, due time and overdue mark.
  - Top rules likewise: all five rules, in order, with name, alerts and FP rate. The earlier test of those texts used three rules; only the role tests, which read the codes, saw all five.
- The seed sets its times as offsets from now with a fixed random sequence, so the six alerts do not depend on the hour the test runs.
- Main has nothing the branch lacks (`2459cfa`), so there was no merge.

### Sensitivity

In the Playwright image, on a scratch copy of the branch with a fresh `npm ci`: the unchanged page passes 39 of 39 card unit tests, and each of 12 faults fails at least one. Script `.prime/tmp/RISC-55/mutants4.mjs` and log `mutants4.log` in the programme folder.

| List | Faults, all killed |
|---|---|
| SLA at risk | first two (the reviewer's), first five, without the first, reversed, overdue ones dropped |
| Top rules | first three, first four |
| Recent activity | first seven |
| Alerts by scenario, Case pipeline, Customer risk | the last entry dropped, one fault each |
| Alert volume | the first day dropped |

The new tests pass on the page as it was already built, so they have no red run in the pipeline; the faults are what show they can fail.

### Pipeline

`npm run check` has 0 errors in the same image. The pipeline on the branch's last commit, which carries this section, is linked from the card's Build comment and from pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/23.

## Build after the fourth blind review, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

The blind reviewer found that greeting by the UTC hour (`getUTCHours()`) left all 39 card unit tests green, because every page test ran in a UTC browser. The page is unchanged; a test is added.

- New file `src/acceptance/risc-55/local-time/AC2-greeting-local-hour.svelte.spec.ts` (3 tests, AC2). It runs in the three zone projects of `vite.config.ts` that RISC-28 made (Pacific/Kiritimati UTC+14, America/New_York UTC-4, Australia/Adelaide UTC+9:30), so 9 runs. At 09:00, 14:00 and 20:00 local time it expects morning, afternoon and evening, and first asserts that the UTC hour would give another greeting, so each run can tell the two clocks apart.
- `vite.config.ts`: the zone projects also include `src/acceptance/risc-55/local-time/**`, and the plain `client` project leaves it out. No other project changes.
- Main (RISC-61, user management) merged in, commit `1f95273`: `playwright.config.ts` ignores both `dashboard.spec.ts` and `admin.spec.ts`; `playwright.pages.config.ts` keeps main's projects and adds the two dashboard ones, as the reviewer asked.

### Sensitivity

On this machine: the page as built passes 9 of 9; with `getHours()` changed to `getUTCHours()` all 9 fail (for example Kiritimati 09:00 shows "Good evening, Priya"); restored afterwards.

### Local runs

Full `vitest --run`: 151 files, 2545 tests pass. `npm run check`: 0 errors. `node --test tests/acceptance/*.test.mjs`: pass. Logs in `.prime/tmp/RISC-55/` in the programme folder.

### Pipeline

The pipeline on the branch's last commit, which carries this section, is linked from the card's Build comment and from pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/23.

## Verify, Verify (Tess), 2026-12-23

Verdict: send back to Ready to build. Checked main b2ee9d3 against head afd2607, source-blind, from the card's description and the person's answers (AC1 to AC4 as written; no known differences, old quirks kept; contained, one verifier). No Note line in the brief.

**Why it goes back.** Main moved after the last pipeline run (RISC-60 merged at 08:55 UTC; run 51234226715 ran at 03:05 UTC on the merge with the older main). `git merge-tree origin/main HEAD` now reports a CONFLICT in `playwright.config.ts`, the desktop project's `testIgnore`: main adds `'**/rules.spec.ts'`, this branch adds `'**/dashboard.spec.ts'`. The pull request cannot merge, and no pipeline has run the change with current main, so AC4 (pipeline green) is not shown for what would be merged. Builder: merge main, keep both entries in `testIgnore`, push, and get the pipeline green; nothing else is asked.

**Per criterion, on head afd2607** (pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51234226715, success):

| Criterion | Test | Result |
|---|---|---|
| AC1 the old app's 15 dashboard checks pass unchanged | e2e dashboard.spec.ts (11), auth.spec.ts (2), resilience /dashboard, ref-mobile /dashboard, projects dashboard-desktop and dashboard-phone; tests/acceptance/RISC-55-AC1-dashboard-specs.test.mjs | pass in the run; 15/15 in my own run on head, 15/15 on the reference, 1/15 on main |
| AC2 greeting at the hour edges | src/acceptance/risc-55/AC2-greeting.spec.ts, AC2-greeting-fixed, AC2-page-greeting, local-time/AC2-greeting-local-hour (Adelaide, New York, Kiritimati) | pass |
| AC3 loading, error, data and role rules | src/acceptance/risc-55/AC3-dashboard-page (14), -bindings (8), -roles (4), -rows (2) | pass |
| AC4 existing tests unchanged, pipeline green | tests/acceptance/RISC-55-AC4-tests-unchanged.test.mjs; whole pipeline | pass on head; not shown on head merged with current main (conflict) |

Red run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50785133269 (9db174b): 20 RISC-55 tests failed before the build.

Existing tests: `git diff --name-status origin/main...HEAD` shows no test file present on main modified or deleted. The reference specs in e2e/ (dashboard, auth, resilience, mobile as ref-mobile, support/) are byte-identical to risc-lab.

**Side-by-side** (my own harness, reference Angular build against head build, served statically from fresh clones): 40 scenarios, compared the normalised DOM of `<main>`, the page title and console errors; 40 same, 0 differ. Normalisation, and why: framework wrapper elements (custom tags), `ng-*`/`svelte-*` classes, `_ng*`, `routerlink` and `aria-current` attributes dropped, whitespace collapsed (framework markup only). Clock frozen with Playwright `setFixedTime`. Inputs: 6 personas; greeting at 00:00, 11:59:59, 12:00, 17:59:59, 18:00, 23:59:59 UTC; Kolkata, New York, Kiritimati, Adelaide at their hour edges; locales ar-EG, hi-IN, fa-IR, de-DE, ja-JP, tr-TR; phone (Pixel 7); error state and Try again; loading skeletons and skeletons again on Refresh; mock DB variants (the reference's seed injected into both): seed, no overdue cases, one overdue case, no SLA risk, SLA due edges (-1 ms, 0, +1 s, 23 h, 24 h, -40 d), FP rate 70, 70.01, 69.99, 71, 0, empty data, single-word name, double-spaced name, long and HTML-like texts, one of each. Not covered by the sweep: which answer shows when two loads race (data is identical); the mutant below covers it.

**Sensitivity** (prime-sensitivity on a copy of head, `npx vitest --run src/acceptance/risc-55`): 13 of 13 KILLED: morning edge `<= 12`, afternoon edge `< 17`, full name for first name, risk colours high/critical swapped, FP rate marked at `>= 70`, overdue never red, Overdue/Due swapped, rule links for admin only, Audit trail for every role, Active cases always red, no cancellation on Refresh, three card skeletons, open-alerts hint text. Making the mutants meant locating those lines in `+page.svelte` and `dashboard.ts` by search; I read no more of the change.

Scripts and output: verifier scratch folder (`.prime/tmp/RISC-55/verifier-1/`, scripts/, sbs/, sens-*.log).

## Build after Verify's second send-back, the card lead (ripley, lead-sandeep.kumar), 2026-12-23

Verify asked only for main to be merged. Main (RISC-58 SAR list, RISC-60 rules, RISC-62 audit and system) merged in, commit `657b926`. The one conflict was the desktop project's `testIgnore` in `playwright.config.ts`: it now ignores `sar.spec.ts`, `rules.spec.ts` (main's) and `dashboard.spec.ts` (this card's), with `admin.spec.ts` as before. `playwright.pages.config.ts` merged without conflict: main's sar, rules and admin-system projects beside the two dashboard ones. No page code or test changed.

Local: `node --test tests/acceptance/*.test.mjs` 262 of 262 pass (AC1 and AC4 checks included; log `.prime/tmp/RISC-55/node-acc-merge.log` in the programme folder). The pipeline on the branch's last commit, which carries this section, is linked from the card's Build comment and from pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/23.


## Verify, Verify (Tess), 2026-12-23 (second check, after main merged)

Checked main 5822543 against head ddc06dc, source-blind, in fresh clones in my own scratch folder. Criteria from the person's answer on the tracker (AC1 to AC4 as written; no known differences, old quirks kept; contained, one verifier).

| Criterion | Test | Run | Result |
|---|---|---|---|
| AC1 the old app's 15 dashboard checks pass unchanged | e2e dashboard/auth/resilience/ref-mobile (byte-identical to the reference), RISC-55-AC1 acceptance checks | [51347083617](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/51347083617) | pass 15/15; my run: reference 15/15, head 15/15, main 1/15 |
| AC2 greeting matches at the hour edges | src/acceptance/risc-55/AC2-* and local-time/AC2-* (New York, Adelaide, Kiritimati) | 51347083617 | pass |
| AC3 loading, error, data and role rules match the old page | src/acceptance/risc-55/AC3-* | 51347083617 | pass |
| AC4 existing tests unchanged, pipeline green | RISC-55-AC4 acceptance check; whole pipeline | 51347083617 | pass; no test file on main modified or deleted |

Red run: [50785133269](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/50785133269) (9db174b, failure, before the build).

Merge with main: clean (main is an ancestor of head).

Side-by-side, reference Angular build against head build: 40 scenarios (6 personas; greeting at 00:00, 11:59:59, 12:00, 17:59:59, 18:00, 23:59:59 UTC and at the edges in Kolkata, New York, Kiritimati, Adelaide; locales ar-EG, hi-IN, fa-IR, de-DE, ja-JP, tr-TR; phone; error and Try again; loading and Refresh skeletons; mock data: seed, no or one overdue case, no SLA risk, SLA edges, FP rate 70/70.01/69.99/71/0, empty, single-word and double-spaced names, long and HTML-like texts, one of each). Compared: normalised DOM of the main region, page title, computed colours, console errors. Masked: framework wrapper elements, ng-/svelte- classes and attributes, routerlink and aria-current attributes. 40 same, 0 differ. Instrument check: reference against main differs.

Sensitivity: 13 mutants of my own on head (greeting edges 12 and 18, full name, risk colour order, FP threshold, overdue colour, Overdue/Due swapped, rule link role, audit role, cases tone, no cancel on Refresh, three skeletons, alert hint text): 13 of 13 killed. Undoing the change (main) fails 14 of the 15 old checks.

Gaps: none found.
