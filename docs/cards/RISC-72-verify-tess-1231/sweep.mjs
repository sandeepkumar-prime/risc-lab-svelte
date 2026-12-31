// Tess's own sweep, old (4390) against head (4391): node zz-sweep.mjs <mode>
// Storage is made once by the OLD app and given to both; Date is fixed in both; raw innerText compared, no mask
// except the hidden announcer and toasts (display:none) and the framework line, which is reported as a difference.
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const OLD = 'http://localhost:4390', NEW = 'http://localhost:4391';
const T = new Date('2026-11-03T14:37:20Z'); // not the spec's time
const mode = process.argv[2] ?? 'records';
const b = await chromium.launch();
async function ctx(opts = {}) {
	return b.newContext({ locale: 'en-US', timezoneId: 'UTC', viewport: { width: 1440, height: 900 }, ...opts });
}
async function login(email, opts) {
	const c = await ctx(opts); const p = await c.newPage();
	await p.clock.setFixedTime(T);
	await p.goto(OLD + '/login');
	await p.getByLabel('Work email').fill(email);
	await p.getByLabel('Password').fill('demo123');
	await p.getByRole('button', { name: 'Sign in', exact: true }).click();
	await p.waitForURL(/dashboard/);
	await p.waitForFunction(() => localStorage.getItem('riskguard.mockdb'));
	await p.waitForTimeout(1500);
	const s = await p.evaluate(() => ({ l: { ...localStorage }, s: { ...sessionStorage } }));
	await c.close(); return s;
}
const read = (p) => p.evaluate(() => {
	const h = [...document.querySelectorAll('#svelte-announcer, .toasts')]; h.forEach((e) => (e.style.display = 'none'));
	const t = document.body.innerText; h.forEach((e) => (e.style.display = '')); return t;
});
async function settle(p) {
	let last = '', same = 0;
	for (let i = 0; i < 120; i++) { await p.waitForTimeout(100); const t = await read(p); if (t === last && t.trim()) { if (++same >= 7) return t; } else same = 0; last = t; }
	return '(unsettled)\n' + last;
}
async function side(base, stored, routes, opts, act) {
	const out = {};
	const init = (c) => c.addInitScript((st) => { if (sessionStorage.getItem('__z')) return; localStorage.clear(); for (const [k, v] of Object.entries(st.l)) localStorage.setItem(k, v); for (const [k, v] of Object.entries(st.s)) sessionStorage.setItem(k, v); }, stored);
	const work = [...routes];
	await Promise.all([0, 1, 2, 3].map(async () => {
		const c = await ctx(opts); await init(c);
		const p = await c.newPage(); await p.clock.install({ time: T });
		while (work.length) {
			const r = work.shift();
			try {
				await p.clock.setSystemTime(T);
				await p.goto(base + r); out[r] = await settle(p);
				if (act) for (const [k, t] of Object.entries(await act(p, r))) out[r + ' ' + k] = t;
			} catch (e) { out[r] = 'ERR ' + String(e).slice(0, 150); }
		}
		await c.close();
	}));
	return out;
}
let total = 0; const diffs = []; let errs = 0;
function cmp(tag, a, z) {
	for (const k of new Set([...Object.keys(a), ...Object.keys(z)])) {
		total++;
		if (/^(ERR|\(unsettled)/.test(a[k] ?? '') || /^(ERR|\(unsettled)/.test(z[k] ?? '')) errs++;
		if (a[k] !== z[k]) {
			const x = (a[k] ?? '(none)').split('\n'), y = (z[k] ?? '(none)').split('\n');
			const i = x.findIndex((l, n) => l !== y[n]);
			diffs.push({ tag, k, line: i, old: x[i], new: y[i] });
		}
	}
}
const E = { admin: process.env.ADMIN, officer: process.env.OFFICER, analyst: process.env.ANALYST };
const tabs = async (p) => {
	const o = {}; const n = await p.getByRole('tab').count();
	for (let i = 1; i < n; i++) { const t = p.getByRole('tab').nth(i); const nm = (await t.innerText()).replace(/\s+/g, ' '); await t.click(); o['tab ' + nm] = await settle(p); }
	return o;
};
const st = await login(E.admin);
const db = JSON.parse(st.l['riskguard.mockdb']);
const all = JSON.stringify(db);
const ids = (re) => [...new Set(all.match(re) ?? [])].sort();
const R = { alerts: ids(/AL-\d{5}/g), cases: ids(/CS-\d{5}/g), sar: ids(/SAR-\d{5}/g), customers: ids(/\bC1\d{4}\b/g), rules: ids(/\bR0\d\d\b/g) };
console.log(Object.entries(R).map(([k, v]) => k + ' ' + v.length).join(', '));
const pages = ['/dashboard', '/alerts', '/cases', '/cases/new', '/customers', '/customers/onboard', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/rules', '/sar', '/admin', '/admin/audit', '/admin/system', '/nowhere', '/customers/C99999', '/alerts/AL-99999', '/cases/CS-99999', '/sar/SAR-99999', '/rules/R999'];
if (mode === 'records') {
	const routes = Object.entries(R).flatMap(([k, v]) => v.map((i) => `/${k}/${i}`));
	const [a, z] = await Promise.all([side(OLD, st, routes, {}, tabs), side(NEW, st, routes, {}, tabs)]);
	cmp('records', a, z);
} else if (mode === 'env') {
	const some = [...pages, '/alerts/AL-00006', '/cases/CS-02005', '/customers/C10001', '/sar/SAR-00501', '/rules/R001'];
	for (const o of [{ locale: 'de-DE', timezoneId: 'Asia/Kolkata' }, { locale: 'ar-EG', timezoneId: 'America/St_Johns' }, { viewport: { width: 390, height: 800 } }, { viewport: { width: 820, height: 1100 } }])
		for (const who of ['admin', 'analyst']) {
			const s2 = await login(E[who], o);
			const [a, z] = await Promise.all([side(OLD, s2, some, o), side(NEW, s2, some, o)]);
			cmp(who + JSON.stringify(o), a, z);
		}
}
writeFileSync(new URL(`../sweep-${mode}.json`, import.meta.url), JSON.stringify(diffs, null, 1));
console.log('compared', total, 'differ', diffs.length, 'errors/unsettled', errs);
const g = {}; for (const d of diffs) { const k = `${d.old} => ${d.new}`.slice(0, 220); (g[k] ??= []).push(d.tag + ' ' + d.k); }
for (const [k, v] of Object.entries(g).slice(0, 25)) console.log(v.length, v[0], '|', k);
await b.close();
