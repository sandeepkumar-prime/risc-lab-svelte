// Tess's own check for RISC-72: what the buttons the state table never clicks open, old app against new.
// Usage: node clicks.mjs <oldURL> <newURL> <outFile>
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(new URL('../head/package.json', import.meta.url));
const { chromium } = require('playwright');
const [oldURL, newURL, outFile] = process.argv.slice(2);
const T0 = new Date('2026-12-20T10:00:00Z');
const CASES = [
	['admin', '/cases/CS-02005', 'Close without SAR'],
	['admin', '/cases/CS-02005', 'Mark SAR filed'],
	['admin', '/cases/CS-02010', 'Close case'],
	['officer', '/cases/CS-02005', 'Close without SAR'],
	['officer', '/cases/CS-02005', 'Mark SAR filed'],
	['admin', '/customers/onboard', '2 Business profile'],
	['admin', '/customers/onboard', '4 Review']
];
const EMAIL = { admin: 'arjun.mehta@riskguard.demo', officer: 'sarah.whitfield@riskguard.demo' };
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
		await page.waitForTimeout(80);
		const t = await text(page);
		if (t === last && t.trim()) { if (++same >= 5) return t; } else same = 0;
		last = t;
	}
	return last + '\n[NOT SETTLED]';
}
async function run(browser, base, [role, route, name]) {
	const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, baseURL: base, locale: 'en-US', timezoneId: 'UTC' });
	const page = await ctx.newPage();
	await page.clock.install({ time: T0 });
	await page.clock.pauseAt(new Date(T0.getTime() + 30_000));
	await page.goto('/login');
	await page.getByLabel('Work email').fill(EMAIL[role]);
	await page.getByLabel('Password').fill('demo123');
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
	for (let i = 0; i < 100; i++) {
		if (/\/dashboard/.test(page.url()) && (await page.evaluate(() => localStorage.getItem('riskguard.mockdb')))) break;
		await page.clock.runFor(100);
	}
	await page.clock.resume();
	await page.goto(route);
	await settle(page);
	const els = await page.locator('main button:visible, main [role=tab]:visible').all();
	let hit = null;
	for (const el of els) {
		const l = ((await el.getAttribute('aria-label')) || (await el.innerText()) || '').trim().replace(/\s+/g, ' ');
		if (l === name) { hit = el; break; }
	}
	if (!hit) { await ctx.close(); return '[NO SUCH BUTTON]'; }
	await hit.click();
	const t = await settle(page);
	await ctx.close();
	return t;
}
const browser = await chromium.launch();
const out = [];
for (const c of CASES) {
	const [a, b] = await Promise.all([run(browser, oldURL, c), run(browser, newURL, c)]);
	let kind = 'same';
	if (a !== b) kind = a.replace(/\s+/g, '') === b.replace(/\s+/g, '') ? 'SPACE-ONLY' : 'content';
	out.push({ state: c.join(' '), kind, old: a.split('\n'), new: b.split('\n') });
	console.log(c.join(' | '), kind);
}
await browser.close();
writeFileSync(outFile, JSON.stringify(out, null, 1));
