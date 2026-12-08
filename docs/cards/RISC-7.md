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
