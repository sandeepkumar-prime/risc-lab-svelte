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
