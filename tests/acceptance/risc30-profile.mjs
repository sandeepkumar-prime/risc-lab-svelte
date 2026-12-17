// RISC-30 helpers for AC1, AC2 and AC5: read which tests playwright.profile.config.ts runs. The other three
// configs keep their own pinned lists (RISC-15, RISC-29, RISC-13); this run takes only its `profileSpecs` titles,
// and `npm run test:e2e` runs it last. That the selected tests pass is the pipeline's "E2E tests" step.
import assert from 'node:assert/strict';
import { packageJson, text } from './files.mjs';

export const PROFILE_CONFIG = 'playwright.profile.config.ts';

/** The regular expressions of the `profileSpecs` array in playwright.profile.config.ts. */
export function profilePatterns() {
	const block = /profileSpecs[^=]*=\s*\[([\s\S]*?)\];/.exec(text(PROFILE_CONFIG));
	assert.ok(block, `${PROFILE_CONFIG} declares profileSpecs`);
	return [...block[1].matchAll(/^\s*\/((?:\\.|[^\\/])+)\/([a-z]*),?/gm)].map((m) => new RegExp(m[1], m[2]));
}

/** The titles (describe and test title, as Playwright's grep sees them) that profileSpecs selects. */
export function selectedByProfile(titles) {
	const patterns = profilePatterns();
	return titles.filter((t) => patterns.some((p) => p.test(t)));
}

/** `npm run test:e2e` starts with the main run, runs the profile config too, every run required to pass. */
export function e2eRunsProfileConfig() {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	return /^playwright test(?! -c)/.test(script) && script.includes(`&& playwright test -c ${PROFILE_CONFIG}`) && !/\|\||;/.test(script);
}
