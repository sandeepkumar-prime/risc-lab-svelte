// RISC-29 helpers for AC1 and AC2: read which reference page specs the two Playwright configs run.
// playwright.config.ts leaves the page spec files out; playwright.pages.config.ts runs only its `pageSpecs`
// titles, and `npm run test:e2e` runs both configs. That the selected tests pass is the pipeline's
// "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { packageJson, path, text } from './files.mjs';

export const PAGES_CONFIG = 'playwright.pages.config.ts';

export function blob(relativePath) {
	const body = readFileSync(path(relativePath));
	return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

/** The regular expressions of the `pageSpecs` array in playwright.pages.config.ts. */
export function pagePatterns() {
	const block = /pageSpecs[^=]*=\s*\[([\s\S]*?)\];/.exec(text(PAGES_CONFIG));
	assert.ok(block, `${PAGES_CONFIG} declares pageSpecs`);
	return [...block[1].matchAll(/^\s*\/((?:\\.|[^\\/])+)\/([a-z]*),?/gm)].map((m) => new RegExp(m[1], m[2]));
}

/** The project's block in a config, from its name to the next project. */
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

/** The e2e command runs the main config and then the pages config. */
export function e2eRunsBothConfigs() {
	const script = packageJson().scripts?.['test:e2e'] ?? '';
	return /^playwright test(?! -c)/.test(script) && script.includes(`playwright test -c ${PAGES_CONFIG}`) && !/\|\|/.test(script);
}

/** The titles (describe and test title, as Playwright's grep sees them) that pageSpecs selects. */
export function selected(titles) {
	const patterns = pagePatterns();
	return titles.filter((t) => patterns.some((p) => p.test(t)));
}
