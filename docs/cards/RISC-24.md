# RISC-24: Loading indicator and shell data services (dashboard, search, notifications)

Slice of RISC-1, needed by RISC-15 (layout and app shell). Branch `card/RISC-24`, made from main at `d7796f0` (RISC-7, RISC-8, RISC-12, RISC-14 and RISC-19 merged).

## Assess, the card lead, 2026-12-10

### In one paragraph

The card is small: two reference files of about 60 lines that matter, the loading service (a count of requests in flight, shown as a progress bar only after 120 ms) and `DashboardService` (four calls: summary, search, notifications, mark all read). It is **one slice**, but **not independent**: both parts sit on RISC-11's request layer (`src/lib/core/http/api.ts`) and loading store (`src/lib/core/services/loading.svelte.ts`), which RISC-11's committed tests already fix and which RISC-11 builds next (it is in Ready to build). Nothing a person can click exists until the shell (RISC-15) shows the bar, the search box and the bell. The old app's debounce has exact timings worth keeping; I recorded them over 16 request patterns as the baseline for the new code.

### Where the application sits

- New app: the repository root of `risc-lab-svelte` (SvelteKit 3, Svelte 5, Node >= 22.17, static adapter). Code for this card lands in `src/lib/core/services/`.
- Old app (read only): `risc-lab` at `cba2465`.

| Old file | What it holds | Lines | Who ports it |
|---|---|---|---|
| `core/services/loading.service.ts` | count in flight (`start`, `stop`, never below 0); `loading$` = count > 0, `distinctUntilChanged`, `debounceTime(120)` | 22 | count: RISC-11 (`loading.active`); the 120 ms flag: **this card** |
| `core/interceptors/loading.interceptor.ts` | `start()` before each request, `stop()` when it ends, fails or is cancelled (`finalize`) | 15 | RISC-11 (its request layer, step 2 of 4, AC3 "counts requests in flight") |
| `core/services/compliance.service.ts`, class `DashboardService` | `summary()` GET `/api/dashboard/summary`; `search(q)` GET `/api/search?q=`; `notifications()` GET `/api/notifications`; `markAllRead()` POST `/api/notifications/read-all` with body `{}` | 19 of 126 | **this card** (the other four classes, screening, SAR, rules and admin, belong to their feature cards) |
| `core/services/http-params.ts`, `toParams` | query string: drops `undefined`, `null` and `''`; joins arrays with `,`; `String()` for the rest | 10 | nobody yet: `search` needs it, and every later list service too. Proposed: **this card** |

The mock back end that answers these four calls is already on main (RISC-8, `src/lib/core/mock/mock-api.ts` lines 189 to 252, with its specs in `mock-api.auth-dashboard.spec.ts`).

### Who uses them in the old app

- `layout/shell.component.ts` (RISC-15): the bar (`<div class="progress" *ngIf="loading$ | async">`), the global search (250 ms debounce, trims, at least 2 characters, `switchMap` so a newer search **cancels** the one in flight, a failure shows no results), the notifications on start (a failure shows none), "Mark all read" (no error handler: a failure is a toast from the error interceptor and an unhandled error).
- `features/dashboard/dashboard.component.ts` (no card yet): `summary()`.
- Reference e2e specs that exercise these calls through the shell: `shell-navigation.spec.ts` lines 84, 94, 101 (search) and 107 (notifications, mark all read); the dashboard spec for the summary. None tests the bar. The reference has **no unit spec** for either service.

### Baseline (before the change)

On `d7796f0`, in Playwright's image `mcr.microsoft.com/playwright:v1.65.2-noble` (this machine lacks Chromium's system libraries; same approach as RISC-14), logs in `.prime/tmp/RISC-24/baseline/` of the programme folder:

- `npm ci`, `npm run check`, `npm run typecheck:e2e`, `npm run build`: pass.
- Acceptance checks (`node --test tests/acceptance/*.test.mjs`): **38 of 38** pass.
- Build output (`node --test tests/build/*.test.mjs`): **1 of 1**.
- Unit (`npm run test:unit`): **879 of 879** in 45 files.
- E2E (`npm run test:e2e`): **15 of 15** (desktop and mobile).
- Pipeline on main at `d7796f0`: [run 48523866872](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48523866872), green.

### Commands (the new app's own)

`npm ci`, `npx playwright install --with-deps chromium` (once), `npm run check`, `npm run typecheck:e2e`, `npm run build`, `npm run test:unit`, `npm run test:e2e`, `node --test tests/acceptance/*.test.mjs`, `node --test tests/build/*.test.mjs`. Pipeline: `.github/workflows/ci.yml`. Where the host lacks Chromium's libraries: run them in the image above with the worktree mounted (`.prime/tmp/RISC-24/baseline.sh` is the script I used; a worktree also needs the main repository's `.git` mounted at its own path).

### Change map

- New: the 120 ms flag on RISC-11's loading store (`src/lib/core/services/loading.svelte.ts`: `loading.active` is RISC-11's; add a debounced `visible`-style flag beside it); `src/lib/core/services/dashboard.ts` (the four calls over `api.get/post`); `src/lib/core/services/http-params.ts` (`toParams` as a query-string builder). Exported through `src/lib/index.ts` if the other services are.
- Entry points: the shell (RISC-15) reads the flag and calls `search` and `notifications`; the dashboard page calls `summary`.
- What runs it: the browser. `npm run build` makes a static site (adapter-static); `vite preview` or the e2e web server serves it. Each call goes through RISC-11's `api`: token added, counted in flight, answered by `MockApi` with the stored latency and failure-injection settings. On success the caller gets the mock's JSON (a deep copy). On failure the old app's error interceptor toasts only failed writes (here: mark all read, "Action failed" or "Not permitted"), and the call rejects; reads reject silently and the shell shows nothing. Nothing is written to disk; `markAllRead` changes the mock database in `localStorage` (RISC-8's `MockDbService`).
- Tests: unit tests beside the code (Vitest, Node project for `dashboard.ts` and `http-params.ts`, fake timers for the flag), acceptance tests named by criterion.

### The old app's gates

Decided for this programme by RISC-6 and RISC-7 (unit specs in Vitest, e2e in Playwright, TypeScript strict with the old app's extra flags, `svelte-check`, no lint, no coverage threshold; bundle budgets with RISC-11's AC7). Nothing new for this card.

### Change readiness

Verdict: **proceed with review**. New files only, on a layer another card owns; the tool had no codebase assessment, no built head and no canary to measure. Card: `.prime/tmp/RISC-24/readiness/changes/Port-the-reference-loading-service-1-2026-12-10.md` in the programme folder.

### Side-by-side

The old services have no page of their own, so the side-by-side is of the loading flag's timing, the one part with behaviour beyond "send this request".

- Harness: `docs/cards/RISC-24-sbs/` on this branch. `build-ref.mjs <risc-lab>` copies the reference `loading.service.ts` with only the Angular decorator removed (reference file sha256 `63ff194e…a367a8`); `characterise-ref.mjs <folder>` drives it with rxjs 7.8.2 (the reference lock file's version) in virtual time over the patterns in `scenarios.mjs` and records every value and every change of the bar; `golden-ref.json` is the record.
- Run (Node 26 in Playwright's image, because npm could not reach the registry from this host): `.prime/tmp/RISC-24/sbs-ref.sh` in the programme folder.
- **Inputs: 16 request patterns.** What the old bar does, which the new one must do:
  - It shows **120 ms after the count changes**, not 120 ms after a request starts: every change restarts the wait. A request under 120 ms never shows the bar (50 ms, 119 ms); a 121 ms request shows it from 120 to 241 ms; a 400 ms one from 120 to 520 ms.
  - It hides 120 ms after the last request ends, and a gap of 120 ms or less between requests keeps it on (gaps of 50 and 120 ms: on throughout; a gap of 200 ms: off from 320 to 520 ms).
  - **Ten fast requests 30 ms apart (290 ms busy in all) never show it**, because the count keeps changing. A plain "busy for 120 ms" timer would differ here; this is the case most likely to break.
  - Overlapping requests count: the bar stays until the last ends. A stop with nothing in flight stays at 0 and is not an error.
  - The shell that subscribes later sees the state 120 ms after it subscribes.
  - A request of exactly 120 ms shows the bar at 120 ms and hides it at 240: in virtual time this is a tie between the timer and the stop, decided by rxjs's order of scheduling. Proposed: a timing difference at exactly the 120 ms boundary is not a difference (no person can see 1 ms).
- **Differences: not measurable yet**: there is no new code. Proof the record can see a difference (`compare.mjs`, script `.prime/tmp/RISC-24/sbs-mutants.sh`, output `.prime/tmp/RISC-24/sbs/mutants.txt`): an unchanged copy of the old service gives **0 of 16** different; the wait changed to 150 ms gives **11 of 16**; the wait removed gives **14 of 16**. Compared: the bar's visible changes and their times; the raw values the service also emits while the bar does not change are recorded but not compared. Plan: drive the new store with Vitest fake timers over the same `scenarios.mjs` and compare the bar's changes with `golden-ref.json`, time for time.
- The four `DashboardService` calls: compare method, path, query and body against the reference table above (unit tests on the new side; the reference has nothing to run without Angular's HTTP testing module). The four shell e2e specs and the dashboard spec prove them end to end on RISC-15 and the dashboard card.

### Is it one slice? (INVEST)

- Independent: **no**, by order: it needs RISC-11's request layer and loading store merged first (RISC-11 is in Ready to build). It needs nothing else.
- Negotiable: yes, the shape of the flag (a getter, a `$state`, a subscribe function) is open.
- Valuable: yes, RISC-15 and the dashboard card need it, and the timing is the visible "no flashing bar" behaviour.
- Estimable: yes, two small concerns.
- Small: yes, about 60 reference lines; about 80 to 120 new lines before tests. Roadmap of three or four steps.
- Testable: yes alone, by unit tests and the recorded timings. A person can see it only once the shell exists; a person created it as its own slice from RISC-15's analysis (comment of 2026-12-10 10:28), which I take as the slicing agreed.

### Decisions for a person (Plan's question)

1. Order: Build after RISC-11 merges, adding the flag to RISC-11's loading store rather than a second store. Default: **yes**. Otherwise: a separate store here, and the bar ignores RISC-11's count until someone joins them.
2. A newer search cancels the one in flight (the old shell's `switchMap`): the cancelled request stops counting at once, so the bar goes when the newest search ends. With `fetch` this needs an optional abort signal on `search` and on RISC-11's `api`. Default: **`search(q, signal?)` with the signal passed through, kept as the old app**. Otherwise: no cancelling; the shell ignores stale answers and the bar may stay on up to one mock latency longer.
3. Proof: this card by unit tests and the recorded timings; the reference's four shell specs (search and notifications) and the dashboard spec named as proof on RISC-15 and the dashboard card. Default: **yes**.

### Decisions I took myself (SA-3)

- Side-by-side by recorded timings in virtual time, not by pages: the card has no page.
- Ran the baseline in Playwright's image, not on the host (no Chromium libraries here; installing them is outside the card).
- `toParams` proposed for this card: `search` needs it and no card owns it; it is 10 lines.
- Branch reset to `d7796f0` before any commit: the person's checkout had a stale `origin/main` (`9ac1056`), and SSH to GitHub fails here, so I fetched and push over HTTPS.

### Gaps

- `.prime/facts.md` still has "Reference gates: TO BE WRITTEN BY ASSESS", and its "Build and test" line describes the old Angular app, not this one (already reported by RISC-14). I did not edit it: an uncommitted edit on this machine reaches nobody else.
- No reference unit spec for either service, so there is nothing to port: the card's unit tests are new.
- RISC-11's `api` takes `(url, body?)`; item 2's default needs an optional signal there. If RISC-11 builds first without it, this card adds it in RISC-11's file (a small change to another card's code, after it merges).

### Checkpoint

- Learned: everything above.
- Next step: Plan. Write the design and roadmap, propose criteria, ask the one question above with the criteria, and wait for RISC-11.
