// RISC-11 AC1, the part a file check can prove: the reference's auth e2e spec, its helpers and
// recorded fixtures are in the app unchanged (git blob hash at risc-lab cba2465), and the pipeline's
// e2e run leaves out exactly the five specs that need pages not built yet, so the other nine run
// (six from RISC-11, three turned on by RISC-15's shell; list updated per RISC-Q43).
// That those nine pass is the pipeline's "E2E tests" step on the card's last commit.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { exists, path, text } from './files.mjs';

const REFERENCE = {
	'e2e/auth.spec.ts': '6be7e164a547c0285e8b2cf57653e7537c7b21a5',
	'e2e/support/fixtures.ts': 'a5d6fefe0ad460024d59875989a56f676ff90ddb',
	'e2e/fixtures/countries.json': 'aba3c56aad00eee0ed31cfe643579d53408940d6',
	'e2e/fixtures/fx-latest-usd.json': '0b1b56f70f81a41b9d61bf1f28690a047b2738e2'
};

// The six this card passes alone (Assess, "Which of the 14 auth specs this card can pass alone"),
// and the three RISC-15's app shell turns on (RISC-15 AC1; updated per RISC-Q43).
const RUN_HERE = [
	'unauthenticated visitors are sent to the sign-in page with a return URL',
	'offers one-click personas for each role',
	'rejects a wrong password with an inline error',
	'rejects an unknown user with the same generic error',
	'blocks a deactivated account',
	'validates the form before calling the API',
	'an already signed-in user visiting /login is sent onwards',
	'an expired session forces sign-in again',
	'signing out clears the session and protects the app again'
];

function blob(relativePath) {
	const body = readFileSync(path(relativePath));
	return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

function specTitles() {
	return [...text('e2e/auth.spec.ts').matchAll(/^\s*test\('([^']+)'/gm)].map((m) => m[1]);
}

function deferredPatterns() {
	const config = text('playwright.config.ts');
	const block = /deferredSpecs[^=]*=\s*\[([\s\S]*?)\];/.exec(config);
	assert.ok(block, 'playwright.config.ts declares deferredSpecs');
	return [...block[1].matchAll(/^\s*\/((?:\\.|[^\\/])+)\/([a-z]*),?/gm)].map((m) => new RegExp(m[1], m[2]));
}

test('AC1 the reference auth spec, its helpers and fixtures are in e2e/ byte for byte', () => {
	for (const [file, hash] of Object.entries(REFERENCE)) {
		assert.ok(exists(file), `${file} is missing`);
		assert.equal(blob(file), hash, `${file} differs from risc-lab cba2465`);
	}
});

test('AC1 the e2e run leaves out the five specs that need later pages and runs the other nine', () => {
	const titles = specTitles();
	assert.equal(titles.length, 14, 'the reference spec has 14 tests');
	const patterns = deferredPatterns();
	const full = (t) => `Authentication ${t}`;
	const deferred = titles.filter((t) => patterns.some((p) => p.test(full(t))));
	const running = titles.filter((t) => !deferred.includes(t));
	assert.deepEqual(running.sort(), [...RUN_HERE].sort());
	assert.equal(deferred.length, 5);
	assert.equal(text('playwright.config.ts').match(/grepInvert/g)?.length ?? 0, 1, 'grepInvert is set once');
});
