# RiskGuard (SvelteKit, Svelte 5)

This is the migration target for **RiskGuard**, a financial crime compliance (AML/KYC) workbench. It is being rebuilt from the Angular 15 application in [risc-lab](https://github.com/sandeepkumar-prime/risc-lab), which is the read-only reference.

## Goal

Migrate RiskGuard to SvelteKit with Svelte 5, keeping all functionality, user flows, routes and UI as they are. Every existing unit test (200, Karma/Jasmine) and e2e test (252, Playwright, desktop and mobile) must pass on the new code.

- **Due:** 18 December 2026, for the full migration.
- **Reference:** https://github.com/sandeepkumar-prime/risc-lab
- **Board:** Relay project `RISC` (goal card `RISC-1`), at https://relay.flowcraft.systems/p/RISC

## Status

Work in progress. The repository holds this README only until the first migration slice lands.

## Planned checks

These are the checks the migrated code must pass, as set in the programme's facts. The commands for the new code will be documented here once it exists.

- Production build
- Unit tests (the existing 200 specs)
- E2E tests (the existing 252 specs, run against the new build with `BASE_URL`)
- E2E typecheck

## How this repository is run

The migration is run as a Prime programme. Its configuration is in the private programme repository. Contributors work through Relay cards and open pull requests here.
