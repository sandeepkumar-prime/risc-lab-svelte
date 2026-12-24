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
