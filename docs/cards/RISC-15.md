# RISC-15: Layout and app shell with routing

Slice of RISC-1. Branch `card/RISC-15`, made from main at `40e15b8` (RISC-6, 7, 8, 11, 12, 14, 19 and 23 merged).

## Assess, the card lead, 2026-12-11

### In one paragraph

The card ports the old app's shell (sidebar with role-filtered navigation, collapse, mobile menu, top bar with global search, notifications, theme toggle and account menu, progress bar) and its routing (root redirect, role guards on SAR, rules and admin, page titles, not-found). The app component's job (toast and confirm mounted once) is already done by RISC-12 in `src/routes/+layout.svelte`. About 300 reference lines; the port should be about 350 lines, inside the size limit. **One slice**, which a person can try by signing in. It is **not independent**: search, notifications and the progress bar need RISC-24 (in Build), so Build should start after RISC-24 merges. The side-by-side shows one group of differences: every signed-in reference spec stops at the missing shell.

### Where the application sits

- New app: repository root of `risc-lab-svelte` (SvelteKit 3, Svelte 5, Node >= 22.17, adapter-static, single-page app, `ssr = false`).
- Old app (read only): `risc-lab` at `cba2465`.

| Old file | What it holds | Lines | Status in the new app |
|---|---|---|---|
| `app.component.ts` | router outlet, toast container, confirm dialog | 11 | done (RISC-12, `src/routes/+layout.svelte`) |
| `app-routing.module.ts` | `/login`; shell with AuthGuard; `''` -> `dashboard`; 9 lazy feature routes with titles; RoleGuard on `sar` (investigator, compliance_officer, admin), `rules` and `admin` (compliance_officer, admin); `**` -> not found; `scrollPositionRestoration: 'top'` | 56 | sign-in guard, `/login`, not-found done (RISC-11). **This card**: root redirect, role guards wired to routes, titles, routes for the 8 features without pages |
| `layout/nav.ts` | 9 nav items in 3 sections, roles per item | 21 | **this card** |
| `layout/shell.component.ts` + `.html` | sidebar, collapse (`riskguard.sidebar`), theme (`riskguard.theme`, `data-theme`), mobile menu and scrim, search (250 ms debounce, 2+ characters, groups customers, alerts, cases, "Searching…", "No matches for “…”"), notifications (unread count, mark all read, open target), account menu (name, email, team, "My open alerts", "My active cases", sign out), menus close on navigation and click outside, progress bar | 221 | **this card**, on RISC-24's `dashboard` service and loading indicator |

No unit spec for the shell or routing in the reference. Its proof is the black-box e2e specs below.

### Baseline (before the change)

On `40e15b8`, in Playwright's image `mcr.microsoft.com/playwright:v1.65.2-noble` (this machine lacks Chromium's libraries, and its `npm` is the Windows one), script `docs/cards/RISC-15-sbs/baseline.sh`, logs in `.prime/tmp/RISC-15/baseline/` of the programme folder:

- `npm ci`, `npm run check` (0 errors, 0 warnings), `npm run typecheck:e2e`, `npm run build`: pass.
- Acceptance checks (`node --test tests/acceptance/*.test.mjs`): **42 of 42**.
- Build output (`node --test tests/build/*.test.mjs`): **2 of 2**.
- Unit (`npm run test:unit`): **934 of 934** in 51 files.
- E2E (`npm run test:e2e`): **33 of 33** (desktop and mobile).
- Pipeline on main at `40e15b8`: [run 48716397277](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48716397277), green.

### Commands (the new app's own)

`npm ci`, `npm run check`, `npm run typecheck:e2e`, `npm run build`, `npm run test:unit`, `npm run test:e2e` (port 4317 or `BASE_URL`), `node --test tests/acceptance/*.test.mjs`, `node --test tests/build/*.test.mjs`. Pipeline: `.github/workflows/ci.yml`. In the container: mount the worktree at `/w` and the main repository's `.git` at its own path.

### Change map

- Lands in: `src/routes/(app)/+layout.svelte` (the shell, now a bare frame), a new `src/lib/layout/nav.ts` (or beside the shell), `src/routes/+page.svelte` or a `+page.ts` (root redirect), `src/routes/(app)/{alerts,cases,customers,transactions,screening,sar,rules,admin}/` (placeholder pages with the reference's titles until each feature card), `+layout.ts` in `sar`, `rules`, `admin` calling RISC-11's `requireRole` (`src/lib/core/guards/guards.ts`).
- Uses: `auth` (`src/lib/core/services/auth.svelte.ts`: `user`, `hasRole`, `logout`), `Icon`, `Avatar`, `clickOutside`, `relativeTime`, `ROLE_LABEL` and the case status label (`src/lib/core/utils/workflow.ts`), RISC-24's `search`, `notifications`, `markAllRead` and `createLoadingIndicator()`.
- Entry points: every signed-in address; `/` for the redirect.
- What runs it: the browser. `npm run build` makes a static site; `vite preview` or Playwright's web server serves it, and the static fallback `index.html` answers every route. On success the shell renders and writes only `localStorage` (`riskguard.sidebar`, `riskguard.theme`) and the `data-theme` attribute. On failure: a failed search or notification read shows nothing (reference catches it); a failed "Mark all read" toasts through RISC-11's request layer; a role refusal redirects to `/dashboard` with the "Access restricted" toast (RISC-11's `requireRole`). Nothing is written to disk.

### Change readiness

Verdict: **proceed with review**. Planned change, five files named; no codebase assessment, no built head and no canary to measure. Card: `.prime/tmp/RISC-15/readiness/changes/RISC-15-port-the-reference-s-shell-n-2026-12-11.md` in the programme folder.

### The old app's gates

Recorded in `.prime/facts.md` ("Reference gates") this run: Karma/Jasmine `src/**/*.spec.ts`, Playwright `e2e/**/*.spec.ts`, TypeScript strict with extra flags and Angular strict templates, no lint, no coverage threshold, bundle budgets. Nothing new for this card.

### Side-by-side

Inputs: the reference's own specs that touch the shell, byte-identical from `cba2465`: `shell-navigation.spec.ts` (20, desktop), `mobile.spec.ts` (20, mobile; copied as `ref-mobile.spec.ts` because the new app's `e2e/mobile.spec.ts` is RISC-7's own test), and `auth.spec.ts` (14, desktop; nothing deferred). 54 tests.

- Old: all 54 pass (RISC-6's recorded run at `cba2465`, `docs/cards/RISC-6-e2e-baseline.txt`).
- New, at `40e15b8`: **6 pass, 48 fail** (`docs/cards/RISC-15-sbs/summary.txt`; script `run-new.sh`; config change `playwright-config.diff`; log `.prime/tmp/RISC-15/sbs/out/` in the programme folder).
- One group of differences: **no shell**. All 48 stop at the sign-in fixture's wait for the "Account menu" button (`e2e/support/fixtures.ts` line 52), example `shell-navigation.spec.ts:14 analyst sees exactly the permitted sidebar links`. Nothing masked; pass or fail per test compared.

What the shell alone can make pass (with RISC-24 merged and placeholder routes): 23 of the 48.
- shell-navigation, 18: four role link sets, five role redirects, active link, not-found, root redirect, search by ID, search with no matches, notifications, theme, account menu, collapse.
- mobile, 2: sign-in page fits, sidebar behind the menu button.
- auth, 3: expired session, signing out, signed-in user visiting `/login`.

Need feature pages, stay deferred by title naming their card, 25: "every sidebar link opens its page" (all features, dashboard greeting), "global search finds customers…" (customer page, RISC-13), 17 mobile "no horizontal page scroll" (each page's heading), "alert triage on a phone" (RISC-16), auth "signs in … lands on the dashboard", "persona button" (dashboard), "returns to the originally requested page", "a token the API rejects" (alerts, RISC-16), "session survives a reload" (cases).

### INVEST

- Independent: no. Search, notifications and the progress bar need RISC-24 (Build). A person split RISC-24 out of this card (comment 2026-12-10 10:28), which I take as the slicing agreed. RISC-19 and RISC-11, named as blockers on 2026-12-10, are merged.
- Negotiable: yes; placeholders and the handling of the scaffold's home-page tests are open (below).
- Valuable: yes; every page card needs the shell, and 23 reference specs and 6 of RISC-11's deferred specs turn on.
- Estimable: yes; about one working day.
- Small: about 350 lines of source; one pull request; roadmap of four steps (nav and shell, routing and guards, placeholders, specs undeferred).
- Testable: yes, by the 23 reference specs plus unit tests for the nav filter and the shell's state.

### Decisions for Plan (each with my default)

1. **The scaffold's home-page tests.** RISC-7's `e2e/home.spec.ts` ("AC5 home page loads with the title and heading RiskGuard"), `e2e/mobile.spec.ts` (AC5, checks the `RiskGuard` heading at `/`) and `src/routes/page.svelte.spec.ts` (AC4) pin a placeholder home page; the reference sends `/` to `/dashboard` (or `/login` when signed out). Standing answer SA-2 keeps existing tests unchanged, so this needs the person. Default: retire the three heading checks (the reference's "root URL redirects to the dashboard" replaces them) and keep the environment checks, pointed at `/login`; move RISC-7's mobile check to `e2e/scaffold-mobile.spec.ts` so the reference's `mobile.spec.ts` can come in byte-identical. RISC-14's `styles.spec.ts` keeps passing on `/login` unchanged.
2. **Feature routes with no page yet** (alerts, cases, customers, transactions, screening, SAR, rules, admin; only customers RISC-13 and alerts RISC-16 have cards). Default: placeholder pages with the reference's document titles and a one-line note, no copied heading, each replaced by its feature card; specs that need page content stay deferred by title with the card named.
3. **Proof**: the 23 reference specs above, byte-identical, undeferred on this card, plus unit tests. Default yes.

Questions are asked once, at Plan.

## Plan, the card lead, 2026-12-11

The first Plan run ended with no plan written (a person released its claim at 08:06). This run picks up from Assess.

### Design

- **Navigation** `src/lib/layout/nav.ts`: the reference's nine items in three sections, each with its roles, and `visibleNav(role)` that keeps a section only when one of its items is left. Pure, so unit-tested without a browser.
- **Shell** `src/routes/(app)/+layout.svelte` (now a bare frame), split where the file would pass about 150 lines into `src/lib/layout/Sidebar.svelte` and `Topbar.svelte`. Same markup, classes and texts as `shell.component.html`, because RISC-14's global stylesheet already styles them and the reference specs find elements by role and text.
  - Sidebar: role-filtered links with the active one marked (`aria-current="page"`, the reference's class), collapse remembered in `localStorage['riskguard.sidebar']`; on a phone a menu button opens it over a scrim, closed by navigation, the scrim or Escape.
  - Top bar: global search (RISC-24's `dashboard.search` with an `AbortController` per query, 250 ms wait, 2+ characters, groups customers, alerts, cases, "Searching…", "No matches for “…”", a result or an exact ID opens its page); notifications (`dashboard.notifications` on mount, unread count, open target, `markAllRead`); theme toggle (`riskguard.theme`, `data-theme` on `<html>`, applied at the moment the reference applies it; see Fresh reader 5); account menu (name, email, team, "My open alerts", "My active cases", sign out through `auth.logout()`; the dashboard placeholder's own "Sign out" button goes, see Fresh reader 2). Menus close on navigation (`afterNavigate`) and on a click outside (RISC-19's `clickOutside`).
  - Progress bar: `createLoadingIndicator()` from RISC-24, shown while `visible`.
- **Routing**
  - `/`: `src/routes/+page.ts` redirects to `/dashboard`; the `(app)` sign-in guard (RISC-11) then sends a signed-out visit on to `/login`. `src/routes/+page.svelte` and its unit spec go (see Known differences 1).
  - Role guards: `+layout.ts` in `(app)/sar`, `(app)/rules` and `(app)/admin`, which `await parent()` (the sign-in guard first) and then call RISC-11's `requireRole` with the reference's roles. Each folder has a `[...path]` placeholder so the guard covers every address below it (the reference spec deep-links `/rules/R001`, `/admin/audit`).
  - Placeholders: `(app)/{alerts,cases,customers,transactions,screening,sar,rules,admin}/+page.svelte` and a `[...path]/+page.svelte` in every one of them, each with the reference's document title and one line naming its card; no copied heading. Each feature card replaces its folder.
  - Titles: each route's `<svelte:head>` with the reference's `<Title> · RiskGuard`. Scroll to top on navigation is SvelteKit's default, as `scrollPositionRestoration: 'top'`.
- **E2E**: the reference's `e2e/shell-navigation.spec.ts` copied byte-identical; its `e2e/mobile.spec.ts` copied byte-identical in content as `e2e/ref-mobile.spec.ts`, because `e2e/mobile.spec.ts` is RISC-7's own test (my decision, SA-3; imports are relative to `e2e/`, so the content runs unchanged). The 23 specs named under "Side-by-side" in Assess come out of `deferredSpecs`; the other 25 stay there by title, each tagged with the card that turns it on.

### Roadmap

1. Test design: merge `main` (with RISC-24 if merged); copy the two reference specs; undefer the 23; unit tests for `visibleNav` and the shell's stored state; acceptance checks named `RISC-15-ACn-…`; draft pull request; pipeline red.
2. `nav.ts`, sidebar, collapse, mobile menu.
3. Top bar: search, notifications, theme, account menu, progress bar.
4. Routing: root redirect, role guards, placeholders, titles; the scaffold's home-page checks per the person's answer.
5. All commands and the pipeline green on the last commit; ready for review.

Build needs RISC-24 merged (pull request 9, in Verify). Test design can start before: the interfaces it uses (`dashboard.search(q, signal)`, `notifications()`, `markAllRead()`, `createLoadingIndicator()`) are fixed on that pull request.

### Known differences (the person's to categorise; my proposed category)

1. **`/` no longer shows the scaffold's "RiskGuard" page**: it goes to `/dashboard`, or `/login` when signed out, as the reference does. Three existing checks assert the old page: `e2e/home.spec.ts` "AC5 home page loads with the title and heading RiskGuard", the heading line of `e2e/mobile.spec.ts` "AC5 home page loads on mobile", and `src/routes/page.svelte.spec.ts` "AC4 shows the RiskGuard heading". SA-2 keeps existing tests unchanged, so this needs the person. Proposed: **intended**; retire those three heading checks (the reference's "the root URL redirects to the dashboard" replaces them), keep every environment check unchanged (they still pass after the redirect).
2. **Feature pages are placeholders** with the reference's titles until each feature card. Proposed: **outside the agreed inputs** of this card; the 25 reference specs that need page content stay deferred by title with their card named.
3. **Not run by the harness**: those 25 specs (listed under Side-by-side in Assess). They run when their cards land.

Nothing else differs as a person sees it: the stored keys (`riskguard.sidebar`, `riskguard.theme`), the `data-theme` attribute, texts, titles and redirects are the reference's.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1 The reference's `e2e/shell-navigation.spec.ts` and `e2e/mobile.spec.ts` (as `e2e/ref-mobile.spec.ts`) are in the app with content unchanged from risc-lab `cba2465`, and in the pipeline the shell's specs from those and `e2e/auth.spec.ts` listed in the card file pass; the rest are left out by title, each naming the card that will turn it on.
- AC2 The sidebar shows the reference's links, in its three sections, only to the roles the reference allows; marks the active link; collapses and expands, remembered across visits; on a phone sits behind a menu button and closes when a link is followed.
- AC3 The top bar keeps the reference's global search (two or more characters, results grouped as customers, alerts and cases, "No matches" message, an ID opens its page), notifications (unread count, open target, mark all read), theme toggle (dark mode remembered), and account menu (name, email, team, "My open alerts", "My active cases", sign out); menus close on navigation and on a click outside; a progress bar shows while requests run.
- AC4 `/` opens the dashboard (sign-in when signed out); SAR is open to investigators, compliance officers and admins, rules and admin to compliance officers and admins, at every address below them, and others are sent to the dashboard with "Access restricted"; every reference route has its document title; feature routes without a page yet show a placeholder.
- AC5 `npm run check`, `npm run typecheck:e2e` and `npm run build` pass; the existing tests are unchanged and pass, except the three scaffold heading checks named in Known differences 1, which are retired; the new tests pass; the pipeline passes on the last commit.
- AC6 Bundle budgets from the reference's `angular.json`: a first signed-in visit to `/dashboard` loads under 1.5 MB of JavaScript and CSS, and no component's own styles exceed 4 kB (RISC-11's build check covers the new components).

Reference gates (`.prime/facts.md`): type checking (reference `tsconfig.json` strict) in AC5 through `npm run check` and `typecheck:e2e`; build budgets (`angular.json`) in AC6; unit and e2e runners as set by RISC-7; linting and coverage thresholds: none in the reference, none here.

Proposed consequence: contained (a client-side shell over the mock back end: no real data, money or other teams' code; the role redirects are the reference's, client-side, and the blind review should check them per role).

Slices: one, agreed by a person when RISC-24 was split out (comment 2026-12-10 10:28). Not asked again.

### Decisions I took (SA-3)

- Reference mobile spec as `e2e/ref-mobile.spec.ts`, not moving RISC-7's file: no existing file moves.
- Shell split into a layout and two components, to keep each file readable and each component's styles under 4 kB.
- Acceptance test names `RISC-15-ACn-…`, as RISC-11 and RISC-14 did, so this card's AC numbers stay apart from RISC-7's.

### Fresh reader (exit criterion)

Not met by a helper with fresh context: this run's brief names no specialists, and only the run script may start agents. Gap, recorded here and in the done comment. I read the design again against the criteria in a later turn, with the reference specs and RISC-11's code open. Findings, each resolved in the design:

1. **Role guard before the sign-in guard.** SvelteKit runs a child layout's load beside its parent's unless it awaits `parent()`. A signed-out visit to `/sar` would then toast "Access restricted" and go to `/dashboard` instead of `/login?returnUrl=/sar`. Resolved: the `sar`, `rules` and `admin` loads `await parent()` before `requireRole`.
2. **Two "Sign out" buttons.** RISC-11's dashboard placeholder has its own "Sign out" button; the reference fixture (`e2e/support/fixtures.ts` line 63) clicks the button named "Sign out" after opening the account menu, which would match two and fail. Resolved: the placeholder's button goes (no test refers to it); the account menu's is the one way out, as in the reference.
3. **Detail addresses under every feature.** Notifications and search open `/alerts/AL-…`, `/cases/CS-…`, `/customers/C…`. Resolved: every feature folder gets a `[...path]` placeholder, not only the guarded three. Until its feature card, an unknown address under a feature shows the placeholder, not the not-found page (inside Known differences 2).
4. **AC1's list.** Assess names the 23 specs by group. Resolved: Test design writes the exact titles into `deferredSpecs` and the card file, and the AC1 acceptance check pins them.
5. **Theme timing.** I claimed the theme is applied before first paint; I had not read where the reference applies it. Resolved: Test design reads `shell.component.ts` and applies it at the same moment; any earlier or later application is a new Known difference for the person, not a choice of mine.
6. AC2 to AC4 each map to roadmap steps 2 to 4 and to the reference specs plus unit tests; AC5 and AC6 to step 5. No criterion depends on an answer other than Known differences 1, which AC5 names.

### Question

One question, three items plus the consequence mark: the criteria AC1 to AC6, Known differences 1 (retire the scaffold's three heading checks), Known differences 2 (placeholders), consequence contained.

### Answer (RISC-Q42, hardayal, 2026-12-11 08:15, defaults taken)

1. **Criteria**: AC1 to AC6 under "Proposed criteria" are now the card's criteria, as written. Consequence: **contained**, one verifier; the blind review checks the role redirects per role.
2. **Known differences 1**: intended. The three scaffold heading checks named there are retired; the environment checks stay unchanged.
3. **Known differences 2**: placeholders with the reference's titles; specs needing page content stay deferred, each naming its card.

The criteria live in the person's answer on the card (question RISC-Q42), not in the card's description, which only a person edits.

### Gaps

- Not pushed: this machine's `git push` over SSH fails ("Host key verification failed"), and the guard refuses a credential helper. The Plan commits are on the local `card/RISC-15` in `/mnt/d/Projects/risc-lab-svelte`; the next run, or a person, pushes them before Test design opens the draft pull request.
- Fresh reader: see above.
- Build waits on RISC-24 (pull request 9) merging.

## Test design, the card lead, 2026-12-11

Tests committed at `2522928`, before any build.

| Criterion | Tests | Where it runs |
|---|---|---|
| AC1 | `e2e/shell-navigation.spec.ts` and `e2e/ref-mobile.spec.ts` byte-identical from risc-lab `cba2465` (`.gitattributes` `-text`); `playwright.config.ts`: 25 specs needing page content in `deferredSpecs`, each tagged with its card or "no card yet"; `ref-mobile` and `risc-15-mobile` run in the mobile project only. `tests/acceptance/RISC-15-AC1-reference-shell-specs.test.mjs` (3): hashes, each spec in its project only, exactly 29 of the 54 run | Acceptance checks; E2E tests |
| AC2 | `e2e/risc-15-shell.spec.ts` (3): sections Monitor, Investigate, Govern and the reference's link order; the active class follows navigation; collapse remembered across reloads (`riskguard.sidebar`). `e2e/risc-15-mobile.spec.ts` (1): a tap on the scrim closes the phone menu. Plus the reference's role link sets, active link, collapse, phone menu | E2E tests |
| AC3 | `risc-15-shell.spec.ts` (5): no search under two characters, alerts group and opening an alert closes the dropdown; customer result shows name and ID; notifications close on a click outside; account menu shows name, role, email, team, one "Sign out", closes on navigation to "My open alerts"; progress bar shows while a slow (1.5 s) request runs and goes after. Plus the reference's search by ID, no matches, notifications, theme, account menu | E2E tests |
| AC4 | `risc-15-shell.spec.ts` (7): signed-out `/` goes to sign-in; signed-out `/sar` asks for sign-in with `returnUrl=/sar` and no "Access restricted"; investigator, officer and admin reach their allowed addresses (deep ones too); nine document titles; twelve feature addresses show a placeholder in the shell, not "Page not found". Plus the reference's five role redirects, not-found, root redirect | E2E tests |
| AC5 | `tests/acceptance/RISC-15-AC5-tests-unchanged.test.mjs` (3): 84 existing test files pinned at `40e15b8`; the retired forms of `home.spec.ts` and `mobile.spec.ts` pinned and `page.svelte.spec.ts` gone; every card test named `ACn …`. The rest is observed: check, e2e type check, build, all tests in the pipeline on the last commit | Acceptance checks; the pipeline |
| AC6 | `e2e/risc-15-budget.spec.ts` (1): sign-in to the dashboard loads under 1.5 MB of JavaScript and CSS. Component styles: RISC-11's `tests/build/RISC-11-AC7-component-styles.test.mjs` measures every `.svelte` under `src/`, the shell's included | E2E tests; Build output |

Retired per RISC-Q42 (item 2): `e2e/home.spec.ts` "AC5 home page loads with the title and heading RiskGuard" (deleted), the heading line of `e2e/mobile.spec.ts` "AC5 home page loads on mobile" (its environment checks kept), `src/routes/page.svelte.spec.ts` (deleted with the page it tests).

### How step 3 was done (each test can pass)

- Acceptance checks, local on `2522928`: 45 of 48 pass; the card's 6 pass. The 3 that fail are earlier cards' pins of the state this card changes (below).
- `tsc -p e2e/tsconfig.json`: passes. `playwright test --list`: 72 tests in 12 files; 29 reference specs from the three files, none in the wrong project; 17 card tests (`.prime/tmp/RISC-15/td-pw-list.log`).
- Each e2e expectation was read against the reference's `shell.component.ts`, `.html`, `nav.ts`, `app-routing.module.ts` and the seed (`.prime/tmp/RISC-15/ref/`): texts, classes (`sidebar__link--active`, `.progress`, `.dropdown__title`, `.dropdown--search`), storage values (`collapsed`/`expanded`), titles, team "L2 Investigations".
- The e2e tests were not run locally: they need the shell, and Assess's side-by-side shows every signed-in spec stopping at the missing "Account menu" (fixtures line 52). That is the red they show until Build.

### Design corrections from reading the reference

- No Escape on the phone menu: the reference closes it only on navigation and the scrim. Plan's "or Escape" is dropped.
- Theme timing (Fresh reader 5): the reference applies the saved theme in `index.html` before first paint; RISC-14 AC2 already does that in `src/app.html`. The shell only reads `data-theme`, as the reference's does.
- `aria-current` is not asserted: the reference does not set it.

### Conflict found (asked in this stage's question)

Three earlier cards' acceptance checks pin what this card must change, and SA-2 keeps existing tests unchanged:
- `RISC-11-AC1-reference-auth-specs` "AC1 the e2e run leaves out the eight … runs the other six": this card's AC1 runs nine of the auth specs.
- `RISC-11-AC6-tests-unchanged` and `RISC-12-AC5-tests-unchanged`: they hash `e2e/home.spec.ts`, `e2e/mobile.spec.ts` and `src/routes/page.svelte.spec.ts`, the three checks RISC-Q42 retired.
So AC1 and AC5 as agreed cannot both hold with SA-2. Proposed: update only those entries (the six-run list to the nine, the three hashes to the retired forms, `page.svelte.spec.ts` dropped from the two lists), recorded here.

### Sensitivity checks Build must run

- AC1: change one byte of `e2e/shell-navigation.spec.ts` in a copy, `AC1 … byte for byte` must fail; delete one deferred line, `AC1 the e2e run leaves out the 25 …` must fail; drop `**/ref-mobile.spec.ts` from the desktop `testIgnore`, `AC1 each reference spec runs in its reference project only` must fail.
- AC2: stop writing `riskguard.sidebar`, `AC2 a collapsed sidebar is remembered` must fail; remove the scrim's click handler, `AC2 on a phone … scrim` must fail.
- AC3: remove the click-outside action from the notifications wrapper, `AC3 the notifications menu closes on a click outside` must fail; hide the progress bar, `AC3 the progress bar …` must fail.
- AC4: drop `await parent()` in `(app)/sar/+layout.ts`, `AC4 a signed-out visit to a role-guarded address …` must fail; remove `officer`'s role from the rules guard, `AC4 officer reaches …` must fail.
- AC6: lower `BUDGET_BYTES` to 10 kB, the budget test must fail.

### Gaps

- Not pushed (SSH host key check fails here), so no draft pull request and no pipeline run on `2522928`. The red run is the next lead's first step after a push.
- Pipeline order: acceptance checks run first and stop the job; until the conflict is answered and applied, the three pins above stop it there.

### Checkpoint (2026-12-11, closed 2026-12-14 below)

- Learned: the reference sets the theme in `index.html` (done by RISC-14); the shell's dropdowns close on `NavigationEnd` and click-outside; mock search returns nothing under two characters.
- Decisions: tests as tabled; deferred tags name cards RISC-13 and RISC-16 or "no card yet".
- Open: the question on the three earlier pins; push and draft pull request; RISC-24 merging before Build.
- Next step: apply the answer to the three pin files (Test design, before any build), push, open the draft pull request, link it, read the red pipeline, then `prime-done` Test design.

## Test design (continued), the card lead, 2026-12-14

### Answer (RISC-Q43, hardayal, 2026-12-14 05:35, default taken)

Update only the entries this card changes. Applied at `f5a1036`, still before any build:
- `tests/acceptance/RISC-11-AC1-reference-auth-specs.test.mjs`: `RUN_HERE` gains the three shell-dependent auth specs ("an already signed-in user visiting /login is sent onwards", "an expired session forces sign-in again", "signing out clears the session and protects the app again"); deferred count 8 to 5; the test's title says five and nine to match; header comment notes RISC-Q43.
- `tests/acceptance/RISC-11-AC6-tests-unchanged.test.mjs` and `RISC-12-AC5-tests-unchanged.test.mjs`: `e2e/home.spec.ts` to `1434280`, `e2e/mobile.spec.ts` to `65d81a4` (the retired forms RISC-15 AC5 pins), `src/routes/page.svelte.spec.ts` dropped.
- Consequence of the above, not a separate choice: RISC-11 AC6 pins RISC-12 AC5's own file, so that entry moves from `88c58cf` to `b8444b1`.
No other entry changed. Local run of `node --test tests/acceptance/*.test.mjs` on the worktree: 48 of 48 pass (`.prime/tmp/RISC-15/td-acceptance.log`).

### Pushed, draft pull request, red pipeline

- Pushed over HTTPS (the repository's configured `gh` credential helper for github.com); SSH still fails the host key check here. `62ab93c` was already on the remote.
- Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/10, linked from the card.
- Pipeline on `f5a1036`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49221089631, failure at "E2E tests" only. Acceptance checks, check, e2e type check, build, build output and unit tests pass. E2E: 39 failed, 33 passed (`.prime/tmp/RISC-15/td-run-e2e.log`).
- The 39 failing are exactly the new ones: 18 `shell-navigation.spec.ts`, 2 `ref-mobile.spec.ts`, 3 `auth.spec.ts` (the three turned on above), 14 of 15 in `risc-15-shell.spec.ts`, 1 `risc-15-mobile.spec.ts`, 1 `risc-15-budget.spec.ts`. Every earlier e2e test passes.
- One card test passes before the build: `AC4 a signed-out visit to a role-guarded address asks for sign-in, not for a role` (line 132). RISC-11's sign-in guard already sends a signed-out `/sar` to sign-in; the test guards against the role guard running first. It is behaviour to keep, so its proof is the sensitivity check already listed for Build (drop `await parent()` in `(app)/sar/+layout.ts`, it must fail).

### Exit criteria

- Every criterion has an acceptance test whose name starts with its number: yes, table above (AC1 to AC6).
- Tests committed before any build, draft pull request linked: `2522928` and `f5a1036`, no source change on the branch; pull request 10.
- Pipeline shows the new tests failing: run 49221089631, as above.

### Next

Build waits on RISC-24 (pull request 9) merging, then merges main into this branch.

## Build, the card lead, 2026-12-14

### What was done

- RISC-24 merged (pull request 9); `main` at `19bd306` merged into the branch (`497e956`).
- RISC-24's own tests-unchanged list pins the same files RISC-Q43 let this card update (`e2e/home.spec.ts`, `e2e/mobile.spec.ts`, `src/routes/page.svelte.spec.ts`, and the RISC-11 and RISC-12 pin files). RISC-24 merged after that answer, so the answer is applied to its list too, entries only: `c6092ec`. Acceptance checks after it: 51 of 51.
- Build `7ef988c`: `src/lib/layout/nav.ts` (the reference's nine links, `visibleNav`, `isActive`, the guarded areas' roles), `Sidebar.svelte`, `Topbar.svelte` (search with the old 250 ms wait, trim, distinct, a newer query cancelling the older; notifications; theme; account menu; menus close on navigation and click outside), `Placeholder.svelte`; `src/routes/(app)/+layout.svelte` (collapse in `riskguard.sidebar`, phone menu and scrim, progress bar on `createLoadingIndicator()`); `src/routes/+page.ts` redirects `/` to `/dashboard` (`+page.svelte` removed, per RISC-Q42); `+layout.ts` in `sar`, `rules`, `admin` (`await parent()`, then `requireRole`); placeholder `+page.svelte` and `[...path]/+page.svelte` in the eight feature folders; RISC-11's dashboard placeholder loses its own "Sign out" button (Plan, fresh reader 2); `reference.ts` exposes `CASE_STATUS_LABEL`.
- No component has its own styles; the global stylesheet (RISC-14) styles the reference's classes.

### Runs on `7ef988c`

Local, in Playwright's image (`.prime/tmp/RISC-15/full-run.sh`, logs `.prime/tmp/RISC-15/run1/`, `run2/`): `npm ci`, check (0 errors, 0 warnings), e2e type check, build, build output tests: pass. Acceptance checks 51 of 51. Unit 969 of 969 in 55 files. E2E: 71 passed, **1 failed**.
Pipeline: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49249542191, failure at "E2E tests" only, the same one test (71 passed, 1 failed; `.prime/tmp/RISC-15/b-run-e2e.log`).

Every acceptance test of this card passes (the 29 reference specs, the 15 shell, 1 mobile and 1 budget tests, both acceptance check files).

### Conflict found (asked in this stage's question)

RISC-11's `e2e/risc-11-signed-out-redirect.spec.ts:32` "AC1 a signed-in deep link stays where it was asked for" goes to `/cases?status=escalated`, checks the path stays `/cases` and then expects the title `Not found · RiskGuard`, because RISC-11 had no cases page. With the placeholders a person agreed (RISC-Q42 item 3) `/cases` shows the "Cases · RiskGuard" placeholder, which this card's own AC4 tests require ("every reference route has its document title", "feature addresses ... show a placeholder"). Both cannot hold. SA-2 keeps the existing test unchanged, and the file is pinned by `RISC-15-AC5-tests-unchanged` and `RISC-24-AC6-tests-unchanged`, so changing it also changes this card's own acceptance check: a person's call.
Proposed: change only that one line to expect `Cases · RiskGuard` (the test's point, staying at the asked-for path, is kept) and move the file's hash in the two pin lists.

### Sensitivity checks (Test design's list)

Script `.prime/tmp/RISC-15/sens/make.mjs` and `run.sh`: each mutated copy is mounted read-only over its file in the container, the named test run; summary `.prime/tmp/RISC-15/sens/summary.txt`, logs beside it. The worktree was never changed.

| Check | Result |
|---|---|
| AC1 one byte of `shell-navigation.spec.ts` | caught: "byte for byte" fails |
| AC1 one deferred line removed | caught: "leaves out the 25" fails |
| AC1 `ref-mobile` no longer ignored on desktop | caught: "reference project only" fails |
| AC2 sidebar state not written | caught (stored value null) |
| AC2 scrim click handler removed | caught (menu stays in view) |
| AC3 click-outside removed from notifications | caught (menu stays) |
| AC3 progress bar hidden | caught |
| AC4 `await parent()` dropped in `sar/+layout.ts` | **not caught**: the test passes |
| AC4 officer removed from the rules guard | caught (sent to /dashboard) |
| AC6 budget lowered to 10 kB | caught (247,738 bytes) |

Gap: the AC4 test "a signed-out visit to a role-guarded address asks for sign-in, not for a role" cannot see the guard order. With this SvelteKit version the sign-in guard's redirect wins even without `await parent()` and no toast shows. The `await parent()` stays (it makes the order explicit, as Plan decided); the blind review should know the test does not guard it. Acceptance tests are not changed in Build.

### Exit criteria

- Pipeline passes on the latest commit, acceptance tests unchanged: **not yet**, the one RISC-11 test above; waits on the question.
- Pull request ready for review: not yet (still draft, https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/10).

### Checkpoint (2026-12-14)

- Learned: the clash above; the guard-order test is blind to `await parent()`; local e2e needs Playwright's image with the main repository's `.git` mounted at its own path; push over HTTPS (SSH host key fails).
- Decisions: RISC-Q43 applied to RISC-24's pin list; no unit test added for `nav.ts` (the e2e tests cover it; acceptance tests stay as designed).
- Open: the question on the RISC-11 title line.
- Next step: apply the answer (if the default: one line in `e2e/risc-11-signed-out-redirect.spec.ts`, its hash in `RISC-15-AC5-tests-unchanged` and `RISC-24-AC6-tests-unchanged`, the only two lists that pin it; then `node --test tests/acceptance/*.test.mjs`), push, read the pipeline, mark pull request 10 ready, `prime-done` Build with `--release`. (Closed below.)

## Build (continued), the card lead, 2026-12-14

### Answer (RISC-Q47, sandeep.kumar, 2026-12-14 12:07, default taken)

Change the one line and the two pins. Applied at `4ddc1fb`, nothing else changed:
- `e2e/risc-11-signed-out-redirect.spec.ts:38` expects `Cases · RiskGuard` instead of `Not found · RiskGuard`; the check still proves a signed-in deep link stays at `/cases`.
- Its blob hash `c48bed9…` becomes `a465bc7…` in `tests/acceptance/RISC-15-AC5-tests-unchanged.test.mjs` and `RISC-24-AC6-tests-unchanged.test.mjs`, the only two lists that pin it (grep of `tests/`).
- Local acceptance checks: 51 of 51 (`.prime/tmp/RISC-15/b2-acceptance.log`).

### Pipeline on `4ddc1fb`

https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49283107828: **success**. Acceptance checks 51 of 51, check, e2e type check, build, build output 2 of 2, unit 969 of 969 in 55 files, E2E **72 passed**, 0 failed (log `.prime/tmp/RISC-15/b2-run.log`). Every acceptance test of this card (AC1 to AC6) runs in that pipeline, so the run on the last code commit is their proof; the card-file commit after it is checked by its own run.

### Exit criteria

- Pipeline passes on the latest commit, acceptance tests unchanged: yes; the card's acceptance tests are as committed in Test design, apart from the RISC-15 AC5 pin the person's answer moved.
- Pull request ready for review: pull request 10 marked ready after this commit's pipeline passed.

### Carried to review

- AC4 guard-order test does not catch a dropped `await parent()` (sensitivity table above); the blind review should check the role redirects per role (RISC-Q42).
- No unit test for `nav.ts`; the e2e role link sets cover it.

## Build (after blind review), the card lead, 2026-12-14

### The reviewer's findings (two send-backs, same three findings, head was `d37a173`)

1. `transactions/[...path]` placeholder where the reference has only `''`: **fixed**, removed; `/transactions/anything` is not found.
2. Catch-alls in alerts, cases, customers, sar, rules, screening, admin accept addresses the reference rejects: **fixed**. The eight `[...path]` folders are gone; placeholders now sit only on the reference's child routes (risc-lab `cba2465`, `src/app/features/*/*.module.ts`): `alerts/[id]`, `cases/new`, `cases/[id]`, `customers/onboard`, `customers/[id]`, `screening/history`, `screening/watchlists`, `sar/[id]`, `rules/[id]`, `admin/audit`, `admin/system`. Anything else falls to RISC-11's `(app)/[...rest]` not-found page, as the reference's `**` does.
3. No test pins not-found for unknown sub-addresses: **fixed**, new `e2e/risc-15-routes.spec.ts` (4 tests, all "AC4 ...") in `d85bcac`, committed before the fix `b3d0cea`.

Taken with it (my decision, same criterion AC4, "every route matches the reference"): the placeholders carry the reference's child-route titles (`New case · RiskGuard`, `Onboard customer · RiskGuard`, `Screening history · RiskGuard`, `Watchlists · RiskGuard`, `Audit trail · RiskGuard`, `System · RiskGuard`, `Rule`, `SAR`) through a new optional `documentTitle` on `Placeholder.svelte`; `/cases/new` gets the reference's RoleGuard (investigator, compliance officer, admin) in `cases/new/+page.ts`.

The existing acceptance test files are unchanged: the new tests are in a new file, so no pin list moved. It is not in `RISC-15-AC5`'s `CARD_TESTS` list, because changing that list would change a committed acceptance test; its names start with AC4.

### Proof

- New tests against the reviewed head `d37a173` (scratch worktree, the spec copied in): 3 of 4 fail (not-found on `/transactions/anything`; title of `/cases/new`; analyst not sent away from `/cases/new`); the investigator check passes there, as a positive control. Log `.prime/tmp/RISC-15/sens-old-out/e2e.log`.
- Full local run on `b3d0cea` in Playwright's image (`.prime/tmp/RISC-15/full-run.sh`, logs `.prime/tmp/RISC-15/run3/`): npm ci, check, e2e type check, acceptance checks, build, build output tests, unit 969 of 969 in 55 files, E2E **76 passed** (72 before plus the 4 new), 0 failed.
- Pipeline on `b3d0cea`: see "Pipeline" below.

### Exit criteria

- Pipeline passes on the latest commit, acceptance tests unchanged: see below.
- Pull request ready for review: pull request 10 stays ready.

### Carried to review

- Still true from before: the guard-order test does not catch a dropped `await parent()`.

### Pipeline on `b3d0cea`

https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49326052648: **success**. Acceptance checks, check, e2e type check, build, build output, unit 969 of 969, E2E **76 passed**, 0 failed, the four new route tests among them (log `.prime/tmp/RISC-15/b3-run.log`). Every acceptance test of this card runs in that pipeline. The card-file commit after it changes only this file and gets its own run. Pull request 10 stays ready for review. Both exit criteria hold.

## Build (after Verify), the card lead, 2026-12-15

### Verify's finding (send-back 2026-12-15, head was `0bc0002`)

AC2 sidebar sections were not pinned per persona: moving `SAR filings` under Govern (M6) or `Detection rules` under Investigate (M5) in `src/lib/layout/nav.ts` left every test green. The code was right; the tests were blind to it.

**Fixed in tests only** (`6382a30`, no code change): `e2e/risc-15-shell.spec.ts` gains four tests "AC2 each link sits in the reference's section for the analyst / investigator / officer / admin". Each signs in, reads the sidebar's `.sidebar__section` blocks in order and compares each title and its links to the reference's `nav.ts` (risc-lab `cba2465`): analyst Monitor (Dashboard, Alerts, Transactions, Screening) and Investigate (Cases, Customers); investigator adds SAR filings to Investigate and has no Govern; officer and admin add Govern (Detection rules, Administration).

Taken with it (my decision): Verify's minor note, `RISC-15-AC5`'s `CARD_TESTS` now lists `e2e/risc-15-routes.spec.ts`, so its AC-prefix naming is checked too. This adds a file to a list in a committed acceptance test and removes nothing; every acceptance file of earlier cards is untouched.

### Proof

- Sensitivity, `prime-sensitivity` on copies of `6382a30` (recipes and verdicts `.prime/tmp/RISC-15/sens-build/m5.json`, `m6.json`): M6 SAR filings under Govern **KILLED** (investigator, officer, admin section tests fail); M5 Detection rules under Investigate **KILLED** (officer and admin section tests fail).
- Local on `6382a30`: e2e type check clean; acceptance checks 51 of 51; full e2e **80 passed** (76 before plus the 4 new), 0 failed (log `.prime/tmp/RISC-15/e2e-6382a30.log`). The worktree's `node_modules` lacked rolldown's native binding; `npm ci` in the worktree fixed it (no lockfile change).
- Pipeline on `6382a30`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49467434310 **success**: every step green (acceptance checks, check, e2e type check, build, build output, unit 969 of 969, E2E 80 passed, the four new AC2 tests among them). Log `.prime/tmp/RISC-15/run-49467434310-full.log` (gh's log download omitted the first steps; step results read from the run's jobs).

### Exit criteria

- Pipeline passes on the latest code commit, with the acceptance tests unchanged except Verify's requested AC2 addition and the AC5 list line above: holds. This card-file commit changes only this file and gets its own run.
- Pull request ready for review: pull request 10 stays ready.

### Carried to review

- Still true from before: the guard-order test does not catch a dropped `await parent()`.

## Verify, Verify (Tess, verifier 1 of 1), 2026-12-15

Source-blind. Read: the card's description and the person's answered questions (RISC-Q42, Q43, Q47) through the filter; the criteria AC1 to AC6 are not in the card's description, so I read only the "Proposed criteria" and "Known differences" lines of this file at commit `f031604` (the Plan the person agreed in RISC-Q42), nothing of Test design or Build. Not read: the rest of this file, the builder's comments, commit bodies, the pull request description, the journal, the builder's folder. The brief had no `Note:` line. No lessons file exists for Tess. For the mutants I located the lines to edit by grep and read only those lines. All runs in `.prime/tmp/RISC-15/verifier-1/`.

### Pipeline (proof)

- Pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/10, head `0377867`, contains main `19bd306`.
- Green run on the head: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49468173061 (acceptance checks, check, e2e type check, build, build output, unit, e2e: all success).
- Red run, tests before the build: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/49221968273 on `66a293c`: 39 e2e failed, among them every AC2, AC3, AC4 and AC6 test of `e2e/risc-15-*.spec.ts` then present and the reference shell specs. Tests added after the build (AC2 per-persona sections, AC4 child routes and `/cases/new`) have no red run; my mutants below kill them instead.

| Criterion | Tests | Run | Result |
|---|---|---|---|
| AC1 | `tests/acceptance/RISC-15-AC1-*`; `e2e/shell-navigation.spec.ts`, `e2e/ref-mobile.spec.ts`, `e2e/auth.spec.ts` (I compared all three with risc-lab `cba2465` myself: byte-identical) | 49468173061 | pass |
| AC2 | `e2e/risc-15-shell.spec.ts` "RISC-15 sidebar", `e2e/risc-15-mobile.spec.ts`, reference shell and mobile specs | 49468173061 | pass |
| AC3 | `e2e/risc-15-shell.spec.ts` "RISC-15 top bar", reference "Top bar" specs | 49468173061 | pass |
| AC4 | `e2e/risc-15-shell.spec.ts` "RISC-15 routing", `e2e/risc-15-routes.spec.ts`, reference role-navigation specs | 49468173061 | pass |
| AC5 | pipeline steps Check, Type check e2e, Build, all tests; `tests/acceptance/RISC-15-AC5-*` | 49468173061 | pass |
| AC6 | `e2e/risc-15-budget.spec.ts`; `tests/build/RISC-11-AC7-component-styles.test.mjs` | 49468173061 | pass |

AC5, existing tests: I diffed main against the head over every test file. Changed or removed: the three scaffold heading checks (`e2e/home.spec.ts`, one line of `e2e/mobile.spec.ts`, `src/routes/page.svelte.spec.ts`), as RISC-Q42 retired; the `/cases` title line of `e2e/risc-11-signed-out-redirect.spec.ts`, as RISC-Q47; the pins in the RISC-11, RISC-12 and RISC-24 unchanged-tests checks and RISC-11's run list (six to nine), as RISC-Q43 and Q47. Nothing else.

Local rerun (not proof), Playwright image 1.65.2, Node 24, retries off: every pipeline step passed; unit 969 passed; e2e 80 passed.

### Side-by-side

Old: the reference risc-lab `cba2465`, built with Node 18 (`ng build`). New: the head build. Both served statically with an index.html fallback; Chromium, en-US, UTC, 1440x900, mock latency and faults off, public APIs blocked. Inputs: 5 visitors (signed out, analyst, investigator, officer, admin) x 32 addresses (every reference route and child route, guarded areas and below them, `/cases/new`, unknown addresses below each area and at the root, `/login`, a query string); per persona: 10 search terms (1 and 2 characters, IDs of an alert, case and customer, a name, no match), notifications, account menu, "My active cases", every sidebar link clicked, collapse and theme stored and reloaded, sign-out and a deep link after it; a phone visit with the menu. Compared: final address, document title, sidebar sections and links, active link, "Access restricted" toast, first-level heading, and the shell values. No masks beyond dropping relative notification times ("ago", "just now") on both sides.

Result: 1,220 observations, 92 differ, all one group: the first-level heading of feature pages (the reference's page content against the placeholders, and the dashboard's greeting against "Dashboard"). That is Known difference 2, which the person accepted (RISC-Q42 item 3, placeholders until each feature card). Addresses, titles, redirects, toasts, sidebar, search, notifications, account menu, storage keys and sign-out agree on every input. Main has no shell (scaffold only), so main against head differs wherever the shell is, which is the card's intended change (RISC-Q42 items 1 and 2).

### Sensitivity check (my own mutants, each in a fresh copy, card tests and reference shell specs run)

All 14 killed:
M1 role guard off: analyst `/cases/new`, `/sar`, `/rules`, `/admin/audit` tests fail. M2 analysts into SAR: "analyst deep-linking to /sar". M3 investigators into rules: "investigator deep-linking to /rules/R001". M4 investigators into admin: "investigator deep-linking to /admin". M5 collapse not stored: "AC2 a collapsed sidebar is remembered". M6 root to `/alerts`: "the root URL redirects to the dashboard". M7 one child title changed: "AC4 the reference's child routes ... titles". M8 search from one character: "AC3 search waits for two characters". M9 account menu stays open after navigation: "AC3 the account menu ... closes on navigation". M10 phone menu stays open after a link: "sidebar is hidden behind a menu button". M11 no progress bar: "AC3 the progress bar shows". M12 every link for every role: AC2 section tests and reference sidebar specs. M13 mark all read does nothing: reference "notifications ... can be marked read". M14 1.6 MB added to the shell bundle: "AC6 ... under 1.5 MB".
Not mutated: the 4 kB component-style budget (an earlier card's build check, green on the head).

### Verdict

Every criterion holds on the head's pipeline run, the side-by-side agrees except the accepted placeholder headings, and every mutant was killed. Moved to Offered with the accept question.
Outside every criterion, for the accept question: the 25 reference specs that need page content stay left out until their cards.
