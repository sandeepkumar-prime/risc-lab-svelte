// RISC-15 AC1, the part a file check can prove: the reference's shell-navigation and mobile e2e specs
// are in the app unchanged (git blob hash at risc-lab cba2465; mobile.spec.ts as ref-mobile.spec.ts),
// each runs in its reference project only, and the e2e run leaves out exactly the 25 of the 54 shell,
// mobile and sign-in specs that need page content, so the other 29 run. That those 29 pass is the
// pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exists, path, text } from './files.mjs';

const REFERENCE = {
	'e2e/shell-navigation.spec.ts': 'e46366f750c0a1b8f0e40a465d6602ebca51d719',
	'e2e/ref-mobile.spec.ts': '23b25e72014cd92832c9ab59af124ba7e7fbe0a0', // risc-lab e2e/mobile.spec.ts
	'e2e/auth.spec.ts': '6be7e164a547c0285e8b2cf57653e7537c7b21a5',
	'e2e/support/fixtures.ts': 'a5d6fefe0ad460024d59875989a56f676ff90ddb'
};

const PAGE_PATHS = ['/dashboard', '/alerts', '/alerts/AL-00051', '/transactions', '/screening', '/cases', '/cases/CS-02051', '/customers', '/customers/C10001', '/customers/onboard', '/sar', '/sar/SAR-00501', '/rules', '/rules/R001', '/admin', '/admin/audit', '/admin/system'];

// Describe and test titles as Playwright's grep sees them, expanded from the specs' loops.
const RUN_HERE = [
	...['analyst', 'investigator', 'officer', 'admin'].map((p) => `Role-based navigation ${p} sees exactly the permitted sidebar links`),
	...[['analyst', '/sar'], ['analyst', '/rules'], ['analyst', '/admin/audit'], ['investigator', '/rules/R001'], ['investigator', '/admin']].map(
		([p, to]) => `Role-based navigation ${p} deep-linking to ${to} is redirected with an explanation`
	),
	'Role-based navigation the active sidebar link is highlighted',
	'Role-based navigation unknown routes show a friendly not-found page',
	'Role-based navigation the root URL redirects to the dashboard',
	'Top bar global search by ID jumps straight to a case',
	'Top bar global search reports when nothing matches',
	'Top bar notifications show unread items, open their target and can be marked read',
	'Top bar theme toggle switches to dark mode and is remembered',
	'Top bar account menu shows identity and shortcuts to my work',
	'Top bar sidebar can be collapsed and expanded',
	'Mobile layout sign-in page fits the screen and works',
	'Mobile layout sidebar is hidden behind a menu button',
	'Authentication unauthenticated visitors are sent to the sign-in page with a return URL',
	'Authentication offers one-click personas for each role',
	'Authentication rejects a wrong password with an inline error',
	'Authentication rejects an unknown user with the same generic error',
	'Authentication blocks a deactivated account',
	'Authentication validates the form before calling the API',
	'Authentication an expired session forces sign-in again',
	'Authentication signing out clears the session and protects the app again',
	'Authentication an already signed-in user visiting /login is sent onwards'
];

const DEFERRED = [
	'Role-based navigation every sidebar link opens its page with the right heading and document title',
	'Top bar global search finds customers, alerts and cases and navigates to them',
	...PAGE_PATHS.map((p) => `Mobile layout ${p} has no horizontal page scroll`),
	'Mobile layout alert triage is possible on a phone',
	'Authentication signs in with e-mail and password and lands on the dashboard',
	'Authentication a persona button signs in with one click',
	'Authentication returns to the originally requested page after sign-in',
	'Authentication the session survives a full page reload',
	'Authentication a token the API rejects ends the session and explains why'
];

function blob(relativePath) {
	const body = readFileSync(path(relativePath));
	return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

function deferredPatterns() {
	const config = text('playwright.config.ts');
	const block = /deferredSpecs[^=]*=\s*\[([\s\S]*?)\];/.exec(config);
	assert.ok(block, 'playwright.config.ts declares deferredSpecs');
	return [...block[1].matchAll(/^\s*\/((?:\\.|[^\\/])+)\/([a-z]*),?/gm)].map((m) => new RegExp(m[1], m[2]));
}

// The project's block in playwright.config.ts, from its name to the next project.
function projectBlock(name) {
	const config = text('playwright.config.ts');
	const start = config.indexOf(`name: '${name}'`);
	assert.ok(start >= 0, `project ${name} is declared`);
	const next = config.indexOf('name: ', start + 1);
	return config.slice(start, next < 0 ? undefined : next);
}

// The glob strings of one option (a string or an array of strings) in a project block.
function globs(block, option) {
	const m = new RegExp(`${option}\\s*:\\s*(\\[[^\\]]*\\]|'[^']*')`).exec(block);
	if (!m) return [];
	return [...m[1].matchAll(/'([^']*)'/g)].map((g) => g[1]);
}

// Playwright's globs as used here: "**/" is any folder prefix, "*" any run of characters but "/".
function matches(glob, file) {
	const source = glob
		.split('**/')
		.map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*'))
		.join('(?:.*/)?');
	return new RegExp(`^${source}$`).test(file);
}

function runsIn(project, file) {
	const block = projectBlock(project);
	const include = globs(block, 'testMatch');
	const ignore = globs(block, 'testIgnore');
	const included = include.length ? include.some((g) => matches(g, file)) : matches('**/*.spec.ts', file);
	return included && !ignore.some((g) => matches(g, file));
}

test('AC1 the reference shell-navigation and mobile specs and their helpers are in e2e/ byte for byte', () => {
	for (const [file, hash] of Object.entries(REFERENCE)) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} differs from risc-lab cba2465`);
	}
});

test('AC1 each reference spec runs in its reference project only', () => {
	assert.equal(runsIn('desktop', 'e2e/shell-navigation.spec.ts'), true, 'shell-navigation runs on desktop');
	assert.equal(runsIn('mobile', 'e2e/shell-navigation.spec.ts'), false, 'shell-navigation does not run on mobile');
	assert.equal(runsIn('mobile', 'e2e/ref-mobile.spec.ts'), true, 'ref-mobile runs on mobile');
	assert.equal(runsIn('desktop', 'e2e/ref-mobile.spec.ts'), false, 'ref-mobile does not run on desktop');
	assert.equal(runsIn('desktop', 'e2e/auth.spec.ts'), true, 'auth runs on desktop');
	assert.equal(runsIn('mobile', 'e2e/auth.spec.ts'), false, 'auth does not run on mobile');
});

test('AC1 the e2e run leaves out the 25 specs that need page content and runs the other 29', () => {
	assert.equal(RUN_HERE.length, 29);
	assert.equal(DEFERRED.length, 25);
	const patterns = deferredPatterns();
	for (const title of RUN_HERE) {
		assert.ok(!patterns.some((p) => p.test(title)), `"${title}" runs`);
	}
	for (const title of DEFERRED) {
		assert.ok(patterns.some((p) => p.test(title)), `"${title}" is left out`);
	}
	for (const p of patterns) {
		assert.ok(DEFERRED.some((t) => p.test(t)), `${p} leaves out one of the 25, nothing else`);
	}
	assert.equal(text('playwright.config.ts').match(/grepInvert/g)?.length ?? 0, 1, 'grepInvert is set once');
});
