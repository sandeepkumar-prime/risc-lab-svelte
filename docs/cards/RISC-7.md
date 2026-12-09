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
