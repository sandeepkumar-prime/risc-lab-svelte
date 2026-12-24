// RISC-69 AC3: one shared rule brings the window to the top after every navigation, as the old router's
// scrollPositionRestoration 'top' (risc-lab cba2465, src/app/app-routing.module.ts), and no page does it on its own.
// The rule's behaviour is proved by e2e/risc-69-scroll.spec.ts (AC1, AC2); this checks where it lives.
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { exists, path, root, text } from './files.mjs';

const SCROLLS = /\b(?:scrollTo|scrollBy|scrollIntoView)\s*\(|\bscrollTop\s*=|\bdisableScrollHandling\b/;
// The onboarding wizard's step change is not a navigation; the old wizard scrolled there too.
const ALLOWED = new Set(['src/routes/(app)/customers/onboard/+page.svelte']);

function files(dir) {
	return readdirSync(dir).flatMap((name) => {
		const full = join(dir, name);
		return statSync(full).isDirectory() ? files(full) : [full];
	});
}

test('AC3 no page under src/routes scrolls the window itself, except the onboarding wizard step', () => {
	const pages = files(path('src/routes'))
		.map((f) => relative(root, f).split('\\').join('/'))
		.filter((f) => /\.(svelte|ts|js)$/.test(f) && !/\.(spec|test)\.ts$/.test(f));
	const scrolling = pages.filter((f) => !ALLOWED.has(f) && f !== 'src/routes/+layout.svelte' && SCROLLS.test(text(f)));
	assert.deepEqual(scrolling, [], `pages that scroll on their own:\n${scrolling.join('\n')}`);
	for (const patched of ['screening/history', 'screening/watchlists', 'admin/audit']) {
		assert.doesNotMatch(text(`src/routes/(app)/${patched}/+page.svelte`), /scrollTo/, `${patched} still has its own scroll`);
	}
});

test('AC3 the shared rule is one helper, called once from the root layout', () => {
	const helper = 'src/lib/layout/scroll-to-top.ts';
	assert.ok(exists(helper), `${helper} is missing`);
	const source = text(helper);
	assert.match(source, /export function scrollToTopOnNavigation\s*\(/, 'exports scrollToTopOnNavigation()');
	assert.match(source, /afterNavigate\s*\(/, 'runs after every SvelteKit navigation');
	assert.match(source, /addEventListener\(\s*['"]popstate['"]/, 'covers Back and Forward between shallow entries');
	assert.match(source, /removeEventListener\(\s*['"]popstate['"]/, 'removes its listener');
	assert.doesNotMatch(source, /\.focus\s*\(|\.blur\s*\(/, 'leaves the focus alone');
	const layout = text('src/routes/+layout.svelte');
	assert.equal((layout.match(/scrollToTopOnNavigation\s*\(\s*\)/g) ?? []).length, 1, 'the root layout calls it once');
	const callers = files(path('src'))
		.map((f) => relative(root, f).split('\\').join('/'))
		.filter((f) => f !== helper && /\.(svelte|ts)$/.test(f) && !/\.(spec|test)\.ts$/.test(f) && /scrollToTopOnNavigation/.test(text(f)));
	assert.deepEqual(callers, ['src/routes/+layout.svelte'], 'only the root layout calls it');
});
