// States outside the spec's list: forms part-filled, old (4390) against head (4391), clock installed at one instant.
import { chromium } from '@playwright/test';
const T = new Date('2026-11-03T14:37:20Z');
const b = await chromium.launch();
const btn = (p, n) => p.locator('main').getByRole('button', { name: n }).first();
const S = {
	'rule threshold changed, chip': ['/rules/R001', async (p) => { const i = p.locator('main input[type=number]').first(); await i.fill(String(Number(await i.inputValue()) + 1)); }],
	'rule threshold out of range': ['/rules/R001', async (p) => { await p.locator('main input[type=number]').first().fill('99999999'); }],
	'alert filter by scenario': ['/alerts', async (p) => { await p.locator('main select').first().selectOption({ index: 1 }); }],
	'alert row ticked': ['/alerts', async (p) => { await p.locator('main tbody input[type=checkbox]').first().check(); }],
	'customer search ah': ['/customers', async (p) => { await p.locator('main input[type=search]').first().fill('ah'); }],
	'case customer lookup': ['/cases/new', async (p) => { await p.locator('main input').first().fill('Grace'); }],
	'audit search': ['/admin/audit', async (p) => { await p.locator('main input').first().fill('SAR'); }],
	'watchlist search': ['/screening/watchlists', async (p) => { await p.locator('main input[type=search]').fill('an'); }],
	'alert note typed': ['/alerts/AL-00006', async (p) => { await p.getByRole('tab', { name: /Notes/ }).click(); await p.locator('main textarea').first().fill('checked twice'); }]
};
const read = (p) => p.evaluate(() => { const h = [...document.querySelectorAll('#svelte-announcer, .toasts')]; h.forEach((e) => (e.style.display = 'none')); const t = document.body.innerText; h.forEach((e) => (e.style.display = '')); return t; });
async function settle(p) { let l = '', n = 0; for (let i = 0; i < 80; i++) { await p.waitForTimeout(100); const t = await read(p); if (t === l) { if (++n > 8) return t; } else n = 0; l = t; } return l; }
const out = {};
for (const base of ['http://localhost:4390', 'http://localhost:4391']) {
	const p = await (await b.newContext({ locale: 'en-US', timezoneId: 'UTC', viewport: { width: 1440, height: 900 } })).newPage();
	await p.clock.install({ time: T });
	await p.goto(base + '/login'); await p.getByLabel('Work email').fill('arjun.mehta@riskguard.demo'); await p.getByLabel('Password').fill('demo123');
	await p.getByRole('button', { name: 'Sign in', exact: true }).click(); await p.waitForURL(/dashboard/); await p.waitForTimeout(1500);
	for (const [k, [r, act]] of Object.entries(S)) {
		await p.clock.setSystemTime(T); await p.goto(base + r); const before = await settle(p);
		try { await act(p); const t = await settle(p); (out[k] ??= []).push(t); if (t === before) console.log('note: no text change', k, base.slice(-4)); } catch (e) { (out[k] ??= []).push('ERR ' + String(e).slice(0, 120)); }
	}
}
for (const [k, [a, z]] of Object.entries(out)) { const x = a.split('\n'), y = z.split('\n'), i = x.findIndex((l, n) => l !== y[n]); console.log(a === z ? (a.startsWith('ERR') ? 'ERR ' : 'same') : 'DIFF', k, a === z ? '' : JSON.stringify([x[i], y[i]])); }
await b.close();
