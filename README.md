# RiskGuard (SvelteKit, Svelte 5)

This is the migration target for **RiskGuard**, a financial crime compliance (AML/KYC) workbench. It is being rebuilt from the Angular 15 application in [risc-lab](https://github.com/sandeepkumar-prime/risc-lab), which is the read-only reference.

## Goal

Migrate RiskGuard to SvelteKit with Svelte 5, keeping all functionality, user flows, routes and UI as they are. Every existing unit test (200, Karma/Jasmine) and e2e test (252, Playwright, desktop and mobile) must pass on the new code.

- **Due:** 18 December 2026, for the full migration.
- **Reference:** https://github.com/sandeepkumar-prime/risc-lab
- **Board:** Relay project `RISC` (goal card `RISC-1`), at https://relay.flowcraft.systems/p/RISC

## Status

Work in progress. The SvelteKit 3 app is set up (a placeholder page); pages arrive with the cards that port them.

## Commands

Node 24 (`.nvmrc`; `package.json` accepts Node 22.17 or later). Run from the repository root.

| Step | Command |
|---|---|
| Install | `npm ci` |
| Browser for unit and e2e tests (once) | `npx playwright install chromium` |
| Develop | `npm run dev` |
| Type check the app (svelte-check, TypeScript strict) | `npm run check` |
| Type check the e2e tests | `npm run typecheck:e2e` |
| Production build (static, into `build/`) | `npm run build` |
| Unit and component tests (Vitest, once) | `npm run test:unit` |
| E2E tests (Playwright, desktop and mobile) | `npm run test:e2e` |

`npm run test:e2e` builds the app and serves it on port 4317. If something else already holds that port (for example the reference app), it stops; run the app elsewhere and point the tests at it with `BASE_URL=http://localhost:<port> npm run test:e2e`.

The pipeline (`.github/workflows/ci.yml`) runs all of these on every pull request and on pushes to `main`.

## Checks still to come

As pages are ported: the reference's unit specs (200, Karma/Jasmine, ported to Vitest), its e2e specs (252, Playwright, run against this build with `BASE_URL`) and its bundle size budgets.

## How this repository is run

The migration is run as a Prime programme. Its configuration is in the private programme repository. Contributors work through Relay cards and open pull requests here.
