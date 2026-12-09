# RISC-7: Scaffold risc-lab-svelte (SvelteKit 3, Svelte 5, Node 24)

Slice of RISC-1. Branch `card/RISC-7`.

## Assess, the card lead, 2026-12-08

### Where the application sits

- Application folder: the repository root of `risc-lab-svelte` (it holds `README.md` only; no `package.json`, no source, no CI).
- The reference (read only) is `risc-lab` (Angular 15); its gates are already in the programme's `.prime/facts.md` ("Reference gates"), written by RISC-6. Not repeated here.

### Baseline (before the change)

- Test command: none exists yet. This card creates it.
- Tests passing before the change: **0 of 0** (no tests, no build, no pipeline). Checked at `1f38791` on `card/RISC-7`.
- Toolchain on this machine: Node v24.22.3.

### Change map

The change lands entirely in new files at the repository root:

- `package.json`, `package-lock.json`, `.nvmrc` (24), `.npmrc` (`engine-strict=true`)
- `svelte.config.js`, `vite.config.ts`, `tsconfig.json`, `playwright.config.ts`
- `src/app.html`, `src/app.d.ts`, `src/routes/+layout.ts`, `src/routes/+page.svelte`, `src/lib/`
- a first unit test (Vitest) and a first e2e test (Playwright)
- `.github/workflows/ci.yml` (install, check, build, unit, e2e)
- `README.md` (commands section)

Entry points: `src/routes/+page.svelte` (the app), `vite.config.ts` (unit and component tests), `playwright.config.ts` (e2e).
Planned commands (to confirm in Plan): `npm ci`, `npm run build`, `npm run check`, `npm run test:unit -- --run`, `npm run test:e2e`.

### Versions checked on npm (2026-12-08)

| Package | Latest | Note |
|---|---|---|
| @sveltejs/kit | 3.5.2 | engines `node >=22.17`; peers vite ^8, svelte ^5.57.1, typescript ^6 or ^7.1 |
| svelte | 5.60.2 | |
| sv (CLI) | 1.7.1 | |
| vitest | 5.1.2 | |
| @playwright/test | 1.65.2 | the reference pins 1.48.2 |

### Feasibility trial (scratch, not on the branch)

`sv create --template minimal --types ts --add vitest="usages:unit,component" playwright="demo:no" sveltekit-adapter="adapter:static" --install npm` in `.prime/tmp/RISC-7/trial` on Node 24:

- Install resolved: kit ^3.2.0, svelte ^5.57.3, vite ^8.3.8, vitest ^5.1.0, typescript ^6.0.3, Playwright ^1.65.1.
- `npm run build` failed as expected with adapter-static and no `prerender`/`fallback`: an adapter choice for Plan, not a toolchain fault.
- `npm run test:unit -- --run`: the server-side unit test passed (1 of 1); the browser (component) project needs `npx playwright install chromium` first. Trap for the pipeline and for facts.
- Logs: `.prime/tmp/RISC-7/trial-*.log`.

### Change readiness

`prime:change-readiness --intent` verdict: **proceed with review**. Reasons: no codebase assessment for the target and no CI gate yet (the card adds the gate). Card: `.prime/tmp/RISC-7/readiness/changes/`. My judgement: a new app in an empty repository breaks nothing; the real risk is new majors (SvelteKit 3, Vite 8, TypeScript 6) against reference specs written for TypeScript 4.9 and Playwright 1.48.

### Side-by-side

Not applicable: the card keeps no behaviour (there is no old behaviour in the target, and the scaffold renders none of the reference's pages). Side-by-side starts with the first card that ports a page.

### Slice

One slice (INVEST): independent of other slices, small (config plus a placeholder page, well under 400 lines of hand-written change, excluding the lockfile), testable, and a person can try it: `npm ci && npm run dev` shows the page, and the pipeline runs green on the pull request. No split proposed.

### Decisions for Plan (each with my proposed default)

1. Adapter: **adapter-static with `fallback: 'index.html'` (single-page app, like the Angular build)**; or adapter-node. Static keeps the deploy shape of the reference.
2. Unit test runner: **Vitest 5 with a server project and a browser (component) project in Playwright Chromium**; the reference's Jasmine specs are ported later card by card, using Vitest's `describe/it/expect` (Jasmine-only matchers and spies need a small shim, decided when the first spec is ported).
3. Playwright version: **latest (1.65) for the target**, with the reference's 252 e2e specs run against it later via `BASE_URL`; or pin 1.48.2 to match the reference exactly. Latest is needed for Node 24 and current browsers.
4. TypeScript: **6.x, `strict` plus the reference's extra flags** (noImplicitOverride, noPropertyAccessFromIndexSignature, noImplicitReturns, noFallthroughCasesInSwitch) so ported code meets the same bar.
5. Dev and e2e port: **4317, as in the reference**, so the reference's e2e config works unchanged.
6. Pipeline: **GitHub Actions on pull requests and main, Node 24 from `.nvmrc`**, steps `npm ci`, `npm run check`, `npm run build`, `npx playwright install --with-deps chromium`, unit, e2e.
7. Lint and coverage gates: **none**, matching the reference.

### Gaps

- No pipeline exists yet, so the baseline count is from no run at all (0 of 0). The pipeline arrives with this card.
- `.prime/facts.md` "Build and test" holds the reference's commands; the target's line is added once the commands exist (Build).

## Plan, the card lead, 2026-12-08

### Proposed criteria (the person's to agree; the default of the Plan question)

- AC1 The app is a SvelteKit 3 and Svelte 5 project at the repository root. `.nvmrc` names Node 24 and `package.json` `engines` requires Node 22.17 or later.
- AC2 On Node 24, `npm ci` then `npm run build` succeed and produce a static build (adapter-static, single-page fallback), configured in `svelte.config.js`.
- AC3 `npm run check` passes with no errors: svelte-check over the app with TypeScript `strict` plus noImplicitOverride, noPropertyAccessFromIndexSignature, noImplicitReturns and noFallthroughCasesInSwitch (`tsconfig.json`), and `npm run typecheck:e2e` passes over `e2e/` with `strict` (`e2e/tsconfig.json`), as in the reference.
- AC4 `npm run test:unit` runs Vitest once (a Node project and a browser component project in Chromium, `vite.config.ts`) and the new unit tests pass.
- AC5 `npm run test:e2e` runs Playwright (`playwright.config.ts`) against the app on port 4317, or `BASE_URL` when set, with the reference's desktop (1440x900) and mobile (Pixel 7) projects, locale en-US and timezone UTC, and the new e2e tests pass.
- AC6 A GitHub Actions pipeline (`.github/workflows/ci.yml`) runs install, check, e2e typecheck, build, unit and e2e tests on every pull request and on pushes to main, on Node from `.nvmrc`, and passes on the card's last commit.
- AC7 `README.md` lists the commands of AC2 to AC5 and the Node version.

Reference gates (from `.prime/facts.md`): unit runner (Karma/Jasmine) is replaced by Vitest, AC4; e2e runner Playwright, AC5; type checking, AC3; Angular strictTemplates is replaced by svelte-check, AC3; bundle budgets (`angular.json`): **not carried over in this card** (a placeholder page has nothing to measure), proposed for the first card that ports pages; linting and coverage thresholds: none, as in the reference.

### Design

A new app made by the Svelte CLI's own generator, not by hand: `npx sv@1.7.1 create . --template minimal --types ts --add vitest="usages:unit,component" playwright="demo:no" sveltekit-adapter="adapter:static" --install npm --no-dir-check` (flags proven in the Assess trial). Then small edits: `fallback: 'index.html'` and a root `+layout.ts` with `ssr = false` (a single-page app like the Angular build, which also fixes the trial's prerender error); the reference's strict flags in `tsconfig.json`; the reference's Playwright shape (port 4317, `BASE_URL`, desktop and mobile projects, en-US, UTC) with `webServer` running `vite preview --port 4317`; an `e2e/tsconfig.json` and `typecheck:e2e` script; `test:unit` as `vitest --run`, and `test:e2e` as `playwright test` (browser install is a separate step, not inside the test script); `.nvmrc`, `engines`, `.npmrc` with `engine-strict=true`; a placeholder page titled RiskGuard. Pipeline: one GitHub Actions job on ubuntu-latest, `actions/setup-node` with `node-version-file: .nvmrc` and npm cache, then `npm ci`, `npx playwright install --with-deps chromium`, check, typecheck:e2e, build, unit, e2e; Playwright report uploaded on failure.

### Roadmap

1. Test design: write the acceptance tests first, named after their criteria (`AC4 ...` unit test of a small `src/lib` helper and a component test of the page heading; `AC5 ...` e2e test that the home page loads with title RiskGuard on desktop and mobile; AC1, AC2, AC3, AC6, AC7 are proven by the diff, the commands and the pipeline). Add the pipeline file in the same commit so the first run shows them failing. Open the draft pull request.
2. Generate the app with the command above into the worktree.
3. Apply the edits listed in the design.
4. Run every command locally on Node 24, then push and read the pipeline.
5. README commands, the target's line in `.prime/facts.md`, mark the pull request ready.

### Decisions I took (SA-3)

- npm, not pnpm: the reference uses npm and `package-lock.json`.
- The generator, pinned to sv 1.7.1, over hand-written config: repeatable, and the versions it pins are the current majors.
- `ssr = false` single-page app: the reference is a client-side Angular app; server rendering is a later choice, not this card's.

### Fresh reader

No Specialists line in the brief, so no fresh reader could be started. I read the design again against AC1 to AC7 in a later turn. Findings: (1) the trial's `test:e2e` ran `playwright install` inside the test script, which hides browser install time and fails offline: resolved, moved to its own pipeline step. (2) Vitest's default `test:unit` is watch mode, which would hang the pipeline: resolved, `--run`. (3) adapter-static without fallback failed the trial build: resolved by fallback plus `ssr = false`. (4) `.github/workflows/**` is in the default far-reaching paths: noted under the consequence item.

### Consequence (proposed, to be confirmed)

Proposed mark: contained (new files in an empty repository; no data, security, money or other teams' code). The pipeline file matches the default far-reaching path rule, which may raise it.

### Answer and close of Plan, the card lead, 2026-12-09

- sandeep.kumar answered RISC-Q6 on 2026-12-09, taking all three defaults: AC1 to AC7 as written above; bundle size budget later, with the first card that ports pages; consequence contained.
- AC1 to AC7 copied word for word into the card's description on Relay.
- Exit criteria: criteria written (agreed) by a person are on the card (description and the answer comment); design and roadmap committed on `card/RISC-7` (this file); fresh reader: no Specialists line in the brief, so the writer re-read the design in a later turn, four findings, all resolved above. Gap: no separate fresh-context helper was available.

Consequence: contained (new files in an empty repository; no data, security, money or other teams' code; confirmed by the person in RISC-Q6)

## Test design, the card lead, 2026-12-09

Tests committed on their own at `f04b1c5`, before any build. Draft pull request: https://github.com/sandeepkumar-prime/risc-lab-svelte/pull/2

### Tests per criterion

| Criterion | Tests (name starts with the number) | Runs |
|---|---|---|
| AC1 | `tests/acceptance/AC1-project.test.mjs` (root layout, kit 3 and svelte 5, `.nvmrc` 24, engines >=22.17) | pipeline step "Acceptance checks" (`node --test`, no install) |
| AC2 | `tests/acceptance/AC2-static-build.test.mjs` (adapter-static, fallback in `svelte.config.js`); `tests/build/AC2-build-output.test.mjs` (`build/index.html`, client bundle, no server output) | "Acceptance checks"; "Build output" after `npm run build` |
| AC3 | `tests/acceptance/AC3-type-checks.test.mjs` (strict plus four flags, `e2e/tsconfig.json` strict, scripts) | "Acceptance checks"; the pipeline's check and typecheck:e2e steps passing is observed |
| AC4 | `tests/acceptance/AC4-unit-config.test.mjs`; `src/routes/layout.spec.ts` (Node project: `ssr` is false); `src/routes/page.svelte.spec.ts` (Chromium project: heading RiskGuard) | "Acceptance checks"; "Unit tests" |
| AC5 | `tests/acceptance/AC5-e2e-config.test.mjs`; `e2e/home.spec.ts` (title and heading; desktop 1440x900, en-US, UTC, port 4317 or `BASE_URL`); `e2e/mobile.spec.ts` (Pixel 7 viewport, touch, en-US, UTC) | "Acceptance checks"; "E2E tests" |
| AC6 | `tests/acceptance/AC6-pipeline.test.mjs` (triggers, `.nvmrc`, step order) | "Acceptance checks"; "passes on the card's last commit" is observed from the pipeline run on the last commit |
| AC7 | `tests/acceptance/AC7-readme.test.mjs` (every command and Node 24) | "Acceptance checks" |

Decisions (SA-3): dependency-free `node:test` checks for the file-shaped criteria, so they run first in the pipeline with the runner's own Node, before `.nvmrc` and `package.json` exist; e2e files follow the reference's `e2e/*.spec.ts` with the mobile project taking `mobile.spec.ts` only, as the reference does; the Node-project unit test proves the single-page choice (`ssr = false`) rather than a made-up helper whose format later cards would be bound to by SA-2.

### Red run

- Pipeline on `f04b1c5`: https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48233653846 , failure at "Acceptance checks": 17 tests, 3 pass, 14 fail. The 3 passing are AC6's, because the pipeline file is in the test commit (it has to be, for the run to exist); AC6 is only met when the pipeline passes on the last commit.
- Local run on Node 24 matches (log `.prime/tmp/RISC-7/td-acceptance-red.log`).
- Gap: the Vitest (AC4) and Playwright (AC5) tests could not run on this commit, as there is no `package.json` to install them from; they cannot pass before the build because `+layout.ts` and `+page.svelte` do not exist. Build shows them green.

### Sensitivity check for Build

New behaviour, so not required; Build still runs two cheap ones: drop `fallback` from `svelte.config.js` and the AC2 config test must fail; set `ssr = true` in `+layout.ts` and the AC4 layout test must fail.

## Build, the card lead, 2026-12-09 (parked on a question)

### What was built (commit `c16818e`)

Generated with `sv@1.7.1 create` (minimal, TypeScript, Vitest unit and component, Playwright, adapter-static) in `.prime/tmp/RISC-7/gen`, copied in without its README, demo tests and `.vscode`. Then: `adapter({ fallback: 'index.html' })` and `+layout.ts` `ssr = false`; the reference's four strict flags in `tsconfig.json`; `e2e/tsconfig.json` (strict) and `typecheck:e2e`; Playwright on port 4317 or `BASE_URL`, desktop 1440x900 and mobile Pixel 7 (mobile takes `mobile.spec.ts` only), en-US, UTC; `test:unit` = `vitest --run`, `test:e2e` = `playwright test`; `engines` `>=22.17`, `.nvmrc` 24; `@types/node` 24 for the e2e type check; README commands.

### Finding that stops the build

SvelteKit 3 refuses a `svelte.config.js` file: `node_modules/@sveltejs/kit/src/exports/vite/index.js` lines 164 to 165 and 278 to 281 ("Prior to SvelteKit 3, config lived in a `svelte.config.js` file, which is no longer supported"; the plugin raises `config_file_unsupported` if the file exists). Config, the adapter included, now lives in `vite.config.ts`. So AC2's "configured in `svelte.config.js`" cannot hold together with AC1's SvelteKit 3, and two tests that check for that file cannot pass: `AC1 the app is a SvelteKit project at the repository root` and `AC2 svelte.config.js uses adapter-static with a single-page fallback`. The Plan missed it: the Assess trial already put the adapter in `vite.config.ts`. Criteria and tests are the person's, so the card is parked with one question (default: AC2 reads "configured in `vite.config.ts`", and the two tests check `vite.config.ts` and that no `svelte.config.js` exists).

### Runs on `c16818e`

| Check | Result | Where |
|---|---|---|
| Acceptance checks (node:test) | 15 of 17 pass; the 2 above fail | pipeline https://github.com/sandeepkumar-prime/risc-lab-svelte/actions/runs/48235751739 (stops there) and local `.prime/tmp/RISC-7/build-acceptance.log` |
| `npm run check` | 0 errors, 0 warnings | local `build-check.log` |
| `npm run typecheck:e2e` | passes | local `build-typecheck-e2e.log` |
| `npm run build` | static site written to `build/`; AC2 build-output test passes | local `build-build.log`, `build-acceptance.log` |
| `npm run test:unit` | 2 of 2 pass (Node and Chromium projects) | local `build-unit.log` |
| `npm run test:e2e` | 3 of 3 pass, desktop and mobile, against a preview on port 4391 via `BASE_URL` | local `build-e2e.log` |
| Sensitivity: `ssr = true` | KILLED: `AC4 turns server rendering off` fails | `.prime/tmp/RISC-7/sens-ssr.json` |

Local runs are on Node 24.22.3 and are not proof of the final commit; the pipeline is, once the question is settled.

### Decisions (SA-3)

- Port 4317 is held on this machine by the reference app, and the generator's `reuseExistingServer` made the e2e run test the reference silently (it showed the Angular sign-in page). Set `reuseExistingServer: false`: a busy port now fails loudly; README says to use `BASE_URL`.
- `.npmrc` (`engine-strict=true`) was not written: the host refuses an agent's write to `.npmrc`. No criterion names it; `engines` is still declared. A person may add it.
- The fallback sensitivity check was not run: removing `fallback` makes the build itself fail (adapter-static needs it with `ssr = false`), so it proves nothing beyond the build step.
- Commands were run with the real-cased path `/Users/sandeep.kumar/Prime/...`: on this case-insensitive disk the lower-case path loaded `@playwright/test` twice and Playwright refused to run.

### Checkpoint

Next, after the answer: apply it (the default touches `tests/acceptance/AC1-project.test.mjs` and `AC2-static-build.test.mjs` and the AC2 wording on the card, both only on the person's word), push, read the pipeline on the last commit, rerun every acceptance test on it, mark pull request 2 ready, move to Ready for review with release.

## Build, resumed by the card lead (Ripley), 2026-12-09

### The answer applied

sandeep.kumar answered RISC-Q8 on 2026-12-09: "(a) SvelteKit 3 only. AC2 says the build is configured in vite.config.ts, and the AC1 and AC2 tests are updated to match, so they no longer look for svelte.config.js." So AC2 now reads: "... produce a static build (adapter-static, single-page fallback), configured in `vite.config.ts`." The Plan text above is kept as history; the card's description carries the current wording.

Test changes, on the person's word and nothing else:

- `AC1 the app is a SvelteKit project at the repository root`: checks `vite.config.ts` exists and no `svelte.config.js` exists (was: `svelte.config.js` exists).
- `AC2 svelte.config.js uses adapter-static ...` renamed `AC2 vite.config.ts uses adapter-static with a single-page fallback`: reads `vite.config.ts` for the adapter-static import and `fallback: 'index.html'`, and checks no `svelte.config.js`.

The person also committed `1cb7d28` (pipeline job named `ci` to match the required check on main).

### Runs (local, Node 24.22.3, real-cased path)

| Check | Result | Log in `.prime/tmp/RISC-7/` |
|---|---|---|
| Acceptance checks (node:test) | 17 of 17 pass | `build2-acceptance.log` |
| Sensitivity: an empty `svelte.config.js` at the root | KILLED: the AC1 and AC2 tests above fail, 15 of 17 pass | `sens-svelteconfig.log` |
| `npm run check` | 0 errors, 0 warnings | `build2-check.log` |
| `npm run typecheck:e2e` | passes | `build2-typecheck-e2e.log` |
| `npm run build` and the AC2 build-output test | site written to `build/`; 1 of 1 pass | `build2-build.log`, `build2-build-output.log` |
| `npm run test:unit` | 2 of 2 pass | `build2-unit.log` |
| `npm run test:e2e` | not rerun locally (the host asked for approval to set `BASE_URL`, and port 4317 is held by the reference); the pipeline runs it on 4317 | pipeline |

Proof of the final commit is the pipeline on pull request 2; its run is named in the Build done comment.
