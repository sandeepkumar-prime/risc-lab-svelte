# RISC-12: Shared services: toast, confirm and reference data

Port the reference's toast, confirm and reference-data services (`core/services`, merged from RISC-9) to the new app, keeping behaviour. Before the first feature card. Slice of RISC-1. Branch `card/RISC-12`.

## Assess, the card lead, 2026-12-09

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (SvelteKit 3, Svelte 5, Node 24; RISC-7, merged). Branch `card/RISC-12` starts at `origin/main` `6589134`.
- Commands (README, `.github/workflows/ci.yml`): `npm ci`; `node --test tests/acceptance/*.test.mjs`; `npm run check`; `npm run typecheck:e2e`; `npm run build`; `node --test tests/build/*.test.mjs`; `npm run test:unit` (Vitest: `server` project in Node for `src/**/*.spec.ts`, `client` project in Chromium for `src/**/*.svelte.spec.ts`); `npm run test:e2e` (Playwright, builds and serves on 4317, or `BASE_URL`).
- Reference (read only): `risc-lab` at `cba2465`, cloned to `.prime/tmp/RISC-12/risc-lab`. Its gates are already in `.prime/facts.md` (RISC-6); nothing new.

### Baseline (before the change)

| Check | Pipeline on main `6589134` (run 48256151258, success) | Local, worktree, Node 24.22.3 |
|---|---|---|
| Acceptance checks (RISC-7) | 17 of 17 pass | 17 of 17 pass |
| Build output | 1 of 1 | build passes |
| Unit (Vitest) | 2 of 2 | 2 of 2 |
| E2E (Playwright) | 3 of 3 | not run: port 4317 was held by another process, and this run could not set `BASE_URL` |

Logs: `.prime/tmp/RISC-12/baseline-*.log`, `main-pipeline-48256151258.log`.
The reference has **no unit specs** for these services. They are seen only through feature pages in the e2e specs.

### Change map

| Reference file | Lines | Angular ties | Target (proposed) |
|---|---|---|---|
| core/services/toast.service.ts | 40 | rxjs BehaviorSubject, Injectable | `src/lib/core/services/toast.svelte.ts`: a `$state` list, same `show/success/error/info/dismiss`, same ids, limits and timeouts |
| core/services/confirm.service.ts | 44 | rxjs Subject | `src/lib/core/services/confirm.svelte.ts`: `ask()` returns a Promise of `{ confirmed, comment }`; a new `ask` answers the open one "not confirmed" |
| core/services/reference-data.service.ts | 57 | HttpClient, rxjs timeout, shareReplay | `src/lib/core/services/reference-data.ts`: `countries()`, `fx()`, `users()` cached promises, 5 s timeout, same fallbacks; `countryName()`; the request function is a parameter so RISC-11's `api` layer serves `/api/users` |
| shared/components/overlay.components.ts | 75 | templates, ngModel, Angular animations | `src/lib/shared/components/ToastContainer.svelte`, `ConfirmDialog.svelte`, mounted once in `src/routes/+layout.svelte` (as `app.component.ts` mounts them) |
| shared/animations.ts (fade, slideIn) | 11 | @angular/animations | Svelte `fade`/`fly` transitions, same durations (150/120 ms; 200/150 ms, 24 px) |

About 230 reference lines, under the slice limit. Entry points: `toast.*`, `confirm.ask`, `referenceData.*`, used by about 30 feature components and the auth guards and error layer (RISC-11).

### Dependencies

- `core/mock/reference-data.ts` (`COUNTRIES`, 45 bundled countries) and the `Country`, `User` models: RISC-8 (Ready to plan). Only reference data needs them.
- `/api/users` is answered by the mock back end through RISC-11's request layer. RISC-11 needs this card's toast and confirm. To avoid a loop, reference data takes its request function as a parameter; RISC-11 wires it.
- The overlay UI uses `app-icon`, the `appAutofocus` directive and the global classes (`.toasts`, `.toast`, `.modal`, `.btn`, `.field`): RISC-14 (its split, question RISC-Q14, is open: its default puts "parts needing RISC-12" in a last slice; this card proposes to take the overlay UI itself).
- Toast and confirm services need nothing.

### Change readiness

`change.py --intent` (output `.prime/tmp/RISC-12/readiness/changes/`): **proceed with review**. The tool could not compare checks (no head yet, no area assessment). My judgement agrees: the services are small and the side-by-side harness below will notice a change in behaviour; a person should look at the overlay UI because every feature uses it.

### Side-by-side

Harness committed in `docs/cards/RISC-12-sbs/` with the old side's record `old.jsonl` (`driver.ts`, `adapter.ts`, `adapter-old.ts`, loader `register.mjs`/`hooks.mjs`, `stubs/`). Its relative paths assume the scratch layout: `sbs/` beside a `risc-lab/` clone at `cba2465` and the `work/` worktree (TypeScript is taken from `work/node_modules`; `npm install` in `sbs/` gives rxjs 7.8.1). It runs the reference's own service files unchanged (stubs only for `@angular/core` and `@angular/common/http`, a fake HTTP client, fake timers for toasts) through one adapter interface; a new adapter for the Svelte port plugs into the same driver.

- Run: `node --import sbs/register.mjs sbs/driver.ts <risc-lab clone> sbs/old.jsonl`.
- **392 inputs** recorded on the old side: 347 toast, 28 confirm, 17 reference data (fixtures from the reference's `e2e/fixtures`, errors, bad data, a server that never answers). Two runs gave identical output (`cmp`).
- Differences: not measurable yet (no new code). Measured in Build and Verify.

Behaviour the record pins, worth keeping in mind:
1. Toasts: ids from 1 per service; only the newest five are kept; default 4.5 s, errors 7 s, a given timeout used as is (0 too); a toast's timer still fires after it was dropped or dismissed, harmlessly.
2. Confirm: a second `ask` answers the first `{ confirmed: false, comment: '' }` without completing it; `resolve` with nothing open does nothing; the service passes the comment as given (the dialog trims it); an answer before anyone listens is lost.
3. Reference data: countries sorted with `localeCompare` (Åland after Afghanistan); bundled fallback (45) after any error, wrong shape or 5 s; FX falls back on `result != 'success'`, on error, on an unparseable date and after 5 s, and the fallback's `updatedAt` is the time the module loaded; each list is requested once and shared; `/api/users` is requested again after an error; `countryName` reads only the bundled list (so `AX`, live but not bundled, stays `AX`).

Known-differences draft (for Plan): (a) rxjs streams become `$state` and promises: intended, internal API only; (b) Angular animations become Svelte transitions with the same timings: intended, no visible change.

### E2E specs that touch this card

None can pass on this card alone: each reaches toasts, the dialog or reference data through a feature page. Proof falls to the feature cards: `resilience.spec.ts` ("confirmation dialogs focus their comment box"), `admin.spec.ts` (47 countries; offline fallback: 45 countries, "Fallback" FX), `onboarding.spec.ts:80`, `screening.spec.ts:119`, and the toast and confirm steps in alerts, cases, customers, rules, sar, screening, transactions and admin.

### Slice (INVEST)

- Independent: toast and confirm, yes; reference data after RISC-8; overlay UI after RISC-14's icon, autofocus and stylesheet.
- Valuable, can be tried: with the overlay UI, a person sees toasts and the confirm dialog (component tests, and the first feature card). Without it there is nothing to see.
- Small: about 230 reference lines plus tests. One slice.
- Testable: the side-by-side record (golden file) against the new services, and component tests for the dialog and toast list.

Judgement: **one slice**, the overlay UI included (a Plan item, because RISC-Q14 proposes otherwise).

### Decisions I took (SA-3)

- Characterise the old services by running their own source in Node with stubs, rather than through the old app's pages: it isolates this card's behaviour from features not yet ported.
- Base the branch on `origin/main` (`6589134`), not the stale local `main`.

### Decisions a person will need (Plan)

1. Criteria. Default: the new services reproduce every recorded old result; the overlay UI keeps markup, roles, texts and timings, checked by component tests; existing tests unchanged and green; check, typecheck, build and pipeline green.
2. Scope: this card ports the toast list and confirm dialog too, and reference data takes its request function as a parameter. Default: yes.
3. Consequence: contained (UI feedback and public reference data; no data, security or money).

### Gaps

- Local e2e not run (port 4317 busy, `BASE_URL` could not be set here); the pipeline's 3 of 3 on `6589134` stands as the baseline.

### Checkpoint

- Learned: Assess's exit criteria hold (branch linked, folder and commands above, baseline counted, one slice). The move to Ready to plan was refused: that stage is full (2 of 2: RISC-8, RISC-14). The "Assess done" comment was posted before the refusal.
- Decision: leave the card in Assess, release the claim, stop; working on Plan ahead of the move would bypass the stage limit.
- Open: RISC-Q14 on RISC-14 bears on Plan item 2 (who ports the overlay UI).
- Next step: when Ready to plan has room, a lead moves the card there (`prime-done RISC-12 --stage Assess --to "Ready to plan"` or `relay card move`), then starts Plan from "Decisions a person will need" above: design, roadmap, one question with the criteria, the scope item and the consequence mark.

## Plan, the card lead, 2026-12-09

Board since Assess: RISC-8 and RISC-14 are merged (main `9ac1056`), so `Country`, `User` and `COUNTRIES` (`src/lib/core/models`, `src/lib/core/mock/reference-data.ts`) and `Icon` (`#lib`) exist. `origin/main` is merged into `card/RISC-12` in this stage (docs only on the branch before, so no behaviour changes).

### Scope: the overlay UI (new fact against an answered question)

RISC-Q14 (answered by rajat.manik, defaults) put "the parts that need RISC-8, RISC-11 and RISC-12", the toast container and confirm dialog among them, in one last slice that starts after RISC-11 and RISC-12 are merged. That slice card does not exist yet. RISC-11's agreed plan needs both on screen: its AC4 shows the "Access restricted" toast and asks "Discard unsaved changes?". So RISC-11 waits on slice 4 and slice 4 waits on RISC-11: a loop. The two components need only this card's services and RISC-14's `Icon` (merged); the `appAutofocus` directive is a 5-line action. Adding them keeps the card at about 300 reference lines (limit 400). This is asked as item 2, default: **in this card**. If the person says no, AC4 below is dropped and the rest stands.

### Design

- **Toast** `src/lib/core/services/toast.svelte.ts`: `class ToastService` with `toasts = $state<Toast[]>([])` and `seq`, the same `show(kind, title, message?, timeoutMs = 4500)` (append, keep the newest five, `setTimeout(dismiss, timeoutMs)`), `success`, `error` (7000), `info`, `dismiss`; exported singleton `toast`. Types `Toast`, `ToastKind` kept.
- **Confirm** `src/lib/core/services/confirm.svelte.ts`: `class ConfirmService` with `pending = $state<{ options; settle } | null>(null)`; `ask(options): Promise<ConfirmResult>` first settles an open question `{ confirmed: false, comment: '' }`, then opens the new one; `resolve(confirmed, comment = '')` does nothing when none is open, else clears `pending` and settles. Singleton `confirm`. Types `ConfirmOptions`, `ConfirmResult` kept. Callers in feature cards write `const r = await confirm.ask(...)` where the old code wrote `.ask(...).pipe/subscribe`.
- **Reference data** `src/lib/core/services/reference-data.ts`: `createReferenceData(get: <T>(url: string) => Promise<T>)` returning `countries()`, `fx()`, `users()`, `countryName(code)`. Each list is a promise made on the first call (as rxjs only requested on first subscribe) and shared after (as `shareReplay(1)`); countries and FX race a 5 s timer, map inside the chain so a wrong shape or bad date falls back as `catchError` did; `users()` has no timeout or fallback and forgets a rejected promise so the next call requests again (rxjs 7 `shareReplay` resets on error). `FALLBACK_RATES` is a module constant (its `updatedAt` is load time). `countryName` reads the bundled `COUNTRIES` only. Exported singleton `referenceData = createReferenceData(fetchJson)`, where `fetchJson` throws the old error shape `{ status, error: { message } }` when the response is not ok; RISC-11 replaces `fetchJson` with its `api.get` in one line (its `/api/` mock back end and token). No `@angular` or `rxjs` import anywhere under `src/lib/core` (RISC-8's AC1 test checks this).
- **Overlay UI** (item 2): `src/lib/shared/components/ToastContainer.svelte` and `ConfirmDialog.svelte`, same markup, classes, roles and aria attributes as `overlay.components.ts`; icons `check`/`alert`/`info`/`alert` by kind via `Icon`; the comment box is `bind:value`, trimmed on OK, cleared after OK or Cancel only (as the Angular component kept it across a superseding `ask`); confirm disabled while a required comment is blank; backdrop click cancels, a click inside stops there. `src/lib/shared/actions/autofocus.ts` focuses on the next tick (`setTimeout 0`, as the directive). Transitions (`src/lib/shared/transitions.ts`): `fade` 150 ms in (`ease-out`) / 120 ms out (`ease-in`); `slideIn`, 24 px from the right, 200 ms in on `cubic-bezier(.2,.8,.2,1)` and 150 ms out (`ease-in`); one small bezier easing function gives each curve (finding 1). Both mounted once in `src/routes/+layout.svelte` after `{@render children()}`, as `app.component.ts` does. Exported from `#lib`.

### Proof design

- **Side-by-side in the pipeline.** The Assess record `docs/cards/RISC-12-sbs/old.jsonl` (392 inputs) becomes a golden file: Test design copies it and the two reference fixtures (`e2e/fixtures/countries.json`, `fx-latest-usd.json`) byte-identical into `src/testing/risc-12/`, ports `driver.ts` to a Vitest spec (server project) with a new adapter over the Svelte services, and compares record by record. The confirm part of the driver awaits a microtask before each record (a promise settles asynchronously); re-running the old side with that change must still give `old.jsonl` byte for byte (`cmp`), recorded as proof the harness change is neutral. 5 s timeouts run on Vitest fake timers.
- **Known differences** (item 3), both from `rxjs Subject` becoming a `Promise`, 2 of 392 records: `confirm.second-ask-replaces-first`, `aDone` false becomes true (the superseded question is settled, the old stream never completed); `confirm.resolve-before-subscribe`, `a` [] becomes `[{ confirmed: true, comment: '' }]` (a promise keeps its answer; the old Subject lost it). No caller in the reference listens late or waits for completion: all 11 `ask` callers subscribe at once and take the first value. Proposed: intended. Also intended, no record: rxjs streams become `$state` and promises (internal API); Angular animations become Svelte transitions with the same timings.
- **Component tests** (client project, Chromium) for AC4; a layout test that each overlay is mounted once.
- **Sensitivity**: in Build, break one rule per service (keep six toasts; no fallback sort; drop the 5 s timeout; no trim) and show the matching test fails.

### Criteria proposed (for the person; not agreed)

- AC1 Toast service: `toast` (`src/lib/core/services/toast.svelte.ts`) gives the reference's result on every toast input of the side-by-side record: ids from 1, the newest five kept, 4.5 s by default, 7 s for errors, a given timeout used as given, dismiss by id.
- AC2 Confirm service: `confirm.ask(options)` returns a promise of `{ confirmed, comment }` and exposes the open question's options to the dialog; on every confirm input of the record it gives the reference's result, except the two known differences listed in this file.
- AC3 Reference data: `referenceData.countries()`, `fx()`, `users()` and `countryName()` give the reference's result on every reference-data input of the record: sorted live lists, bundled fallbacks after an error, a wrong shape or 5 s, one shared request per list, `users` requested again after an error; the request function is a parameter.
- AC4 The toast list and confirm dialog are mounted once in the root layout and keep the reference's markup, classes, roles, labels and default texts ("Cancel", "Confirm"), the icon per toast kind, the required comment (confirm disabled while blank, trimmed, box focused) and backdrop cancel, with the same transition timings.
- AC5 The existing tests are unchanged and pass, the new tests pass, and check, e2e type check and build pass, in the pipeline on the card's last commit; no `@angular` or `rxjs` import is added.

Reference gates (`.prime/facts.md`): type checking: `npm run check` (svelte-check with `tsconfig.json` strict, and `tsc -p src/lib/core/tsconfig.json`), in AC5; unit and e2e runners: Vitest and Playwright as RISC-7 set them (`vite.config.ts`, `playwright.config.ts`), in AC5; bundle budgets (`angular.json`): not here, RISC-11's AC7 carries them (first card that ports pages, RISC-Q6); linting and coverage thresholds: none in the reference, none here. E2E: none of the reference's specs can pass on this card alone (Assess); feature cards carry that proof.

Consequence (proposed, item 4): contained. Toasts, a confirm dialog and public reference data in a new app; no data, security, money or other teams' code.

### Roadmap

1. Test design: golden file, fixtures and ported driver in `src/testing/risc-12/` (AC1 to AC3), component and layout specs (AC4), an acceptance check for AC5 (no `rxjs` or `@angular` import); draft pull request; pipeline red on the new tests.
2. Toast and confirm services (AC1, AC2).
3. Reference data with `fetchJson` (AC3).
4. Autofocus action, `slideIn`, `ToastContainer`, `ConfirmDialog`, layout mount, `#lib` exports (AC4).
5. Sensitivity checks, pipeline green on the last commit (AC5), card file.

### Decisions I took (SA-3)

- Promise rather than an rxjs-like stream for `confirm.ask`: idiomatic in Svelte 5, and the only differences are the two unobservable ones above.
- Class plus singleton for each service: the side-by-side needs a fresh service per input (ids start at 1), the app needs one.
- Golden file in the Vitest server project rather than the Node loader harness: the new `.svelte.ts` files need the Svelte compiler, which Vitest already runs, and the proof then runs in the pipeline.
- Merged `origin/main` into the branch in Plan, so the design names files that exist.

### Fresh reader

No specialist is listed in this run's brief, so no fresh reader was available: I re-read the design against the criteria in a later turn. Findings and how each is resolved:

1. Easing was missing: "same timings" alone would let Svelte's linear `fade` pass. Resolved: the one bezier easing function serves all four: fade in `ease-out` (0,0,.58,1) 150 ms, out `ease-in` (.42,0,1,1) 120 ms; slide in (.2,.8,.2,1) 200 ms, out `ease-in` 150 ms. AC4's "same transition timings" is read as duration and curve.
2. "All callers listen at once" checked: 11 `ask` calls in the reference (pending-changes guard 1, customer detail 2, system settings 1, user management 1, case detail 2, SAR editor 3, rule list 1); each subscribes in the same statement and uses the first value. The two known differences cannot be seen by a user.
3. Dialog switching from one question to another: Angular's `*ngIf ... as` keeps the view (no fade, no new autofocus, comment kept); Svelte `{#if}` truthy to truthy does the same. A component test pins it.
4. A timed-out request is not cancelled (the request function has no abort signal), unlike rxjs `timeout`, which unsubscribed. The late answer is ignored, so results match; no change.
5. Before RISC-11 wires `api.get`, `referenceData.users()` over plain `fetch` gets the static server's 404 and rejects. Nothing calls it before the feature cards, which come after RISC-11; noted for RISC-11.
6. RISC-8's AC1 test lists files only under `models`, `utils` and `mock`, so new files in `src/lib/core/services` do not break it, and its "no rxjs" scan covers them (AC5).

### Answer (RISC-Q23, sandeep.kumar, 2026-12-09, all defaults)

1. Criteria agreed as proposed, with the two confirm results above intended differences. Copied onto the card description: AC1 toast, AC2 confirm, AC3 reference data match the old services' recorded results; AC4 toast list and confirm dialog keep the old markup, texts and timings; AC5 existing tests unchanged, all tests, check and build pass in the pipeline. The fuller wording under "Criteria proposed" is how Test design reads each one.
2. Toast list and confirm dialog are built here (AC4 stands).
3. Consequence: contained; one verifier. Written on the card.

### Plan exit criteria

- Numbered criteria written by a person: held, RISC-Q23 answered by sandeep.kumar, on the card description.
- Design and roadmap committed on `card/RISC-12`: held, commit `f4e6446` and this one.
- A helper with fresh context read the design: **gap**. No specialist could be started in either Plan run (the brief lists none), so the six findings above come from my own re-read in a later turn, not a fresh reader. The person was told so in RISC-Q23 and agreed the plan; the blind review in Build is the first independent read.

### Checkpoint

- Done: Plan. Next step: Test design, roadmap step 1.

## Test design, the card lead, 2026-12-09

Roadmap step 1. Tests only; no service, component or layout code is committed.

### Acceptance tests, one or more per criterion

| Criterion | Test (name starts with the number) | Runs in |
|---|---|---|
| AC1 toast | `src/acceptance/risc-12/AC1-toast.spec.ts`: golden-file hashes, module exports, then one test per record, "AC1 toast.… gives the reference result" (347) | `npm run test:unit`, server project (Node) |
| AC2 confirm | `AC2-confirm.spec.ts`: the two agreed differences are as recorded in the golden file, `ask` returns a promise and exposes `pending.options`, one test per record (28), the two differences applied | server project |
| AC3 reference data | `AC3-reference-data.spec.ts`: `createReferenceData(get)` takes the request function and requests `/api/users` through it, shared `referenceData`, one test per record (17), 5 s on Vitest fake timers | server project |
| AC4 overlay UI | `AC4-overlays.svelte.spec.ts` (17): toast list markup, icon per kind (compared with `Icon`'s own paths), newest five, dismiss; dialog markup, roles, default and given labels, danger class, required comment (" *", focus, disabled while blank, trimmed), optional comment, cancel clears, backdrop cancels and an inside click does not, a replacing question keeps the dialog and the typed comment; animations of 200/150 ms (toast) and 150/120 ms (backdrop) on the elements; `transitions.ts` durations and curves sampled against a reference cubic-bezier; layout mounts each once; `#lib` exports both | `npm run test:unit`, client project (Chromium) |
| AC5 | `tests/acceptance/RISC-12-AC5-tests-unchanged.test.mjs` (3): every existing test file has its blob hash of `5ae4336` (38 files), the four card specs exist, no `@angular`/`rxjs` import under `src` nor dependency. The rest of AC5 is the pipeline on the last commit | "Acceptance checks" step |

The AC1 to AC3 specs share `scenarios.ts` (the Assess driver as a function), `adapter.ts` (moved from `docs/cards/RISC-12-sbs/`), `adapter-new.ts` and `golden.ts`. `old.jsonl`, `countries.json` and `fx-latest-usd.json` are byte copies, checked in AC1 by git blob hash (`94237d6…`, `aba3c56…`, `0b1b56f…`).

### Contract the tests set for Build (decisions, SA-3)

- Module paths as the design: `src/lib/core/services/toast.svelte.ts` (`ToastService` with `toasts`, singleton `toast`), `confirm.svelte.ts` (`ConfirmService` with `pending: { options } | null`, `ask` returning a Promise, singleton `confirm`), `reference-data.ts` (`createReferenceData(get)`, singleton `referenceData`); `src/lib/shared/components/ToastContainer.svelte`, `ConfirmDialog.svelte`.
- Transitions: `src/lib/shared/transitions.ts` exports four Svelte transition functions, `fadeIn`, `fadeOut`, `slideIn`, `slideOut` (the design named `fade`/`slideIn`; one function per direction lets each carry its own duration and curve). `css(t, u)` gives `opacity` and `translateX(<n>px)`.
- The port's modules are loaded with `import.meta.glob`, so while one is missing each test fails on its own with "… does not exist yet", and `npm run check` stays green. Without this, the pipeline would stop at "Check" and never show the new tests failing.
- Folder `src/acceptance/risc-12/`, not `src/testing/risc-12/` (Plan): the server project in `vite.config.ts` excludes `src/testing/**`, and changing the config was not needed.
- Class names are compared without Svelte's `svelte-xxxx` scoping classes; an extra class of the port's own would fail.
- Svelte drops leading whitespace in `<em> *</em>`; the reference renders "Reason *". The test asks for " *" (Build writes `<em>{' *'}</em>`).

### Harness change is neutral (Plan's proof)

The shared scenarios add a section filter, a microtask `flush()` before each confirm record and a `settle()` hook around each reference-data await. Old side re-run through them (`node --import sbs/register.mjs sbs/driver.ts risc-lab sbs/old-testdesign.jsonl`, risc-lab clean at `cba2465`): 392 records, `cmp` with `old.jsonl`: identical. Log `.prime/tmp/RISC-12/sbs/old-testdesign.log`.

### The tests can pass, and fail now

- Before commit, a throwaway spike of the three services and the two components (kept in `.prime/tmp/RISC-12/spike/`, never committed) passed all of them: AC1 to AC3 401 of 401, AC4 17 of 17 (logs `td-spike-services.log`, `td-spike-ui.log`). The spike found two test faults, fixed before commit: animations are polled (Svelte starts with a zero-length delay animation), and the " *" whitespace above.
- Without the port (this commit), local: acceptance checks 38 of 38 pass (`td-acceptance.log`); `npm run check` 0 errors (`td-check.log`); `npm run test:unit` 415 failed, 377 passed: the 4 new files fail (AC1 349 of 350, AC2 30 of 31, AC3 19 of 20, AC4 17 of 17; the passing ones check the golden file), every existing file passes (24) (`td-unit.log`). Failure reason in each: "… does not exist yet".

### Test design exit criteria

- Every criterion has an acceptance test whose name starts with its number: held, table above.
- Tests committed before any build, draft pull request linked: see the commit and pull request on the card.
- Pipeline on that commit shows the new tests failing: see "Pipeline" below.

### Pipeline

- Tests commit `4e8558d`, draft pull request https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/6, run https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48319723572 (head `4e8558d`): failure, as expected. Acceptance checks 38 of 38, Check, Type check e2e, Build and Build output pass; Unit tests: 4 files failed (the four RISC-12 specs), 24 passed; 415 tests failed, 377 passed, the same as local. E2E skipped because the step before failed. Log `.prime/tmp/RISC-12/td-pipeline-48319723572.log`.
- Exit criteria: all three held. This docs-only commit follows; its run will show the same.

### Checkpoint

- Done: Test design. Next: Build, roadmap steps 2 to 5, against the contract above; the tests stay unchanged. The spike in `.prime/tmp/RISC-12/spike/` shows one shape that passes; Build writes its own, with the design's comments and types.

## Build, the card lead, 2026-12-09

Roadmap steps 2 to 5, against the Test design contract. Build commit `596db32`; no test file changed since the tests commit `4e8558d` (`git diff --name-only 4e8558d 596db32`: the nine source files below and this file only).

### What was built

- `src/lib/core/services/toast.svelte.ts`: `ToastService` (`toasts` as `$state`), singleton `toast`; types `Toast`, `ToastKind`.
- `src/lib/core/services/confirm.svelte.ts`: `ConfirmService` (`pending` as `$state`, `ask` returns a Promise), singleton `confirm`; types `ConfirmOptions`, `ConfirmResult`.
- `src/lib/core/services/reference-data.ts`: `createReferenceData(get)`, `fetchJson` (fails with `{ status, error: { message } }`), singleton `referenceData`; the three URLs exported as constants; the 5 s timer is cleared when the request settles.
- `src/lib/shared/transitions.ts` (`cubicBezier`, `fadeIn`, `fadeOut`, `slideIn`, `slideOut`), `src/lib/shared/actions/autofocus.ts`, `src/lib/shared/components/ToastContainer.svelte`, `ConfirmDialog.svelte`; both exported from `#lib` and mounted once after the page in `src/routes/+layout.svelte`.
- No `@angular` or `rxjs` import (AC5 check passes).

The Test design spike was read for shape only; the committed code is typed against the models and carries the design's comments.

### Evidence per criterion (commit `596db32`)

| Criterion | Tests | Local | Pipeline run 48321703283 |
|---|---|---|---|
| AC1 toast | `AC1-toast.spec.ts` (350) | pass | pass |
| AC2 confirm | `AC2-confirm.spec.ts` (31, the two agreed differences applied) | pass | pass |
| AC3 reference data | `AC3-reference-data.spec.ts` (20) | pass | pass |
| AC4 overlay UI | `AC4-overlays.svelte.spec.ts` (17, Chromium) | pass | pass |
| AC5 | `RISC-12-AC5-tests-unchanged.test.mjs` (3) plus every pipeline step | acceptance 38/38, check 0 errors 0 warnings, e2e type check, build, build output 1/1, unit 792/792 in 28 files | all steps success: acceptance 38/38, check, type check e2e, build, build output 1/1, unit 792/792, e2e 15/15 |

Pipeline: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48321703283 (head `596db32`, success). Logs: `.prime/tmp/RISC-12/build-*.log`, `build-pipeline-48321703283.log`. Local e2e not run (as in Assess); the pipeline ran it. The final docs commit has its own run, linked in the done comment.

Side-by-side: the AC1 to AC3 specs are the side-by-side, the new services against the old services' 392 recorded results: 390 identical, 2 the agreed differences (RISC-Q23).

### Sensitivity check (`bin/prime-sensitivity`, copies under `.prime/tmp/RISC-12/sens/`)

Records in `docs/cards/RISC-12-sensitivity/` (the test command links `node_modules` from an installed worktree, here `../../work/node_modules`; adjust the path to rerun).

| Fault put in | Test that must fail | Verdict |
|---|---|---|
| keep six toasts, not five | AC1 toast.stack.6 | KILLED |
| bundled country fallback not sorted | AC3 ref.countries.http-500 | KILLED |
| no 5 s timeout | AC3 ref.countries.never | KILLED |
| comment not trimmed on OK | AC4 a required comment | KILLED |
| a new question does not answer the open one | AC2 confirm.second-ask-replaces-first | KILLED |

5 of 5 caught; each baseline passed on the unmodified copy. No mutation-testing tool in this project.

### Decisions I took (SA-3)

- The 5 s timer is cleared once the request settles (the spike left it running); no record can see it, and it avoids a stray timer per list.
- The dialog's inner `alertdialog` gets no `tabindex` (the spike added one); the reference has none, and Svelte's a11y warnings are silenced with `svelte-ignore` for the two click handlers the reference has.
- `fetchJson` maps a network failure to `{ status: 0, ... }`, as Angular's HttpErrorResponse did.

### Build exit criteria

- Pipeline on the latest commit passes, acceptance tests unchanged: held on `596db32`; the docs-only commit after it is checked before the move.
- Pull request ready for review: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/6, marked ready in this stage.

### Checkpoint

- Done: Build. Next: blind review, then Verify.
