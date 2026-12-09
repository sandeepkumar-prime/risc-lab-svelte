# RISC-8: Core models and utils

Port the reference's `src/app/core/models`, `core/utils` and `core/mock` to the new app, keeping their behaviour and tests. Slice of RISC-1. Branch `card/RISC-8`.

## Assess, the card lead, 2026-12-09

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte`. On `main` (`1f38791`) it still holds only `README.md`; the SvelteKit app, its test runner (Vitest) and its pipeline come with RISC-7 (now in Plan, criteria agreed).
- The application's own test command, once RISC-7 lands: `npm run test:unit` (Vitest, run once), with `npm run check` for types. Agreed in RISC-7's criteria AC3 and AC4.
- Reference (read only): `risc-lab` at `cba2465`, cloned fresh to `.prime/tmp/RISC-8/risc-lab`.

### Baseline (before the change)

- Target: **0 of 0** tests pass: no test command exists on `main` at `1f38791` (it arrives with RISC-7).
- Reference: the folders in scope carry **182 of the reference's 200 unit specs** (10 spec files), all passing at `cba2465` on Node 18: 200/200 in RISC-6's re-run (`.prime/tmp/RISC-6/final/rerun-unit.log`, "TOTAL: 200 SUCCESS"; also in `.prime/facts.md`).

| Spec file | Specs |
|---|---|
| utils/fuzzy-match.spec.ts | 13 |
| utils/risk-scoring.spec.ts | 22 |
| utils/rule-engine.spec.ts | 17 |
| utils/workflow-prng.spec.ts | 13 |
| mock/seed.spec.ts | 14 |
| mock/mock-db.service.spec.ts | 6 |
| mock/mock-api.auth-dashboard.spec.ts | 18 |
| mock/mock-api.alerts-cases.spec.ts | 32 |
| mock/mock-api.customers.spec.ts | 17 |
| mock/mock-api.compliance.spec.ts | 30 |
| **Total** | **182** |

### Change map

| Reference file | Lines | Angular ties | Target |
|---|---|---|---|
| core/models/index.ts | 388 | none (types only) | `src/lib/core/models/index.ts`, unchanged |
| core/utils/{fuzzy-match,prng,risk-scoring,rule-engine,workflow}.ts | 380 | none | `src/lib/core/utils/`, unchanged |
| core/mock/{seed,reference-data}.ts | 682 | none | `src/lib/core/mock/`, unchanged |
| core/mock/mock-db.service.ts | 93 | `@Injectable` (2 lines) | `src/lib/core/mock/`, decorator removed |
| core/mock/mock-api.ts | 880 | `HttpParams` as the query type (`.get()` only) | `src/lib/core/mock/`, `URLSearchParams` (same `.get()`) |
| core/mock/fake-backend.interceptor.ts | 48 | Angular HTTP interceptor, rxjs | **not this card**: it is the HTTP layer; belongs with RISC-10 (guards and interceptors) |
| testing/api-harness.ts (test helper) | 89 | `HttpParams` | `src/testing/api-harness.ts`, `URLSearchParams`, import paths |
| the 10 spec files above | 1,321 | none (Jasmine `describe/it/expect`, `toBeCloseTo`) | beside their sources, **byte-identical** |

Entry points: `buildSeed()` (seed.ts), `MockDbService` and `MockApi.handle()` (the mock back end), and the pure functions in utils. Test command: `npm run test:unit`. Hand-written change: about 15 lines; the rest is a copy.

### Feasibility trial (scratch, not on the branch)

`.prime/tmp/RISC-8/trial`: the three folders and the harness copied from the reference, the three edits above applied, the interceptor left out; Vitest 5.1.2 with `globals: true` and jsdom, TypeScript 6.0.3 with the reference's strict flags, Node 24.22.3.

- `vitest --run`: **182 of 182 passed**, every spec file unchanged (`.prime/tmp/RISC-8/trial-unit.json`).
- `tsc --noEmit` with `strict`, noImplicitOverride, noPropertyAccessFromIndexSignature, noImplicitReturns, noFallthroughCasesInSwitch: no errors (`trial-tsc.log`).
- `git diff --no-index` of the trial against the reference: models and utils identical; mock: 4 lines in, 7 out, plus the interceptor removed.

### Side-by-side (first draft)

The old and new code are the same source apart from the edits above, and the 182 reference specs are the behaviour record. The environment axis was swept with the trial: **182 of 182** under TZ=Pacific/Kiritimati with locale ar_EG (non-Latin digits) and under TZ=America/Los_Angeles with hi_IN (`trial-unit-kiritimati-ar.json`, `trial-unit-la-hi.json`). The code formats numbers and dates with explicit `en-US`, so the host locale does not reach it.

Known-differences draft (for Plan):
1. The query object is `URLSearchParams` instead of Angular's `HttpParams`. Same `.get()` (first value or null). Source: the change. Reach: API only (the mock back end's callers). Direction: different, no observable change for the inputs the specs and the app use. Proposed category: intended.
2. `MockDbService` is a plain class, not an Angular root-injected service; one instance per app must be arranged by the caller (RISC-9). Reach: API only. Proposed category: intended.

### Slice (INVEST)

- Independent: needs RISC-7's scaffold (test runner) on `main` first; otherwise stands alone. No other card needs to land.
- Negotiable: where the files go and how the specs run are open.
- Valuable: the mock back end and domain logic every page needs, with 182 of 200 reference specs passing on the new app.
- Estimable: done = the specs pass unchanged; the trial already showed it.
- Small: **over the 400-line limit by volume** (about 2,400 lines of source copied), but the hand-written change is about 15 lines, readable as a diff against the reference. No split by file meets the limit either (mock-api.ts alone is 880 lines), and a split would add a full review and verify pass to a programme due 2026-12-18 (risk RISC-2). Proposed: keep one slice; the person decides at Plan.
- Testable: by the 182 reference specs, unchanged, and the type check.

### Decisions I took (SA-3)

- Place the code under `src/lib/core/` (SvelteKit's `$lib`), the harness at `src/testing/`, so the specs' relative imports stay byte-identical.
- Run the specs that use the DOM (`mock-db.service.spec.ts` needs `localStorage` and `window`) in a browser-like environment; Plan settles whether that is RISC-7's Chromium project or jsdom.
- Wait for RISC-7 to merge, then base this branch on `main`, rather than stacking on `card/RISC-7`.

### Decisions a person will need (Plan)

1. Criteria.
2. Keep as one slice, and move `fake-backend.interceptor.ts` to RISC-10.
3. Consequence mark.

### Gaps

- No target test command or pipeline on `main` yet: the baseline is 0 of 0 and the pipeline arrives with RISC-7. Test design cannot run until RISC-7 is merged.
- The reference's 182 specs were not re-run by this card on Node 18; the count rests on RISC-6's re-run log at the same commit `cba2465`.

## Checkpoint, the card lead, 2026-12-09

- Where: Assess done; the card waits in Ready to plan because Plan is full (limit 1, held by RISC-7). The relay refused the move into Plan.
- Next step: when Plan has room, claim, move to Plan, write the design and ask one question (the three items under "Decisions a person will need").
- Draft criteria for that question (a person's to agree; not criteria until then):
  - AC1 `src/lib/core/models`, `src/lib/core/utils` and `src/lib/core/mock` hold the reference's files from `cba2465`; `git diff --no-index` against the reference shows only the framework edits (no `@angular` or `rxjs` import remains), and `fake-backend.interceptor.ts` is left to the guards and interceptors card.
  - AC2 The reference's 10 spec files for these folders are in the app unchanged (byte-identical), and `npm run test:unit` passes them with the existing tests unchanged.
  - AC3 `npm run check` passes with the strict flags agreed in RISC-7.
  - AC4 The same specs pass with the time zone and locale changed (a second run under a UTC+14 zone and a non-Latin-digit locale), in the pipeline.
- Draft design: copy the folders, apply the three edits, port `api-harness.ts`; run DOM specs in a browser-like environment (choose between RISC-7's Chromium project and jsdom at Plan, by which RISC-7 ships). Roadmap: 1 tests (copy specs, harness, pipeline env run) and draft pull request; 2 copy sources; 3 edits; 4 run all commands and the pipeline; 5 ready.
- Proposed consequence: contained (code that only the app's own mock back end uses; no data, security, money or other teams' code).
- Trial and logs: `.prime/tmp/RISC-8/trial*`.

## Plan, the card lead, 2026-12-09

Branch `card/RISC-8` now has `main` merged in (RISC-7's scaffold, Vitest with `client` Chromium and `server` Node projects, `tsconfig.json` strict flags, `.github/workflows/ci.yml`). `fake-backend.interceptor.ts` is already settled: a person merged RISC-10 into the Auth card, and RISC-11's design takes it (row "core/mock/fake-backend.interceptor.ts", and it uses this card's `MockApi`). So it is not asked again.

### What RISC-11 needs from this card (interface)

`src/lib/core/models` (types, `ROLE_LABEL`), `src/lib/core/mock/mock-api.ts` (`MockApi.handle()` with a `URLSearchParams` query), `MockDbService` (plain class), `DEMO_PASSWORD` from `seed.ts`. Paths and names as in the reference, under `$lib/core/`.

### Design

1. Copy `core/models`, `core/utils`, `core/mock` (without the interceptor) from risc-lab `cba2465` to `src/lib/core/`, and `src/testing/api-harness.ts` to `src/testing/`. Same relative layout, so every spec's relative import is unchanged.
2. Framework edits only (about 15 lines): remove `@Injectable` and its import from `mock-db.service.ts`; `HttpParams` to `URLSearchParams` in `mock-api.ts` and `api-harness.ts` (same `.get()`: first value or null); the harness's imports from `../app/core/...` to `../lib/core/...`.
3. Test runner: one new Vitest project `reference` in `vite.config.ts`, Chromium (as the reference's Karma ran in Chrome), `globals: true` (the specs use Jasmine-style globals with no imports), include `src/lib/core/**/*.spec.ts`; the `server` project excludes that path. Chromium, not jsdom: no new dependency, real `localStorage` and `pagehide` for `mock-db.service.spec.ts`, and `api-harness` uses `MockDbService` too. Not shuffled (Vitest default, as `karma.conf.js` random order off).
4. Types: `src/testing/vitest-globals.d.ts` with `/// <reference types="vitest/globals" />`, so `npm run check` knows the globals without a `types` list in `tsconfig.json` (a `types` list would drop `@types/node`).
5. Environment run (AC4): a second Chromium instance of the `reference` project with `timezoneId: 'Pacific/Kiritimati'` and `locale: 'ar-EG'`; if the provider does not pass those context options, a CI step runs the `reference` project with `TZ=Pacific/Kiritimati` and `LANG=ar_EG.UTF-8`. Test design picks one and records why (SA-3).

### Roadmap

1. Test design: merge `main`; copy the 10 spec files byte-identical and the harness; add the `reference` project, the globals types and the environment run; acceptance tests `tests/acceptance/AC1-core-files.test.mjs` and on (one per criterion) (byte-identical check against a pinned hash list, no `@angular`/`rxjs` import, interceptor absent); draft pull request; pipeline red.
2. Copy models and utils (no edits).
3. Copy mock (without the interceptor) and apply the two edits.
4. Run `npm run check`, `npm run test:unit`, the acceptance tests and the pipeline; fix only source, never a spec (SA-2).
5. Ready for review.

### Decisions I took (SA-3)

- Chromium project rather than jsdom (reason above). Spec file names keep `.spec.ts`, so the `server` project would also match them: excluded there by path.
- Byte-identity is proven by SHA-256 of each spec against the reference at `cba2465`, recorded in the acceptance test, not by reading.
- Reference gates (`.prime/facts.md`): unit runner and order, AC2; type checking with the strict flags (`tsconfig.json`), AC3; e2e, not applicable (no page in this card); bundle budgets (`angular.json`), not carried by this card since no page imports the code yet, left to the cards that do; lint and coverage, none in the reference.

### Risks for Build

- `expect.requireAssertions: true` (RISC-7's config) fails any reference spec with no assertion. The trial ran without it. If one fails, the `reference` project sets `requireAssertions: false` for itself only, recorded; the specs stay unchanged.
- Bundle size: `seed.ts` and `mock-api.ts` (about 1,500 lines) reach the bundle once RISC-11 imports them; the budget is checked there.

### Fresh reader

No specialist is listed in this run's brief, so no fresh reader was available; I re-read the design against the criteria in a later turn. Findings and how each is resolved:

1. AC1 allows "only the framework edits listed in this file", but `api-harness.ts` also needs its imports changed from `../app/core/...` to `../lib/core/...`. Resolved: those import-path lines are part of edit 2's list; the AC1 test allows exactly them.
2. The acceptance test names must start with their number, and RISC-7's `AC1-project.test.mjs` etc. already sit in `tests/acceptance/` (CI's glob does not recurse). Resolved: name them `AC1-core-files.test.mjs` ... `AC5-...`, distinct from RISC-7's names, each opening with a comment naming RISC-8.
3. Every criterion maps to a roadmap step and a check: AC1 diff and import scan (acceptance test), AC2 hash list plus `npm run test:unit`, AC3 `npm run check`, AC4 the environment run, AC5 the pipeline. No criterion depends on an open answer, and none counts tests.
4. Build cannot be proved until Test design has the pipeline red on the new specs; RISC-7 is merged, so nothing outside the card blocks it.

### Question asked (criteria, slice, consequence)

Proposed criteria (a person's to agree; copied to the card's description from the answer):
- AC1 `src/lib/core/models`, `src/lib/core/utils` and `src/lib/core/mock` hold the reference's files from risc-lab `cba2465`, except `fake-backend.interceptor.ts` (with the Auth card); a diff against the reference shows only the framework edits listed in this file, and no `@angular` or `rxjs` import remains under `src/lib/core` or `src/testing`.
- AC2 The reference's 10 spec files for these folders are in the app byte-identical, `npm run test:unit` runs them in file order and they pass, and the existing tests are unchanged and pass.
- AC3 `npm run check` passes with the strict flags in `tsconfig.json`, covering the ported code and specs.
- AC4 The same specs also pass with the time zone Pacific/Kiritimati (UTC+14) and the locale ar-EG, in the pipeline.
- AC5 The pipeline passes on the pull request.
- Not carried: bundle budgets (no page imports the code yet); lint and coverage (none in the reference).

Known differences, proposed intended: (1) the query object is `URLSearchParams`, not `HttpParams`; (2) `MockDbService` is a plain class, one instance arranged by its caller.
Slice: keep one slice (over the line limit by copied volume only; the hand-written change is about 15 lines).
Consequence (proposed): contained (only the app's own mock back end and domain helpers; no real data, security, money or other teams' code).

### Answer and close of Plan, the card lead, 2026-12-09

- RISC-Q16 answered by sandeep.kumar (defaults accepted, 09:48): criteria AC1 to AC5 above, one slice, the two intended differences. Criteria copied onto the card's description word for word.
- "The framework edits listed in this file" (AC1) are Design step 2: `@Injectable` and its import removed from `mock-db.service.ts`; `HttpParams` to `URLSearchParams` in `mock-api.ts` and `src/testing/api-harness.ts`; the harness's import paths `../app/core/...` to `../lib/core/...`.
- Fresh reader: no specialist was listed in this run's brief either, so the design's check is the writer's own re-read in a later turn ("Fresh reader" above); its four findings are resolved. Gap recorded: no reader with fresh context.

Consequence: contained (only the app's own mock back end and domain helpers; no real data, security, money or other teams' code)

## Test design, the card lead, 2026-12-09

Tests committed on their own in `c6025aa`, before any source is ported. Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/3 (linked on the card).

### Test per criterion

| Criterion | Acceptance test | Also observed |
|---|---|---|
| AC1 | `tests/acceptance/AC1-core-files.test.mjs`: the core folders hold exactly the 20 expected files; each ported source's SHA-256 equals the reference plus the listed edits; interceptor absent; no `@angular`/`rxjs` import under `src/lib/core` or `src/testing` | |
| AC2 | `tests/acceptance/AC2-reference-specs.test.mjs`: the 10 spec files' SHA-256 equal the reference's; `test:unit` runs every project; a `reference` project (Chromium, globals, `src/lib/core/**/*.spec.ts`); not shuffled; the Node project excludes the core specs | the pipeline's "Unit tests" step passes the 10 files |
| AC3 | `tests/acceptance/AC3-core-type-check.test.mjs`: strict flags, `src` included, no `types` list; `src/testing/vitest-globals.d.ts` | the pipeline's "Check" step |
| AC4 | `tests/acceptance/AC4-time-zone-locale.test.mjs` (a `reference-utc14` project with `timezoneId: 'Pacific/Kiritimati'`, `locale: 'ar-EG'`, the same specs) and the browser probe `src/testing/AC4-environment.spec.ts` (zone, UTC offset -840 min, `navigator.language`, non-Latin digits) | the pipeline's "Unit tests" step |
| AC5 | `tests/acceptance/AC5-core-pipeline.test.mjs`: the pipeline runs on pull requests with acceptance checks, check and unit tests | the pull request's `ci` check on the last commit |

Expected hashes come from `.prime/tmp/RISC-8/hashes.mjs`, which applies exactly the listed edits to risc-lab `cba2465` and refuses an edit that does not apply; its output equals the Assess trial's port byte for byte (`git diff --no-index` empty).

### Red on the test commit

- Pipeline on `c6025aa`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48275838644, failure at "Acceptance checks": 29 of 31 pass, the two AC1 checks fail (sources not ported). The pipeline stops at the first failing step, so the later steps did not run there.
- Local `npm run test:unit` on `c6025aa` (`.prime/tmp/RISC-8/td-unit.log`): all 20 core spec files (10 per project) fail to load, since `../models` and `../lib/core/mock/mock-api` do not exist yet; 4 tests in 3 other files pass.

### Decisions I took (SA-3)

- AC4 by Playwright context options (`timezoneId`, `locale`) in a second browser project, not `TZ`/`LANG` in CI: the specs run in the browser, where the Node process's `TZ` does not reach, and `@vitest/browser-playwright` takes `contextOptions` (its `index.d.ts`). A probe spec proves the context really has them.
- The Node `server` project now also excludes `src/lib/core/**` and `src/testing/**`; RISC-7's tests and their config checks are unchanged.
- `api-harness.ts` is a test helper, so it is committed with the tests, its three edits included.

### Sensitivity check Build must run

The specs pass after the port, so Build proves they notice a break: in a scratch copy, remove the clamp in `risk-scoring.ts` (or another guard a spec names) and run the `reference` project; at least one spec in `risk-scoring.spec.ts` must fail. Also edit one byte of a spec file: AC2's hash check must fail. Use `bin/prime-sensitivity`; output beside the card file.

## Build, the card lead, 2026-12-09

Commits: `cedce6e` models and utils, unchanged; `6797df2` mock back end without the interceptor, with the two listed edits (made by `docs/cards/RISC-8/hashes.mjs`, which applies exactly the listed edits to risc-lab `cba2465`); `a9ddc1c` `verbatimModuleSyntax: false` in `tsconfig.json`. Acceptance tests and the 10 specs are unchanged since `c6025aa`, and RISC-7's tests unchanged since `main` (`git diff --stat` empty for both).

### What the build found

SvelteKit's generated tsconfig turns on `verbatimModuleSyntax`. The reference imports types without `import type` (Angular allowed it), in specs too, so the specs failed to load (`SyntaxError: ... does not provide an export named 'CustomerType'`) and `svelte-check` reported 96 errors. The specs cannot change (SA-2) and AC1 allows no other source edit, so I turned the option off in `tsconfig.json` (SA-3), with a comment. Cost: for `.svelte` files the checker no longer insists on `import type` (raised on the card as a risk).

### Evidence per criterion (pipeline run 48276333560 on `a9ddc1c`, success)

| Criterion | Result |
|---|---|
| AC1 | "Acceptance checks": 31 of 31 pass, the four AC1 checks included |
| AC2 | AC2 checks pass; "Unit tests": 23 files, 368 of 368 pass: the 10 reference files in `reference` (182) and in `reference-utc14` (182), RISC-7's 2, the AC4 probe's 2. `expect.requireAssertions` holds for every reference spec |
| AC3 | "Check": `svelte-check found 0 errors and 0 warnings`; AC3 checks pass |
| AC4 | `reference-utc14 (chromium)` runs all 10 files and the probe, which asserts zone Pacific/Kiritimati, offset -840 min, `navigator.language` ar-EG |
| AC5 | The `ci` check passes on the pull request (build, build-output test and 3 e2e tests too) |

Local run on the same commit: `.prime/tmp/RISC-8/b-unit.json` (368/368), `b-check.log` (0 errors), `b-acceptance.log` (31/31).

### Sensitivity (all KILLED; records in `docs/cards/RISC-8/`)

- `sens-risk-scoring.json`: removing the sanctions floor in `risk-scoring.ts` fails "floors the score at 82 (critical) for a sanctions hit".
- `sens-spec-hash.json`: one added space in `risk-scoring.spec.ts` fails AC2's byte-identity check.
- `sens-env-probe.json`: dropping the time zone and locale from `reference-utc14` fails the AC4 probe.
- Mutation testing: none in this project; not run.

### Final commit

The final commit is the one that adds this section (docs only). Its pipeline run and a local rerun of the acceptance checks on it are linked in the Build done comment; the pull request is marked ready after that run passes.

### Gaps

- No reader with fresh context at Plan (no specialist in the brief).
- Bundle budgets not carried (agreed): checked when a page first imports this code (RISC-11).

## Build again, after the review, the card lead, 2026-12-09

Finding 1 (blind reviewer, send-back): `verbatimModuleSyntax: false` in the root `tsconfig.json` loosened SvelteKit's guard for the whole app and made `svelte-kit sync` print `tsconfig_invalid`. Fixed as the reviewer proposed, scoped to the reference code:

- Root `tsconfig.json`: the override is gone, so SvelteKit's `verbatimModuleSyntax: true` holds for every other file; it excludes `src/lib/core` and `src/testing`.
- `src/lib/core/tsconfig.json` (extends the root, so the same strict flags) turns the option off and includes `src/lib/core` and `src/testing`; `src/testing/tsconfig.json` extends it. Vite's transform reads the nearest `tsconfig.json`, so only those two folders compile without it. The file sits beside the three folders, not in them, so AC1's file list is unchanged.
- `npm run check` = `svelte-kit sync && svelte-check --tsconfig ./tsconfig.json && tsc -p src/lib/core/tsconfig.json --noEmit`: the second step checks the 22 core and testing files (`.prime/tmp/RISC-8/r-tsc-files.log`).

Acceptance tests and the 10 specs unchanged (`git diff c6025aa -- tests src/lib/core/**/*.spec.ts` empty).

Local evidence on the fix: `npm run check` 0 errors and no `tsconfig_invalid` (`r-check.log`); `test:unit` 368 of 368 in 23 files (`r-unit.json`); acceptance 33 of 33 (`r-acceptance.log`). Sensitivity: `docs/cards/RISC-8/sens-core-type-check.json`, KILLED: a type error put into `risk-scoring.ts` fails `npm run check` at the `tsc` step, so the core code is still type-checked though the root excludes it.

Left for RISC-11 (not tested here, since no page imports core yet): when a `.svelte` file imports core code, `svelte-check` on the root config may also see the core files it pulls in, under `verbatimModuleSyntax: true`; if it reports them, that card decides how.

## Verify, two verifiers, Verify, 2026-12-09

Combined verdict: ACCEPT. Both verdict files are copied below. Source: `.prime/tmp/RISC-8/verifier-1/verdict.md` and `verifier-2/verdict.md` (programme folder).

### Tess (opus): ACCEPT
Every criterion holds. CI passes on head 2a98856, and red run 48275838644 failed. The ten specs pass under UTC and UTC+14/ar-EG. Diffs against the reference show only the two accepted differences. The side-by-side sweep found 0 mismatches over 52,174 calls in each of three zones. Six mutants were all killed. No Note line was in the brief.

| AC | Test | Run | Result |
|---|---|---|---|
| AC1 | tests/acceptance/AC1-core-files.test.mjs (4); diff -rq vs reference: only mock-api.ts and mock-db.service.ts differ | 48279574711 on 2a98856 | pass |
| AC2 | AC2-reference-specs.test.mjs; 10 specs, 182 pass; no existing test modified | same | pass |
| AC3 | AC3-core-type-check.test.mjs; npm run check 0 errors | same | pass |
| AC4 | Vitest project reference-utc14 plus AC4-environment.spec.ts | same | pass |
| AC5 | gh pr checks 3 | 48279574711 | pass |

Red run: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48275838644 (c6025aa, AC1 failed; 2 of 31 acceptance tests). Run 48275975674 on a5c0808 also failed.
Side-by-side: 52,174 calls, 0 mismatches in each of UTC, Pacific/Kiritimati, America/Los_Angeles. Mutants killed: undo the change (red run), re-add Angular import (2 failures), drop timezone/locale (2), scoreToLevel boundary (96), pageSize clamp (1; sweep found 240 mismatches), strict-index error (npm run check fails).
Minor gap: acceptance test names carry criterion numbers but not the card key, so RISC-12 and RISC-8 share names in one runner.

### Scully (sonnet): ACCEPT
Pipeline green on head 2a98856 (red runs earlier on a5c0808 and c6025aa). Fresh clone: 31 acceptance and 368 unit tests pass, also under Pacific/Kiritimati and ar-EG. npm run check clean. Only the two accepted mock files differ from the reference. A PRNG mutant failed 106 tests.
Limits: source-blind, so the two differing mock files were not read; the Angular reference unit suite was not rerun.

### Outcome
Both accept: every criterion holds. Card moved to Offered, accept question asked.
