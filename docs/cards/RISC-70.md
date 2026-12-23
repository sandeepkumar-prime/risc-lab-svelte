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

## Checkpoint

None: Assess done in one run.
