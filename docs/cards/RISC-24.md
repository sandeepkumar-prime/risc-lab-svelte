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

## Plan, the card lead, 2026-12-10

### What Plan found beyond Assess

- RISC-11 is in Build and has not pushed its code yet. Its committed tests fix the interfaces this card builds on: `api.get(url)` / `api.post(url, body?)` returning promises from `src/lib/core/http/api.ts`, and `loading.active` (requests in flight) from `src/lib/core/services/loading.svelte.ts`. `api` takes no options, so there is no way to cancel a request yet.
- The old mock back end waits 150 to 550 ms per request by default (`MockDbService.settings`), so with the defaults the bar shows on every request; the 120 ms wait only hides it for requests answered faster (a low latency setting on the admin page).
- The old bar's wait starts **when the shell subscribes**: a shell that appears while a request is in flight shows the bar 120 ms after it appears, not 120 ms after the request started (recorded pattern "shell subscribes while a request is in flight": on at 170 ms, not 120). A single shared timer would differ there, so the design gives each reader its own timer, as the old `loading$` did.

### Design

- **Loading indicator**, in RISC-11's `src/lib/core/services/loading.svelte.ts`: add `createLoadingIndicator()`, returning an object whose `visible` is `false` at first and follows `loading.active > 0` with the old rule: each change of busy/idle restarts a 120 ms timer, and only when it fires does `visible` take the current value; a change back before then cancels it. Built with `$effect` (the caller is a component, or `$effect.root` in a test), cleared on destroy. The shell (RISC-15) calls it once and shows the bar while `visible` is true.
- **Query helper** `src/lib/core/services/http-params.ts`: `toQuery(query)` returns `''` or `?k=v&…`, skipping `undefined`, `null` and `''`, joining arrays with `,`, `String()` for the rest (the old `toParams`), encoded with `URLSearchParams`. Later list services reuse it.
- **Dashboard service** `src/lib/core/services/dashboard.ts`: `dashboard.summary()`, `dashboard.search(q, signal?)`, `dashboard.notifications()`, `dashboard.markAllRead()`, each one `api` call with the old method, path, query and body (`{}` for mark all read), returning its promise. Types from `src/lib/core/models`.
- **Cancelling a search** (old shell's `switchMap`): `api.get(url, { signal })`, an optional second argument added to RISC-11's `api` without changing its other behaviour. When the signal aborts, the request stops counting at once, the mock back end's wait is cleared so it never answers, the promise rejects with an `AbortError`, and nothing is toasted.

### Known differences (each with a proposed category)

1. The URL's bytes: `URLSearchParams` writes a space as `+` and encodes `@ : $ , ; = ? /`, which Angular left as they were. The mock back end decodes both to the same value, and no request leaves the browser. Proposed: **intended**, invisible.
2. Errors are RISC-11's error object (same `status`, `statusText`, `url`, `error.message`) and a rejected promise, not Angular's `HttpErrorResponse` in an observable. Proposed: **intended**, internal.
3. A bar change at exactly 120 ms: in the old record, a request of exactly 120 ms shows the bar, decided by rxjs's scheduling order. Proposed: **outside the agreed inputs**; times compared at 119 and 121 ms instead.
4. If cancelling is not kept (item 3 below, otherwise): while typing a search, the bar can stay on up to one mock wait longer (550 ms by default) than in the old app. Proposed: **keep today's behaviour** (that is AC4).

### Proposed criteria (a person's to agree; not criteria until then)

- AC1 Over the 16 recorded request patterns (`docs/cards/RISC-24-sbs/scenarios.mjs`), the new loading indicator turns on and off at the same times as the old bar in `docs/cards/RISC-24-sbs/golden-ref.json`, counting from when the indicator is created. The one pattern that ends at exactly 120 ms is left out; patterns at 119 and 121 ms are compared.
- AC2 The indicator follows the request layer's count of requests in flight: a request made through `api`, answered or failed, turns it on and off by the same rule.
- AC3 The dashboard service makes the old app's four requests and returns their answers: GET `/api/dashboard/summary`; GET `/api/search` with `q` (no `q` when it is empty); GET `/api/notifications`; POST `/api/notifications/read-all` with the body `{}`.
- AC4 A search can be cancelled: once cancelled it stops counting as in flight at once, never answers, rejects as aborted, and shows no message.
- AC5 The query helper keeps the old rules: it leaves out empty, `null` and missing values, joins lists with commas, and writes other values as text.
- AC6 `npm run check`, `npm run typecheck:e2e` and `npm run build` pass; the existing tests are unchanged and pass; the new tests pass; the pipeline passes on the last commit.

Reference gates (`.prime/facts.md`, as decided by RISC-6 and RISC-7): type checking, `svelte-check` with `tsconfig.json` and `tsc -p src/lib/core/tsconfig.json` in `npm run check`, in AC6; unit and e2e runners as RISC-7 set them; linting and coverage thresholds: none in the reference, none here; bundle budgets: RISC-11's AC7, unchanged by this card.

End-to-end proof outside this card: the reference's `shell-navigation.spec.ts` search (lines 84, 94, 101) and notifications (line 107) specs, and the dashboard spec, are proof for this service on RISC-15 and the dashboard card, unchanged.

Proposed consequence: contained (a progress bar and read calls on the in-browser mock back end; mark all read changes only demo data in the browser).

### Roadmap

1. Test design (once RISC-11 has merged): AC1 replays `scenarios.mjs` with Vitest fake timers and compares with `golden-ref.json`; AC2 to AC5 unit tests; AC6 pins the existing tests by hash; draft pull request; pipeline red.
2. Query helper and dashboard service.
3. Loading indicator.
4. Optional abort signal through `api` for search.
5. Sensitivity checks (the 150 ms and no-wait faults of Assess against AC1; a dropped `q` rule against AC5; an abort that still counts against AC4), pipeline green on the last commit, ready for review.

### Decisions I took myself (SA-3)

- A per-reader indicator (`createLoadingIndicator()`) rather than one shared flag, because it is the only way to match the old timing when the shell appears mid-request (above).
- `toQuery` returns a string, not a `URLSearchParams`, because RISC-11's `api` takes a URL string.
- Builds on RISC-11's files rather than a copy of them, so there is one request layer and one count.

### Fresh reader

No specialist is in this run's brief, so I re-read the design against the criteria myself in a later turn (below). No fresh reader was available: gap.

Self re-read against the criteria (later turn), findings and answers:
1. AC1 needs a way to move the count at set times. RISC-11's contract shows only `loading.active` (read only). Answer: if RISC-11's store has no `start`/`stop`, the AC1 test drives the count through `api` with the mock wait fixed (`mockDb.settings.minLatency = maxLatency =` the request's length) under fake timers; the pattern "a stop with nothing in flight" then reduces to its slow request, and the never-below-zero rule stays RISC-11's (its AC3). Test design decides once RISC-11's code is on main.
2. AC2 overlaps AC1. Answer: kept apart on purpose: AC1 is the timing, AC2 is that real requests (answered and failed) drive it, which AC1 alone would not show if the test moved the count directly.
3. AC4 holds only if the person keeps cancelling (item 3). Answer: the default set includes it; "otherwise" drops AC4 and keeps known difference 4 as the category.
4. Every criterion maps to a roadmap step and a test; AC6 holds the reference gates. No other finding.

### Checkpoint

- Open: the Plan question (criteria, order after RISC-11, cancelling, consequence). Build also waits for RISC-11 to merge.
- Next step: on the answer, write the `Consequence:` line, cite the answer here, move to Ready for test design; Test design starts once RISC-11 is on main (roadmap step 1).

## Plan, after the answer, the card lead, 2026-12-11

### The person's answer (RISC-Q34, sandeep.kumar, 2026-12-11 05:12, all defaults)

1. Criteria AC1 to AC6: **agreed as written** above ("Proposed criteria"). They are now the card's criteria, copied word for word onto the card's description.
2. Cancelling a superseded search: **kept** (AC4 stands), by an optional cancel signal on RISC-11's request layer.
3. Consequence: **contained**.

Consequence: contained (a progress bar and read calls on the in-browser demo data; mark all read changes only demo data in the browser; one verifier)

### RISC-11 is merged

RISC-11 reached Done (pull request 7, merged to main at `40e15b8`, promoted). I merged `origin/main` into `card/RISC-24`; no conflicts. What its merged code settles for this design:

- `src/lib/core/services/loading.svelte.ts` is a `LoadingService` class with `active = $state(0)` and public `start()` / `stop()` (never below 0), and one exported `loading`. So AC1's test can move the count directly at set times with `loading.start()` / `loading.stop()` under fake timers, including the pattern "a stop with nothing in flight". This replaces the workaround in self-read finding 1 above.
- `src/lib/core/http/api.ts`: `api.get(url)` / `api.post(url, body?)` (a missing body is sent as `null`); `request` calls `loading.start()` before and `loading.stop()` in `.finally`, so an abort that rejects at once stops counting at once. Reads (GET) never toast; only an `HttpError` on a write does.
- RISC-11's AC6 test pins only test files by hash, not `api.ts` or `loading.svelte.ts`, so adding to them leaves it green. RISC-11's AC3 tests call `api.get(url)` and `api.post(url, body)` only, so an optional third/second argument does not change them.

### Fresh reader

No specialist is in this run's brief, so no helper could be started: **gap**, as before. What there was: this Plan lead is a new session that did not write the design, and read it against the agreed criteria and RISC-11's merged code. Findings and how each is resolved:

1. The first value. The old `loading$` emits the current state 120 ms after a reader subscribes (pattern "shell subscribes while a request is in flight": on at 170, not 120). Resolved in the design: the indicator's first run counts as a change, so if a request is in flight when it is created, `visible` turns true 120 ms later.
2. What is a "change". The old pipe is `map(count > 0)`, `distinctUntilChanged`, `debounceTime(120)`: a count going 1 to 2 is not a change and does not restart the wait; busy to idle or idle to busy is. Resolved: the design's "each change of busy/idle restarts a 120 ms timer" is exactly this; Test design adds an overlap pattern check through AC1's recorded patterns (already among the 16).
3. Abort on the network path. `network()` turns any `fetch` failure into `HttpError(0)`, which would make an aborted request look like "Network unavailable" rather than aborted. Resolved: an `AbortError` is rethrown as it is, before that conversion; on the mock path the abort clears the wait timer and rejects with an `AbortError` (a `DOMException` named `AbortError`, as `fetch` uses).
4. A signal already aborted when `search` is called. Resolved: it rejects at once with `AbortError`; `start` and `stop` still pair, so the count is unchanged afterwards. An abort after the answer has no effect.
5. `$effect` needs a component or `$effect.root`. Resolved: the shell creates the indicator in its script (a component); tests wrap it in `$effect.root`, which returns the cleanup, and use `flushSync` with fake timers.
6. The 250 ms typing pause, the trim and the two-character minimum of the old global search are the shell's (RISC-15), not this service's; this card's `search(q, signal?)` sends what it is given. No change to the criteria.

None of these changes a criterion; each is design detail for Test design and Build.

### Roadmap (unchanged, now unblocked)

RISC-11 has merged, so Test design can start at once (roadmap step 1 above). AC1 to AC5 tests go in `src/acceptance/risc-24/` named `AC<n>-...`, beside RISC-11's, and AC6 in `tests/acceptance/RISC-24-AC6-...` pinning the existing tests by hash.

### Checkpoint

- Learned: the answer (all defaults), RISC-11's merged interfaces, the six design findings above.
- Decisions: merge main into the card branch now, so Test design writes against the real request layer.
- Open: no fresh helper was available (gap, recorded).
- Next step: Test design, roadmap step 1.

## Test design, the card lead, 2026-12-11

Tests commit `aa88879` (tests only, no app code), on base `40e15b8` merged. Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/9.

| Criterion | Test | How |
|---|---|---|
| AC1 | `src/acceptance/risc-24/AC1-loading-timings.svelte.spec.ts` (16 tests) | One test that the record has 16 patterns and only the exact-120 ms tie is left out; then one test per compared pattern (15). Each schedules the pattern's `loading.start/stop` on Vitest's fake clock (events first, as the recording did), creates the indicator in `$effect.root` at the pattern's `subscribe` time (else 0), steps the clock 1 ms at a time to 1500 ms, and compares every change of `visible` with `golden-ref.json`'s `visible`, time for time. Helper: `indicator.svelte.ts`. |
| AC2 | `AC2-indicator-follows-requests.svelte.spec.ts` (4) | Real `api.get` calls with the mock back end's wait fixed: answered 300 ms (on 120, off 420), failed 300 ms (503, same times), answered 50 ms (never), two overlapping (on 120, off 620). |
| AC3 | `AC3-dashboard-requests.svelte.spec.ts` (6) | Spies on `api.get/post`: path, query keys and values, body `{}` (not `null`) for mark all read; answers equal the mock back end's. Empty `q` sends no `q`. Search term `C10020` (a seeded customer). |
| AC4 | `AC4-cancel-search.svelte.spec.ts` (5) | Mock wait 300 ms: abort at 50 ms rejects with `AbortError` at 50 ms with the count at 0; never answers and no toast after 2 s; a newer search still answers; an already-aborted signal rejects at once, count unchanged; a search not cancelled still answers. |
| AC5 | `AC5-query-helper.spec.ts` (5, Node project) | `toQuery`: `''` for nothing; `''`, `null`, `undefined` left out; lists joined by `,`; `0`, `false`, numbers as text; order kept; signs round-trip. |
| AC6 | `tests/acceptance/RISC-24-AC6-tests-unchanged.test.mjs` (3) and the pipeline | Blob hashes of the 89 existing test files and helpers on the base, and of `golden-ref.json` and `scenarios.mjs` (Assess's record); card tests present and named `AC<n> `. The rest of AC6 (check, e2e type check, build, all tests, pipeline) is observed on the pipeline of the last commit. |

The test modules are found by path (`import.meta.glob`, as RISC-11's are), so before the build each fails with "… is missing (the RISC-24 port is not built yet)" or "createLoadingIndicator is not exported yet", not a type error. The contract they assume is in `src/acceptance/risc-24/modules.ts`: `createLoadingIndicator()` and `loading.start/stop` in `loading.svelte.ts`; `api.get(url, { signal })`; `dashboard.{summary, search(q, signal?), notifications, markAllRead}` in `services/dashboard.ts`; `toQuery` in `services/http-params.ts`.

### Before the build, on this machine (macOS, Chromium from Playwright; logs in the programme folder's `.prime/tmp/RISC-24/`)

- `npm run check`: pass (0 errors), so the pipeline fails on the tests, not the type check.
- `node --test tests/acceptance/*.test.mjs`: 45 of 45 pass (AC6 is kept behaviour: a file pin, see sensitivity below).
- `npm run test:unit -- src/acceptance/risc-24`: the new tests fail, each for a missing module or export (`unit-red.log`).

### The tests themselves were checked against a trial build

So that a failing test means a missing build and not a wrong test, I wrote a trial implementation in the worktree, ran the tests, then took it out before the tests commit. It is kept for Build in `.prime/tmp/RISC-24/trial-build/` (programme folder): `dashboard.ts`, `http-params.ts`, and `existing-files.patch` (the indicator in `loading.svelte.ts` and the signal in `api.ts`). With it: RISC-24 and RISC-11 acceptance tests 80 of 80 pass (`unit-trial.log`). Two test fixes came from this: search term `C10020` (no customer matches "priya"), and one microtask flush after an abort before reading the result. One fault was tried: dropping `distinctUntilChanged` (the effect reading the count, not the derived busy flag) failed AC1 "two overlapping requests" and AC2 "two overlapping requests" (`mutant-distinct.log`). Build may use the trial build or write its own; it is not reviewed code.

### Sensitivity checks Build must run (on its last commit)

1. Wait 150 ms instead of 120: AC1 fails (Assess's record: 11 of 16 patterns differ).
2. No wait (visible = busy at once): AC1 fails.
3. Drop `distinctUntilChanged` (restart the wait when the count goes 1 to 2): AC1 and AC2 "two overlapping" fail (tried on the trial build, above).
4. Reader's own start not counted (a shared timer): AC1 "shell subscribes while a request is in flight" fails.
5. Abort that does not clear the mock wait (the request keeps counting until it ends): AC4 fails.
6. AbortError turned into an HttpError or a toast: AC4 fails.
7. `toQuery` keeping `''` or dropping `0`/`false`: AC5 fails. Empty `q` sent as `q=`: AC3 fails.
8. Mark all read sent with body `null`: AC3 fails.
9. AC6: a one-byte change to any pinned test file, or to `golden-ref.json`, fails AC6.

### Pipeline on the tests commit (red, as it should be)

[Run 48720957519](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48720957519) on `aa88879` (pull request 9): acceptance checks, check, e2e type check, build and build output pass; unit tests fail: 30 failed, 935 passed, 5 skipped of 970, 5 files failed, all of them `src/acceptance/risc-24/` (no other file fails; log in `.prime/tmp/RISC-24/run-red-failed.log`). E2E is not reached while the unit step fails, so its result is first seen in Build. AC6's file pins pass already (kept behaviour; sensitivity check 9 above).

### Gaps

- No fresh helper read the tests (no specialist in this run).
- The pipeline does not run on a push to a card branch, only on the pull request (`ci.yml`: `pull_request`, and `push` to main); the red run is the pull request's.

### Checkpoint (context past half its budget; a fresh lead builds)

- Learned: RISC-11's `loading` has public `start/stop`; `$derived` busy flag + `$effect` timer matches all 15 compared patterns; the mock back end's wait is the only place an abort must clear; fake timers step 1 ms, with events scheduled before the indicator's own timers (this order decides the 120 ms gap pattern, as rxjs did).
- Decisions: tests in `src/acceptance/risc-24/` found by path; AC6 pins 89 files and the recorded timings; pipeline red on `aa88879`.
- Open: no fresh reader of design or tests (gap). Sensitivity checks 1 to 9 to run in Build.
- Next step: Build. Apply `.prime/tmp/RISC-24/trial-build/` (or write afresh) on `card/RISC-24`, run `npm run check`, unit, acceptance and e2e, run the sensitivity checks on the last commit, pipeline green, mark pull request 9 ready, move to Ready for review with `--release`.

## Build, the card lead, 2026-12-11

Build commit `4b9712f` (code only; no test file touched since the tests commit `aa88879`). A fresh lead read the trial build against the design and the criteria before taking it, and took it as it was:

- `src/lib/core/services/loading.svelte.ts`: `createLoadingIndicator()` and `LOADING_DELAY_MS = 120`. A `$derived` busy flag (the old `distinctUntilChanged`) and an `$effect` that restarts a 120 ms timer on every busy/idle change and on the reader's own start.
- `src/lib/core/http/api.ts`: `api.get(url, { signal })`. The mock back end's wait is cleared when the signal aborts. The network path passes the signal to `fetch` and turns its failure back into an `AbortError`. A signal that is already aborted rejects before the mock is called. An `AbortError` is not an `HttpError`, so it never shows a message. `start`/`stop` still pair through RISC-11's `.finally`.
- `src/lib/core/services/dashboard.ts`: the four calls (`markAllRead` sends `{}`).
- `src/lib/core/services/http-params.ts`: `toQuery`.

### Each criterion on the last code commit

| Criterion | Proof |
|---|---|
| AC1 | `AC1-loading-timings.svelte.spec.ts`, 16 of 16 pass locally and in [run 48722263301](https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48722263301). Sensitivity checks 1 to 4 below show these tests catch each fault. |
| AC2 | `AC2-indicator-follows-requests.svelte.spec.ts`, 4 of 4. Check 3. |
| AC3 | `AC3-dashboard-requests.svelte.spec.ts`, 6 of 6. Checks 7b and 8. |
| AC4 | `AC4-cancel-search.svelte.spec.ts`, 5 of 5. Checks 5 and 6. |
| AC5 | `AC5-query-helper.spec.ts`, 5 of 5. Checks 7a and 7c. |
| AC6 | Run 48722263301 on `4b9712f` is green: acceptance checks, check, e2e type check, build, build output, unit, E2E. On this machine: `npm run check` 0 errors; `npm run typecheck:e2e` and `npm run build` pass; unit **970 of 970** in 56 files; acceptance and build-output checks **47 of 47** (AC6 pins included). Logs: `.prime/tmp/RISC-24/build-*.log` in the programme folder. |

The card file commit that follows changes only `docs/`. Its pipeline run is the last commit's proof, linked in the done comment.

### Sensitivity checks (prime-sensitivity, on `4b9712f`, each in a copy)

Recipes and records are in `docs/cards/RISC-24-sens/`, with `run.sh`, which borrows the worktree's `node_modules` in the copy. Every check is **KILLED**: the named test passes on the unmodified copy and fails with the fault in place.

1. Wait 150 ms: AC1 fails.
2. No wait: AC1 fails.
3. Wait restarted when the count goes from 1 to 2 (no `distinctUntilChanged`): AC1/AC2 "overlapping" fail.
4. The reader's own start not counted: AC1 "shell subscribes while a request is in flight" fails.
5. An abort that leaves the mock wait running: AC4 "cancelled after 50 ms" fails.
6. An abort turned into an `HttpError`: AC4 "rejects as aborted" fails.
7. a) `''` kept: AC5 "empty, null and missing" fails. b) the same fault: AC3 "empty q sends no q" fails. c) `0` and `false` dropped: AC5 "zero and false" fails.
8. Mark all read sent with body `null`: AC3 "markAllRead() is POST" fails.
9. One byte changed in `golden-ref.json`: AC6 "recorded timings" fails. The first try was INCONCLUSIVE (the first `summary.txt` line for s9). The copy has no `tests/build/` folder, so AC6 "byte for byte" is already red there. It was rerun filtered to the target test, and that run is KILLED. That copy cannot hold a fault in a pinned test file, so I did not run that check. The byte-for-byte pin compares git blob hashes and passes on the real tree.

### Gaps

- E2E did not run on this machine. Port 4317 was held by another process, and the config refuses to reuse a server. The `BASE_URL` override was refused by the host's command checker. The pipeline's E2E step is green on `4b9712f`. At Test design it had not been reached.
- No fresh helper read the code. This run could start no specialist. A lead session that did not write the trial build read it.
- No mutation-testing tool is in the project, so there is no mutation score. The hand-made faults above stand in for one.

### Checkpoint

- Done: build, checks, pipeline green, pull request 9 marked ready for review.
- Next: blind review.


## Verify, two verifiers, Recorder, 2026-12-11

Combined verdict: NEEDS_PERSON. Pull request 9, head 33f3fc2. Green run 48724627691; red run 48720957519 (tests first, before the port), second red 48721257702.

### Tess (opus): NEEDS_PERSON

AC1-AC6 hold: pipeline green on 33f3fc2 (red run 48720957519). 152/152 loading patterns and 88/88 query inputs match the reference; all 11 mutants killed. Tess found two API-only differences no answer accepts:
- D1: `loading.start()` and `loading.stop()` in one synchronous task while the bar waits to turn off: old restarts the 120 ms wait (off at 470 ms), new does not (off at 420 ms). Cause: Svelte batches synchronous state writes. No caller does this. Proposed category: outside agreed inputs.
- D2: `toQuery(undefined)` throws TypeError; old gave no parameters. Type refuses `undefined`; every old caller passes a required query. Proposed category: outside agreed inputs.
Tess disclosed she accidentally saw the source diff before designing mutants. Full verdict: `.prime/tmp/RISC-24/verifier-1/verdict.md`.

### Scully (sonnet): ACCEPT

PR 9 head 33f3fc2 passed the pipeline. In a fresh clone the 36 RISC-24 acceptance tests, check, build and tests/acceptance passed. Mutants (delay 150, empty values kept, null body, signal dropped) each failed a test. She did not re-record the old app's golden timings or rerun e2e locally. Full verdict: `.prime/tmp/RISC-24/verifier-2/verdict.md`.

### Recorder decision

Tess's finding needs a category from a person; the card stays in Verify with a question. The builder's Unusual line (end-to-end tests ran only in the pipeline; no fresh helper read the code) is passed to the person.
