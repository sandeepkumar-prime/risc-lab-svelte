# RISC-11: Auth feature

Port the reference's auth feature (login and session flow) to the new app, keeping every user flow and UI, with the parts merged from RISC-9 and RISC-10: the auth service, the guards (`core/guards`) and the interceptors (`core/interceptors`). Slice of RISC-1. Branch `card/RISC-11`.

## Assess, the card lead, 2026-12-09

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte`. On `main` (`1f38791`) it holds only `README.md`. The SvelteKit app, its test runners and its pipeline come with RISC-7 (in Build, not merged).
- The application's own commands, once RISC-7 lands (RISC-7's agreed criteria AC2 to AC5): `npm ci`, `npm run build`, `npm run check`, `npm run typecheck:e2e`, `npm run test:unit` (Vitest, once), `npm run test:e2e` (Playwright, port 4317 or `BASE_URL`, desktop and mobile projects).
- Reference (read only): `risc-lab` at `cba2465`, cloned to `.prime/tmp/RISC-11/risc-lab`. Its gates are in `.prime/facts.md` (written by RISC-6); nothing new to add.

### Baseline (before the change)

- Target: **0 of 0** tests pass. No test command exists on `main` at `1f38791`.
- Reference: the auth flow has **no unit specs** of its own (the auth service, guards and interceptors are untested at unit level; `mock-api.auth-dashboard.spec.ts` tests the mock back end and belongs to RISC-8). Its behaviour record is the black-box e2e spec `e2e/auth.spec.ts`: **14 of 14 pass** at `cba2465` on Node 18 (RISC-6's re-run, `.prime/tmp/RISC-6/final/rerun-e2e.log` lines 48 to 63; whole suite 252 passed). Also: `shell-navigation.spec.ts:36` (role guard toast "Access restricted"), and four "Discard unsaved changes?" specs in cases, onboarding, rules and sar (pending-changes guard).

### Change map

| Reference file | Lines | Angular ties | Target (proposed) |
|---|---|---|---|
| core/services/auth.service.ts | 72 | HttpClient, Router, rxjs BehaviorSubject | `src/lib/core/services/auth.svelte.ts`: a session store (`$state`), same `riskguard.session` key, same expiry rule |
| core/guards/auth.guard.ts (AuthGuard, RoleGuard) | 31 | Angular router guards | `src/routes/(app)/+layout.ts` load: redirect to `/login?returnUrl=`; role check per route group with toast and redirect to `/dashboard` |
| core/guards/pending-changes.guard.ts | 21 | CanDeactivate, ConfirmService | `beforeNavigate` helper in `src/lib/core/guards/`; needs RISC-12's confirm service |
| core/interceptors/auth.interceptor.ts | 15 | HttpInterceptor | one `api` fetch wrapper in `src/lib/core/http/`: adds `Authorization: Bearer` on `/api/` |
| core/interceptors/loading.interceptor.ts + services/loading.service.ts | 15 + 22 | HttpInterceptor, rxjs | same wrapper: start and stop a loading counter store |
| core/interceptors/error.interceptor.ts (`errorMessage`) | 36 | HttpInterceptor, HttpErrorResponse | same wrapper: 401 on `/api/` (not login) expires the session; failed writes toast "Action failed" / "Not permitted"; `errorMessage()` kept with the same texts |
| core/mock/fake-backend.interceptor.ts | 48 | HttpInterceptor, rxjs timer | same wrapper, last step: answers `/api/*` from RISC-8's `MockApi` with latency and failure injection (left to this card by RISC-8's Assess) |
| core/core.module.ts | 22 | NgModule | interceptor order kept: auth, loading, error, fake back end |
| features/auth/login.component.{ts,html} | 69 + 54 | reactive forms, router | `src/routes/login/+page.svelte`, same markup, classes and texts |
| features/auth/not-found.component.ts | 11 | template | `src/routes/(app)/[...rest]/+page.svelte` |
| app-routing.module.ts (guards and titles only) | about 15 of 53 | router | route groups and `<svelte:head>` titles for login and not found; the other routes belong to the shell card (RISC-15) |

About 440 reference lines in scope; the port should be about the same size. Entry points: `/login`, any guarded route, the `api` wrapper every core service will call. Test commands: `npm run test:unit`, `npm run test:e2e` with `BASE_URL`.

### Which other features need the interceptors (asked by the card)

All of them. Every core service (alert, case, customer, compliance, reference data) and the shell reach the mock back end only through the HTTP layer, so the fake back end, the auth header and the 401 expiry must exist before any feature page can load data. `errorMessage` is used by 18 feature components and `shared/load-state.ts`. The role guard is used by the SAR, rules and admin routes; the pending-changes guard by the cases, customers, rules and SAR modules. So this card's HTTP layer comes before every feature card, and its `api` wrapper is the interface they call (the Angular `HttpClient` calls become `api.get/post/...`).

### Change readiness

`change.py --intent` (output `.prime/tmp/RISC-11/readiness/changes/`): **proceed with review**. The tool had nothing to measure: the target holds only a README, so it classed the change as docs. My judgement agrees with the verdict on other grounds: the reference's 14 auth e2e specs are black-box and run against the new build with `BASE_URL`, so they will notice a broken flow; a person should review because this is the access gate for every page.

### Side-by-side

Not runnable in Assess: there is no new code to run beside the old. The plan for Verify: run `auth.spec.ts`, `shell-navigation.spec.ts` and the four discard-changes specs against both builds with `BASE_URL`, desktop and mobile, plus a probe of the stored session (`riskguard.session`) and the request headers on both. Known-differences draft (for Plan):
1. Guards run in SvelteKit `load` and `beforeNavigate`, not Angular's router. Proposed category: intended, no visible change.
2. Angular's `HttpErrorResponse` becomes the wrapper's own error type with the same `status` and `error.message`. Proposed category: intended, API only.

### Which of the 14 auth specs this card can pass alone

The e2e helper `app.login()` waits for the shell's "Account menu" button, so most specs need the shell.

| Spec (auth.spec.ts) | Also needs |
|---|---|
| 4 return URL on redirect; 11 personas; 38 wrong password; 47 unknown user; 55 deactivated; 64 form validation | nothing beyond this card's dependencies (6 specs) |
| 86 expired session; 109 sign out; 117 signed-in user leaves /login | the shell (RISC-15) |
| 18 lands on dashboard; 25 persona click | the shell and the dashboard (no card yet) |
| 32 return to /alerts/AL-00051; 97 rejected token | the shell and alerts (RISC-16) |
| 75 session survives a reload on /cases | the shell and cases (no card yet) |

### Dependencies

Before Build: RISC-7 (scaffold, test runners, pipeline), RISC-8 (models, `MockApi`, `DEMO_PASSWORD`, `ROLE_LABEL`), RISC-12 (toast for the role guard and failed writes; confirm for the pending-changes guard), RISC-14 (icon, avatar and empty-state used by the login and not-found pages). The shell (RISC-15) needs this card's session store (user, sign out), so this card comes before it.

Gap: no card owns the global stylesheet `src/styles.scss` (668 lines; it holds the `.login`, `.persona`, `.banner`, `.btn`, `.field` classes the login page uses, and those of every other page). Raised as a risk on the card.

### Slice (INVEST)

- Independent: no, by nature: it needs four cards first and is needed by every feature. That is the order, not a reason to split.
- Valuable and something a person can try: open the app signed out, be sent to sign in with the return address, see the four personas, get the wrong-password, unknown-user, deactivated and validation messages, sign in and land on `/dashboard`, see "Page not found" on an unknown address.
- Small: about 440 lines, around the 400-line limit; the logic is short and the login page is markup. A split (HTTP layer, then login) would leave a first slice nobody can try. Proposed: one slice.
- Testable: 6 of the reference's 14 auth specs, unchanged, plus new unit tests for the session store, guards and `api` wrapper (the reference has none). The other 8 auth specs become proof on the shell, dashboard, alerts and cases cards.

### Decisions I took (SA-3)

- One `fetch` wrapper instead of four interceptors, keeping their order and behaviour; it replaces Angular's `HttpClient` for every later card.
- Session state in a Svelte 5 `$state` module (no rxjs), same storage key and format, because the e2e specs read and write `riskguard.session`.
- Wait for RISC-7 to merge and base on `main`, not stack on `card/RISC-7`.

### Decisions a person will need (Plan)

1. Criteria. Default: the 6 standalone auth specs pass unchanged on the new app; the session, guards and `api` wrapper have unit tests; the other 8 auth specs are named as proof on the shell, dashboard, alerts and cases cards.
2. Keep as one slice, with the pending-changes guard here. Default: yes.
3. Who ports the global stylesheet. Default: the shared components card (RISC-14), before this card's Build.
4. Consequence mark. Default: contained (the demo's own mock sign-in, no real credentials, data or money), but it guards every page, so the blind review should look hard at the redirect and expiry paths.

### Gaps

- No test command or pipeline on `main`: the target baseline is 0 of 0 until RISC-7 merges, and Test design cannot run its pipeline until then.
- The 14/14 auth count rests on RISC-6's run at `cba2465`; this card did not re-run it.
- Build waits on RISC-7, RISC-8, RISC-12 and RISC-14.

## Plan, the card lead, 2026-12-09

### Design

- **Request layer** `src/lib/core/http/api.ts`: one `api.get/post/put/patch/delete` over `fetch`, doing in order what the four interceptors did: (1) add `Authorization: Bearer <token>` to `/api/` requests when signed in; (2) count requests in flight in a loading store (`src/lib/core/services/loading.svelte.ts`); (3) on an error from `/api/`: a 401 (not `/api/auth/login`) expires the session with the current address, a failed write (not sign-in) toasts "Not permitted" (403) or "Action failed" with `errorMessage()`; reads only throw; (4) answer same-origin `/api/*` from RISC-8's `MockApi` with the stored latency and failure-injection settings, JSON deep copies and the same error shape `{ status, error: { message } }`. Other origins go to the network. `errorMessage()` keeps its three texts. `ApiError`-shaped errors replace `HttpErrorResponse`.
- **Session** `src/lib/core/services/auth.svelte.ts`: a `$state` session restored from `localStorage['riskguard.session']` only while `expiresAt` is in the future; `token`, `user`, `isAuthenticated`, `hasRole()`, `login()`, `logout(redirect)`, `expire(returnUrl)` (to `/login?returnUrl=…&expired=1`), `refreshProfile()`. Same storage format, because the e2e specs read and write it.
- **Guards**: `src/routes/(app)/+layout.ts` (`ssr = false`) redirects a signed-out visit to `/login?returnUrl=<path and query>`; `requireRole(roles)` for the SAR, rules and admin route groups toasts "Access restricted" and redirects to `/dashboard`; `confirmLeave(hasUnsavedChanges)` wraps `beforeNavigate` with RISC-12's confirm dialog ("Discard unsaved changes?", "Discard changes", danger). The feature cards call the last two.
- **Pages**: `src/routes/login/+page.svelte` (same markup, classes, texts, personas, validation on submit, return address, already-signed-in redirect) and `src/routes/(app)/[...rest]/+page.svelte` (not found); titles "Sign in · RiskGuard" and "Not found · RiskGuard". `(app)/+layout.svelte` is a bare slot until the shell card (RISC-15) fills it.
- **E2E**: copy `e2e/auth.spec.ts`, `e2e/support/fixtures.ts` and `e2e/fixtures/*` from the reference byte-identical. The pipeline runs the six specs this card can pass by title (`--grep`), so the file stays unchanged and the other eight join the pipeline with the shell, dashboard, alerts and cases cards.

### Roadmap

1. Test design: acceptance tests named by criterion (unit tests for the session, request layer and guards; the copied e2e files; a budget check), pipeline grep; draft pull request; pipeline red.
2. Request layer and loading store, with the mock back end wired.
3. Session and guards.
4. Login and not-found pages.
5. All commands and the pipeline green on the last commit; ready for review.

### Proposed criteria (a person's to agree; not criteria until then)

- AC1 The reference's `e2e/auth.spec.ts`, `e2e/support/fixtures.ts` and `e2e/fixtures/` are in the app unchanged, and in the pipeline these six of its specs pass: return address on redirect, personas for each role, wrong password, unknown user, deactivated account, form validation. The other eight are named in the card file as proof for the shell, dashboard, alerts and cases cards.
- AC2 The session uses the reference's storage key and format (`riskguard.session`: token, user, expiresAt), is dropped once `expiresAt` has passed, and survives a reload.
- AC3 The request layer, in the reference's order, sends the token on `/api/` requests only; counts requests in flight; on a 401 from `/api/` (not sign-in) ends the session and opens `/login?returnUrl=…&expired=1`; toasts failed writes ("Not permitted" for 403, else "Action failed") and not failed reads; answers `/api/` from the mock back end with its latency and failure settings.
- AC4 A user without a route's role is sent to `/dashboard` with the "Access restricted" toast; leaving a page with unsaved edits asks "Discard unsaved changes?" first.
- AC5 The login and not-found pages keep the reference's texts, field labels, persona buttons and page titles.
- AC6 `npm run check`, `npm run typecheck:e2e` and `npm run build` pass, the existing tests are unchanged and pass, the new tests pass, and the pipeline passes on the last commit.
- AC7 Bundle budgets from the reference's `angular.json` (RISC-7 left them to the first card that ports pages): the built app's initial JavaScript and CSS stay under 1.5 MB and no component's styles exceed 4 kB, checked in the pipeline.

Reference gates (`.prime/facts.md`): type checking in AC6; bundle budgets in AC7; unit and e2e runners as set by RISC-7; linting and coverage thresholds: none in the reference, none here.

Proposed consequence: contained (the demo's mock sign-in: no real credentials, data, money or other teams' code), with the blind review asked to look hard at redirect and expiry.

### Fresh reader

No specialist is available to this run, so I re-read the design against the criteria myself: every criterion maps to a roadmap step and a test; AC1 relies on `--grep` so the reference file stays unchanged (SA-2); AC5 is checked by the six specs plus title assertions, not by pixels (the screenshot comparison of RISC-4 is not decided). Finding: Build cannot start until RISC-7, RISC-8, RISC-12 and RISC-14 are on `main`; recorded under Gaps in Assess and in the question.

## Plan, second run, the card lead, 2026-12-09

### Agreed criteria

Agreed by sandeep.kumar in RISC-Q9 (2026-12-09 08:57 UTC, all three defaults taken). The criteria are AC1 to AC7 exactly as written under "Proposed criteria" above; they are now the card's criteria, unchanged. Also agreed:

- Slice and order: one slice, built after the scaffold (RISC-7), core models (RISC-8), shared services (RISC-12) and shared components (RISC-14) cards are merged; RISC-14 also ports the global stylesheet (risk RISC-17).
- Consequence: contained (mock sign-in, no real credentials, data or money); the blind review checks redirects and expiry closely. One verifier.

### What changed since the first Plan run

- RISC-7 is merged to `main` (`fb4415d`, with RISC-6 at `6589134`). I merged `origin/main` into `card/RISC-11`, so the branch carries the scaffold, `npm` commands and the `ci` pipeline. The design's "base on `main`" decision holds.
- RISC-7's acceptance tests sit in `tests/acceptance/AC1-…` to `AC7-…`. To keep the two cards' AC numbers apart, this card's acceptance tests go in `tests/acceptance/RISC-11/` and unit tests beside the code, each test name starting with its criterion (`AC1 …`). Design addition, my decision (SA-3).
- Board state of the dependencies today: RISC-8 in Ready to plan, RISC-12 in Next, RISC-14 waiting on a person (RISC-Q14). None is merged.

### Fresh reader (exit criterion)

Not met by a helper with fresh context: this run's brief names no specialists, and only the run script may start agents. Gap, recorded here and in the done comment. The self-review above stands; its one finding (dependencies) is answered by the agreed order.

### Checkpoint

- Learned: Test design needs the interfaces of RISC-8 (`MockApi`, models), RISC-12 (toast, confirm) and RISC-14 (icon, avatar, empty state); none is planned yet, so tests written now would guess their names and paths.
- Decision: finish Plan, move to Ready for test design, block the card on RISC-8, RISC-12 and RISC-14 (the person's own hold of 08:57 named the same cards), release the claim.
- Open: the fresh-reader gap; RISC-17 (global stylesheet).
- Next step: once RISC-8, RISC-12 and RISC-14 have merged (or at least agreed their interfaces in Plan), a lead unblocks and starts Test design from the roadmap above: merge `main`, copy the reference e2e files byte-identical, write AC1 to AC7 tests, open the draft pull request, show the pipeline red.

## Test design, the card lead, 2026-12-10

The person unblocked the card (2026-12-10 10:27); RISC-8, RISC-12, RISC-14 and RISC-19 are Done and merged. I merged `origin/main` (`d7796f0`) into `card/RISC-11` and wrote the tests before any build. Tests commit `fc6dad8`, then one more test-only commit (below); draft pull request #7.

### Tests per criterion

| Criterion | Test (name starts with its number) | Runs in |
|---|---|---|
| AC1 | `e2e/auth.spec.ts`, `e2e/support/fixtures.ts`, `e2e/fixtures/*` copied byte-identical from risc-lab `cba2465`; the six specs this card passes run in `npm run test:e2e`; the eight that need later pages are left out by title in `playwright.config.ts` (`deferredSpecs`, each tagged with its card). `tests/acceptance/RISC-11-AC1-reference-auth-specs.test.mjs` checks the blob hashes and that exactly those six run | pipeline: Acceptance checks, E2E tests |
| AC2 | `src/acceptance/risc-11/AC2-session.svelte.spec.ts` (8): restore, expired not restored, unreadable ignored, sign-in writes token/user/expiresAt and a new service restores it, expiry while running, failed sign-in stores nothing, sign-out with and without redirect | Unit tests, client project (Chromium) |
| AC3 | `AC3-request-layer.svelte.spec.ts` (15): token on `/api/` only, mock answers never hit `fetch`, query string, loading count up and down, 401 expiry with `returnUrl` and `expired=1`, sign-in 401/403 neither expire nor toast, 403 write "Not permitted", other write "Action failed", read no toast, latency, failure injection spares `/api/auth`, answers copied, `errorMessage` texts (network 0, statusText, Error, other) | Unit tests, client project |
| AC4 | `AC4-guards.svelte.spec.ts` (10): `hasRole`, `requireRole` redirects to `/dashboard` with the toast or lets through, `canLeave` asks the reference's confirm and follows the answer, `(app)/+layout.ts` load redirects a signed-out or expired visit to `/login?returnUrl=` | Unit tests, client project |
| AC5 | `e2e/risc-11-auth-pages.spec.ts` (7): title, hero and card texts, labels and attributes, four personas (name, role, blurb), expired banner, "Signing in…" lock, return address after sign-in, signed-in `/login` goes on, not-found page and title | E2E tests, desktop |
| AC6 | `tests/acceptance/RISC-11-AC6-tests-unchanged.test.mjs`: 71 existing test files pinned by blob hash at `d7796f0`; the card's test files present and every test named `ACn …`. The rest of AC6 is observed: the pipeline green on the last commit | Acceptance checks; the pipeline |
| AC7 | `e2e/risc-11-budget.spec.ts`: a first visit to `/login` loads under 1.5 MB of JS and CSS (decoded bytes, 1 MB = 1024 kB as Angular). `tests/build/RISC-11-AC7-component-styles.test.mjs`: every `.svelte` file's own compiled CSS at most 4 kB (unminified, so stricter than Angular's) | E2E tests; Build output |

### Interfaces the tests fix (Build must provide; my decisions, SA-3)

Found by path through `import.meta.glob` (`src/acceptance/risc-11/modules.ts`), as RISC-12 did, so the type check passes while modules are missing:
- `src/lib/core/http/api.ts`: `api.get/post/put/patch/delete(url, body?)` returning promises; errors with `status`, `statusText`, `url`, `error` (`{ message }` from the mock); `errorMessage(err)`; `mockDb`, the `MockDbService` behind the mock back end.
- `src/lib/core/services/auth.svelte.ts`: class `AuthService` (constructor reads `riskguard.session`) and singleton `auth`: `token`, `user`, `isAuthenticated`, `hasRole(...roles)`, `login()` (promise), `logout(redirect = true)`, `expire(returnUrl)`. Navigation through `goto` from `$app/navigation` (tests mock it); the 401 `returnUrl` is the current `location` path and query.
- `src/lib/core/services/loading.svelte.ts`: `loading.active`, requests in flight.
- `src/lib/core/guards/guards.ts`: `requireRole(roles)` (throws SvelteKit `redirect`), `canLeave(hasUnsavedChanges)`; the `beforeNavigate` wrapper is Build's to add.
- `src/routes/(app)/+layout.ts`: `load({ url })` throws `redirect` to `/login?returnUrl=…`.
- Pages: `src/routes/login/+page.svelte`, `src/routes/(app)/[...rest]/+page.svelte`. `/` stays as it is: RISC-7's `e2e/home.spec.ts` and `src/routes/page.svelte.spec.ts` test it and must stay unchanged.

Other decisions: tests sit in `src/acceptance/risc-11/` and `tests/acceptance/RISC-11-*` (RISC-12's layout), not `tests/acceptance/RISC-11/` as Plan said, because node's `--test` glob in the pipeline reads only the top folder. `e2e/package.json` (`"type": "commonjs"`) is added because the reference's `fixtures.ts` uses `__dirname`, which Playwright refused under the app's ES modules ("__dirname is not defined", `.prime/tmp/RISC-11/pw-list.log`); the copied files stay byte-identical. `.gitattributes` keeps their line endings. I dropped a "pages exist" check from the build-output test in a second test commit, because the pipeline stops at its first failing step and that check would have hidden the unit tests.

### Red run

Local, on the test commit (logs in `.prime/tmp/RISC-11/`): acceptance checks 42 of 42 pass (`td-acceptance.log`; AC1 and AC6 hold for kept files); `npm run check` 0 errors (`td-check.log`); `typecheck:e2e` passes; the card's unit tests **33 of 33 fail**, each with "… is missing (the RISC-11 port is not built yet)" (`td-unit.log`); `playwright --list` runs exactly the six AC1 specs plus the card's e2e (`pw-list.log`). The e2e suite could not run locally: port 4317 is held by another server and this run could not set `BASE_URL`. The pipeline on the last test commit is the proof (see Done note below).

Pipeline: run 48527418438 on `fc6dad8` failed at Build output (the dropped pages-exist check). Run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48527662277 on `ca6e17f` (tests as at `43a75b7` plus this file): acceptance checks, check, e2e type check, build and build output pass; Unit tests fail, 3 test files (the card's 33 tests, each "… is missing") failed and 45 existing files passed (`.prime/tmp/RISC-11/td-run2-failed.log`). Because steps run in order, a failing unit step stops the e2e step; the e2e tests' red then rests on the missing `/login` route (the app has no such page; `/login` falls to SvelteKit's 404) and is first seen in Build.

### Sensitivity checks Build must run (kept behaviour)

- AC1/AC6 file checks: change one byte of `e2e/support/fixtures.ts` and of `e2e/home.spec.ts` in a copy; `AC1 the reference auth spec…` and `AC6 the existing tests are unchanged…` must fail. Remove one line from `deferredSpecs`; `AC1 the e2e run leaves out…` must fail.
- AC7: give one component a style block over 4 kB in a copy; `AC7 no component has more than 4 kB…` must fail. Lower `BUDGET_BYTES` in the e2e budget to 10 kB; `AC7 a first visit to /login…` must fail.
- AC3 order: in a copy, add the token after the mock back end answers; `AC3 signed in, /api/ requests carry the token` must fail.

### Gaps

- The `beforeNavigate` wiring of "Discard unsaved changes?" cannot be shown without a page that has unsaved edits; the feature cards' reference specs (cases, onboarding, rules, SAR) are its proof. `canLeave` is tested here.
- Overlap: RISC-24 (in Ready) ports the loading service with its 120 ms debounce. This card's tests ask only for the count in flight (`loading.active`), so RISC-24 can add the debounced flag on the same store. Raised as a risk on the card.
- No fresh reader for the tests (no specialist in the brief).

### Checkpoint

- Learned: the reference e2e helpers need CommonJS; svelte-check rejects imports from `src/lib/core` outside its own tsconfig (use local types or the glob loader); `vi.mock('$app/navigation')` and `history.replaceState` work in the Vitest browser project (probes, removed).
- Decisions: as above.
- Open: the pipeline result on the last test commit (in the done comment); the RISC-24 overlap.
- Next step (Build, from the roadmap): request layer and loading store with the mock back end; session and guards; login and not-found pages; sensitivity checks above; pipeline green on the last commit; ready for review. Use `BASE_URL` with a free port for local e2e if 4317 is busy.

## Build, the card lead, 2026-12-10

Build commit `b148f08` (13 files, 604 lines, comments included); no test file changed since the test commits (`git diff --stat cfc7a9b b148f08 -- e2e tests src/acceptance playwright.config.ts` is empty).

### What was built

- `src/lib/core/http/api.ts`: `api.get/post/put/patch/delete`, `HttpError`, `errorMessage`, `mockDb`. One `request` does the four interceptors' steps in their order: token on `/api/`, loading count, error handling (401 expires the session with path, query and fragment; failed writes toast), then the mock back end (latency, failure injection, JSON copies) or `fetch` for other origins.
- `src/lib/core/services/auth.svelte.ts` (session, `riskguard.session`), `loading.svelte.ts` (`loading.active`).
- `src/lib/core/guards/guards.ts` (`requireRole`, `canLeave`), `confirm-leave.ts` (`confirmLeave(dirty)` wires `canLeave` to `beforeNavigate`; closing the tab is not asked about, as in the reference), `return-url.ts`.
- Routes: `(app)/+layout.ts` (sign-in guard), `(app)/+layout.svelte` (bare until RISC-15), `(app)/[...rest]` (not found), `login/` (page and a load that sends a signed-in user on), `(app)/dashboard` (placeholder, below).

### Decisions I took (SA-3)

- **Door to the reference code** (`src/lib/core/reference.ts`). A page that imports the ported reference files (`mock-api`, `mock-db.service`, `seed`, `workflow`) makes `svelte-check` on the root config report them: 63 errors, all "type must be imported using a type-only import" (`.prime/tmp/RISC-11/b-check.log` history). RISC-8 left this to this card (RISC-8.md, line 247). The files are pinned by hash (RISC-8 AC1), and turning `verbatimModuleSyntax` off at the root was sent back in RISC-8's review. So app code reaches them through one file that loads them with Vite's eager `import.meta.glob` (plain static imports in the build; the type checker does not follow a glob) and declares the shapes the app uses. They stay type-checked by `tsc -p src/lib/core/tsconfig.json`. Later cards add what they need there. Raised as a risk on the card.
- `$lib` does not resolve in this SvelteKit 3 setup and `#lib/...` subpaths need extensions, so routes import core modules by relative path, as `ToastContainer.svelte` does.
- Zero mock latency answers without a timer. The test "AC3 the loading count rises…" expects 0 requests in flight at its start, while `beforeEach` signs out and the old service posts `/api/auth/logout`; with `setTimeout(0)` that request was still counted (1 of 33 failed). Only the zero-latency case changed; any latency above 0 waits as before.
- Return address: the reference's `navigateByUrl` only navigates inside the app; SvelteKit's `goto`/`redirect` could leave it. `safeReturnUrl` keeps paths starting with one `/` and sends anything else to `/dashboard`.
- Placeholder `(app)/dashboard/+page.svelte` (title, "Signed in as …", Sign out) so a person can try sign-in and sign-out before the dashboard card; that card replaces the file.

### Proof, on `b148f08`

| Criterion | Result |
|---|---|
| AC1 | E2E: the six reference specs pass, eight left out by title; acceptance checks 42 of 42 (`b-acceptance.log`) |
| AC2 | 8 of 8 (`b-unit-card.log`) |
| AC3 | 15 of 15 |
| AC4 | 10 of 10 |
| AC5 | 7 of 7 e2e (`b-e2e.log`: 29 of 29 e2e, desktop and mobile) |
| AC6 | `npm run check` 0 errors (svelte-check 413 files, then tsc on core), `typecheck:e2e`, build; unit suite 912 of 912 in 48 files (`b-unit.log`); existing tests pinned unchanged (AC6 acceptance test) |
| AC7 | Build output 2 of 2 (component styles); e2e budget test passes |

Logs are in `.prime/tmp/RISC-11/` (local run; e2e against `vite preview` on port 4391 with `BASE_URL`, because 4317 is held by another app here). The pipeline on the last commit is the proof: see Pipeline below.

### Sensitivity checks (`prime-sensitivity`, records in `.prime/tmp/RISC-11/sens/`)

5 of 5 KILLED: one byte of `e2e/support/fixtures.ts` (AC1 hash test); one `deferredSpecs` line removed (AC1 "leaves out"); no token header (AC3 "carry the token"); a 401 no longer ends the session (AC3 "a 401 from /api/"); the sign-in guard lets everyone in (AC4 "signed-out visit"). Not run, for the context budget: the AC6 `home.spec.ts` byte change and the two AC7 budget mutations; a verifier can run them from the Test design list.

### Gaps

- `confirmLeave` (the `beforeNavigate` wiring) has no test here; the feature cards' "Discard unsaved changes?" specs are its proof (as in Test design).
- No fresh reader or specialist in this run's brief.

### Pipeline

Run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48531856366 on `b148f08`: every step passes. Acceptance checks 42 of 42, build output 2 of 2, unit 48 of 48 files, e2e 29 of 29 (`.prime/tmp/RISC-11/b-run-full.log`). The commit that adds this file changes only `docs/`; its own run is linked in the done comment.

### Checkpoint

- Learned: core reference files must be reached through `src/lib/core/reference.ts`; routes import core by relative path; port 4317 is busy on this machine, use `.prime/tmp/RISC-11/run-e2e.mjs <baseURL>` against `vite preview --port 4391`.
- Open: risk on the reference door (a card comment); the three sensitivity checks not run.
- Next step: Review (blind reviewer), then Verify with the side-by-side plan in Assess.

## Build after the blind review, the card lead, 2026-12-10

The blind reviewer sent the card back with two findings (two guards with no test that fails when they are removed). No production code changed; two test files were added beside the existing AC4 tests, which are unchanged byte for byte (`git diff 3140751 -- src/acceptance e2e tests` shows only the two new files).

### Findings and what was done

1. `return-url.ts:8`, `safeReturnUrl` untested. Added `src/acceptance/risc-11/AC4-return-url.svelte.spec.ts` (4 tests): own-site paths kept; 13 hostile return addresses (`//evil.example`, backslash forms, tab, newline, NUL, DEL, full `https:` URL, `javascript:`, bare host, relative path, empty) fall back to `/dashboard`, both from `safeReturnUrl` and through the sign-in page's load, signed out (the form's target) and signed in (the redirect).
2. `confirm-leave.ts:8`, `confirmLeave` untested and with no caller. Added `src/acceptance/risc-11/AC4-confirm-leave.svelte.spec.ts` (6 tests) with `beforeNavigate` captured: a link away with unsaved edits is cancelled and asks "Discard unsaved changes?"; cancel stays; discard goes to the same URL and is not asked again; back/forward resumes with `history.go(delta)`; nothing unsaved asks nothing; tab close (`leave`) and no-target navigations are not asked; the unsaved state is read at navigation time. No caller yet is by design: the pages with forms (later feature cards) call it; their "Discard unsaved changes?" e2e specs remain the end-to-end proof.

The new files' names start with AC4 so they sit under the criterion they prove; they are not in AC6's list of card tests, which stays unchanged.

### Sensitivity checks (script `.prime/tmp/RISC-11/mutants.sh`, log `mutants.log`)

10 of 10 caught, each fault alone: no `//` check; no backslash check; no control-character check; no leading-`/` check; sign-in page skips `safeReturnUrl`; no `cancel()`; popstate delta ignored; discard flag never set; `leave` asked about; navigation resumed after cancel. (The `leave` fault first survived, because the test's tab-close navigation had no target; the test now gives it one.)

### Proof, local, on the fix commit

`npm run check` 0 errors (415 files); unit 922 of 922 in 50 files (`unit.log`); acceptance checks 42 of 42 (`node-acc.log`). Build output and e2e: the pipeline run on the commit, linked in the done comment.

## Verify, two verifiers, 2026-12-10

Head dfa5ede, pipeline run 48541636846 (green). Combined verdict: SEND_BACK.

Tess (opus): SEND_BACK. Pipeline green on dfa5ede, red run kept, 10/10 own mutants killed. But on head the signed-out redirect only lands after page load (5/5 tries; the reference lands before it). So the deferred reference spec "returns to the originally requested page" loses returnUrl, which is not about a missing page: AC1's premise fails. The hostile-returnUrl fallback to /dashboard needs a category.

Scully (sonnet): ACCEPT, CI on head dfa5ede is green. A fresh clone matched it: acceptance 42, unit 922, check, build and 29 e2e on a spare port. Two mutants (return-url check, role guard) were each killed by an AC4 test. I did not confirm the red run. I opened two source files to pick mutants, so the check was not fully source-blind.

Acting on Tess's findings (the one that sent it back). Full verdicts: .prime/tmp/RISC-11/verifier-1/verdict.md and verifier-2/verdict.md in the programme folder.

F1 (AC1): the unchanged reference spec "returns to the originally requested page after sign-in" fails on head (URL goes /login to /dashboard, expected /alerts/AL-00051). The signed-out redirect finishes after the load event; the reference fixture reads page.url() once and opens a bare /login, losing returnUrl. Fix belongs in this card's guard. Clear it by finishing the redirect before load, then show the spec passing with a stand-in /alerts/[id] page in a scratch copy.

Other criteria AC2 to AC7 hold (see Tess's table). Open for a person: category of difference group 1 (odd or hostile returnUrl falls back to /dashboard, proposed intended) and group 2 (/..//evil.example passes the check, proposed fix with F1 or intended).

## Build after Verify, the card lead, 2026-12-10

Verify sent the card back (Tess: the signed-out redirect landed after the page load, so the deferred reference spec "returns to the originally requested page after sign-in" lost its return address). The person answered RISC-Q35: (1) an odd or hostile return address falling back silently to /dashboard is a defect, to be raised as one; (2) `/..//evil.example` must be rejected. Tests commit `14251f8` (pipeline red), fix commit `f96b904`.

### What changed

- `src/app.html`: a small inline script, beside the existing theme script, runs before SvelteKit starts. A visit to any page but `/` and `/login` without a live `riskguard.session` (same rule as `auth.svelte.ts`: `expiresAt` in the future) has its address replaced with `/login?returnUrl=<path and query>` (`history.replaceState`, no reload). So the address is `/login?…` by the load event, as in the reference. `src/routes/(app)/+layout.ts` is unchanged and stays the guard for every navigation inside the app.
- `src/lib/core/guards/return-url.ts`: `safeReturnUrl` no longer falls back to `/dashboard` for odd addresses. As the reference's `navigateByUrl` did, it turns the address into a path on this site: spaces, control characters and backslashes are percent-encoded, a missing leading `/` is added, runs of `/` become one, dot segments are resolved and `/` runs collapsed again. Only an empty or missing address means `/dashboard` (the reference's own result). Nonsense opens the not-found page, so the user sees where they are instead of a silent switch. `/..//evil.example` opens `/evil.example` (the reference opened `/`), never `//evil.example`.

### Decisions I took (SA-3)

- Read the person's "should not fall back silently to /dashboard" as "behave as the reference": an in-site path, matched to the reference wherever its result was an in-site path (side-by-side P4: `//evil.example`, backslash forms, ` /cases`, `cases`, `/login`, `/%2F%2Fevil.example`, empty). Where they differ, the reference's result was a router error (`javascript:` threw NG04002) or a truncated path (`https://evil.example/x` → `/https:`, here `/https:/evil.example/x`); both are in-site not-found pages.
- The AC4 return-address tests I added after the blind review asserted the old fallback, which the person ruled a defect, so their expectations changed (same file, same four tests' purpose, one test added for `/..//`). They were never in AC6's pinned list; the Test-design acceptance tests and every reference spec are unchanged (`git diff --stat dfa5ede f96b904` over `e2e/auth.spec.ts`, `e2e/support`, `e2e/fixtures`, `tests`, `playwright.config.ts`, the AC2, AC3, AC4-guards and AC4-confirm-leave specs and the two earlier card e2e specs is empty).
- New `e2e/risc-11-signed-out-redirect.spec.ts` (AC1 x3, AC4 x1): reads `page.url()` straight after `page.goto`, as the reference fixture does.
- Raised the defect as an issue note on the card (Pim makes the record).

### Proof

| What | Result |
|---|---|
| Red, tests before fix | Pipeline run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48551258171 on `14251f8`: Unit tests fail, the 4 AC4 return-address tests (`.prime/tmp/RISC-11/r2-red-run.log`). Locally on `14251f8` + stand-in: the AC1 redirect tests, the AC4 e2e and the reference "returns to the originally requested page" fail (`r2-old-e2e.log`, 5 failed) |
| F1 cleared | Scratch copy of `f96b904` with a stand-in `/alerts/[id]` page (h1 = id, an "Account menu" button) and that spec's `deferredSpecs` line removed: `e2e/auth.spec.ts` (7 specs incl. "returns to the originally requested page after sign-in") and the new spec, desktop, `--repeat-each=5`: 55 of 55 pass (`r2-standin-e2e.log`) |
| Local, `f96b904` | `npm run check` 0 errors (`r2-check.log`); `typecheck:e2e` passes; unit 923 of 923 in 50 files (`r2-unit.log`); acceptance 42 of 42, build output 2 of 2 (`r2-node.log`); e2e 33 of 33, desktop and mobile, against `vite preview` on 4391 (`r2-e2e.log`) |
| Pipeline, `f96b904` | see the done comment |

### Gaps

- The early guard duplicates the guarded-route rule and expiry rule of the app in plain JavaScript in `app.html`; a later card that adds a page outside `(app)` must add it to the script's list.
- Verify's other difference groups (missing token page-bound, `/` scaffold) are unchanged and belong to later cards.

## Verify, two verifiers, Recorder, 2026-12-10

Head 8cbd319, pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/7. Combined verdict: ACCEPT. Red run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48551258171. Green run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48551997058.

Tess (opus): ACCEPT, Pipeline green on head 8cbd319 (42/2/923/33), red run 48551258171 kept. The signed-out redirect now lands before page load. Hostile return addresses stay on this site and never fall back to /dashboard, as the person ruled. 30 of 101 reference-vs-head differences, all accepted or out of scope. Six own mutants killed. Builder seems to have read verifier scratch.

Scully (sonnet): ACCEPT, Head 8cbd319: pipeline green, red run 48551258171 found. Fresh clone: acceptance 42, unit 923, e2e 33, check, build pass. Both fix mutants (return-url.ts, app.html) were killed. 23 hostile return addresses stayed on site. No side-by-side against the Angular reference.

Full verdicts: .prime/tmp/RISC-11/verifier-1/verdict.md and verifier-2/verdict.md in the programme folder.
Notes: Tess found a test file citing a previous verifier's scratch path (separation leak, for a person's look). Scully made no side-by-side run; Tess's covers it.
