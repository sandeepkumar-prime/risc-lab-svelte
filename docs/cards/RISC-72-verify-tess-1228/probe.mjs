// Tess's own probe for RISC-72 (Verify): old app against new, every route as each role, desktop and mobile.
// Usage: node probe.mjs <oldURL> <newURL> <outDir>
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire(new URL('../head/package.json', import.meta.url));
const { chromium, devices } = require('playwright');

const [oldURL, newURL, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const ROLES = {
	officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo',
	analyst: 'priya.sharma@riskguard.demo'
};
const ROUTES = [
	'/dashboard', '/alerts', '/alerts/AL-00051', '/alerts/AL-00006', '/alerts/AL-00100', '/cases', '/cases/CS-02051',
	'/cases/CS-02005', '/cases/CS-02010', '/cases/new', '/customers', '/customers/C10001', '/customers/C10020',
	'/customers/C10050', '/customers/onboard', '/transactions', '/screening', '/screening/history',
	'/screening/watchlists', '/rules', '/rules/R001', '/rules/R002', '/rules/R005', '/sar', '/sar/SAR-00501',
	'/sar/SAR-00528', '/sar/SAR-00510', '/admin', '/admin/audit', '/admin/system', '/customers/C99999', '/nowhere'
];
const SIZES = {
	desktop: { viewport: { width: 1440, height: 900 } },
	mobile: devices['Pixel 7']
};
const T0 = new Date('2026-11-03T08:15:00Z');

async function text(page) {
	return page.evaluate(() => {
		const hide = [...document.querySelectorAll('#svelte-announcer, .toasts')];
		hide.forEach((e) => (e.style.display = 'none'));
		const t = document.body.innerText;
		hide.forEach((e) => (e.style.display = ''));
		return t;
	});
}
async function settle(page) {
	let last = null, same = 0;
	for (let i = 0; i < 80; i++) {
		await page.clock.runFor(250);
		await page.waitForTimeout(50);
		const t = await text(page);
		if (t === last && t.trim()) { if (++same >= 4) return t; } else same = 0;
		last = t;
	}
	return last + '\n[NOT SETTLED]';
}
async function controls(page) {
	return page.evaluate(() =>
		[...document.querySelectorAll('main button, main [role=tab], main summary')]
			.filter((e) => e.offsetParent !== null && !e.disabled)
			.map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' '))
	);
}

async function walk(browser, base, role, size) {
	const ctx = await browser.newContext({ ...SIZES[size], baseURL: base, locale: 'en-US', timezoneId: 'UTC' });
	const page = await ctx.newPage();
	await page.clock.install({ time: T0 });
	await page.clock.pauseAt(new Date(T0.getTime() + 20_000));
	await page.goto('/login');
	await page.getByLabel('Work email').fill(ROLES[role]);
	await page.getByLabel('Password').fill('demo123');
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
	for (let i = 0; i < 100; i++) {
		const ok = /\/dashboard/.test(page.url()) && (await page.evaluate(() => localStorage.getItem('riskguard.mockdb'))) !== null;
		if (ok) break;
		await page.clock.runFor(100);
	}
	const res = {};
	for (const [n, r] of ROUTES.entries()) {
		await page.clock.pauseAt(new Date(T0.getTime() + (n + 1) * 120_000));
		await page.clock.resume();
		await page.goto(r);
		res[r] = { text: await settle(page), controls: size === 'desktop' ? await controls(page) : [] };
	}
	await ctx.close();
	return res;
}

const browser = await chromium.launch();
const summary = [];
for (const size of (process.env.PROBE_SIZES || Object.keys(SIZES).join(',')).split(',')) {
	for (const role of (process.env.PROBE_ROLES || Object.keys(ROLES).join(',')).split(',')) {
		const [o, nw] = await Promise.all([walk(browser, oldURL, role, size), walk(browser, newURL, role, size)]);
		writeFileSync(`${out}/${role}-${size}.json`, JSON.stringify({ old: o, new: nw }, null, 1));
		for (const r of ROUTES) {
			const a = o[r].text, b = nw[r].text;
			let kind = 'same';
			if (a !== b) kind = a.replace(/\s+/g, '') === b.replace(/\s+/g, '') ? 'SPACE-ONLY' : 'content';
			summary.push(`${size}\t${role}\t${r}\t${kind}`);
		}
	}
}
await browser.close();
writeFileSync(`${out}/summary.tsv`, summary.join('\n') + '\n');
console.log(summary.filter((l) => !l.endsWith('same')).join('\n') || 'all same');
console.log(`${summary.length} route loads compared`);
