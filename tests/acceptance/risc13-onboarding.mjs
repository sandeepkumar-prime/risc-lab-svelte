// RISC-13 helpers for AC1 and AC2: read which reference specs playwright.onboarding.config.ts runs.
// playwright.config.ts leaves the onboarding and resilience spec files out; the onboarding config runs only
// its `onboardingSpecs` titles, and `npm run test:e2e` runs it after the main run. That the selected tests
// pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { packageJson, path, text } from './files.mjs';

export const ONBOARDING_CONFIG = 'playwright.onboarding.config.ts';
export const MAIN_CONFIG = 'playwright.config.ts';

/** The git blob hash of a file in the app, to compare with the reference's. */
export function blob(relativePath) {
	const body = readFileSync(path(relativePath));
	return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

/** The regular expressions of the `onboardingSpecs` array in playwright.onboarding.config.ts. */
export function onboardingPatterns() {
	const block = /onboardingSpecs[^=]*=\s*\[([\s\S]*?)\];/.exec(text(ONBOARDING_CONFIG));
	assert.ok(block, `${ONBOARDING_CONFIG} declares onboardingSpecs`);
	return [...block[1].matchAll(/^\s*\/((?:\\.|[^\\/])+)\/([a-z]*),?/gm)].map((m) => new RegExp(m[1], m[2]));
}

/** The titles (describe and test title, as Playwright's grep sees them) that onboardingSpecs selects. */
export function selected(titles) {
	const patterns = onboardingPatterns();
	return titles.filter((t) => patterns.some((p) => p.test(t)));
}

function projectBlock(file, name) {
	const config = text(file);
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `${file}: project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

function globs(block, option) {
	const m = new RegExp(`${option}\\s*:\\s*(\\[[^\\]]*\\]|'[^']*')`).exec(block);
	if (!m) return [];
	return [...m[1].matchAll(/'([^']*)'/g)].map((g) => g[1]);
}

function matches(glob, file) {
	const source = glob
		.split('**/')
		.map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*'))
		.join('(?:.*/)?');
	return new RegExp(`^${source}$`).test(file);
}

/** Whether `file` runs in project `name` of config `config`, by its testMatch and testIgnore globs. */
export function runsIn(config, name, file) {
	const block = projectBlock(config, name);
	const include = globs(block, 'testMatch');
	const ignore = globs(block, 'testIgnore');
	const included = include.length ? include.some((g) => matches(g, file)) : matches('**/*.spec.ts', file);
	return included && !ignore.some((g) => matches(g, file));
}

/** `npm run test:e2e` starts with the main run and runs the onboarding config too, every run required to pass. */
export function e2eRunsOnboardingConfig() {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	return /^playwright test(?! -c)/.test(script) && script.includes(`&& playwright test -c ${ONBOARDING_CONFIG}`) && !/\|\||;/.test(script);
}
