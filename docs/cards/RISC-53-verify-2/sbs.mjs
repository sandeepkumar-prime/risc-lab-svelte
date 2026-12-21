// Tess (Verify, RISC-53): side-by-side of /transactions between two running builds.
// node sbs.mjs <label> <baseURL> <outFile> <locale> <timezone> <e2eFixturesDir>
import { chromium } from '../head/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const [label, base, outFile, locale, timezoneId, fixtures] = process.argv.slice(2);
const inputs = readFileSync(new URL(process.env.INPUTS ?? './inputs.txt', import.meta.url), 'utf8').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: base, locale, timezoneId, viewport: { width: 1440, height: 900 }, acceptDownloads: true });
await context.route('https://cdn.jsdelivr.net/npm/world-countries@5/countries.json', (r) => r.fulfill({ contentType: 'application/json', body: readFileSync(join(fixtures, 'countries.json'), 'utf8') }));
await context.route('https://open.er-api.com/v6/latest/USD', (r) => r.fulfill({ contentType: 'application/json', body: readFileSync(join(fixtures, 'fx-latest-usd.json'), 'utf8') }));
await context.addInitScript(() => {
	if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true }));
});
const page = await context.newPage();
// The seed is generated relative to now: freeze Date for both builds at the same instant.
await page.clock.setFixedTime(new Date(process.env.FIXED_TIME ?? '2026-12-21T10:00:00.000Z'));
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) errors.push('console: ' + m.text()); });

await page.goto('/login');
await page.getByLabel('Work email').fill('priya.sharma@riskguard.demo');
await page.getByLabel('Password').fill('demo123');
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.waitForURL(/\/dashboard/);
if (process.env.FAILRATE) await page.evaluate((f) => localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: Number(f), persist: true })), process.env.FAILRATE);

const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
async function settle() {
	await page.getByRole('heading', { level: 1, name: 'Transactions' }).waitFor({ timeout: 10000 });
	await Promise.race([
		page.getByText(/^\s*\d+–\d+ of [\d,]+\s*$/).first().waitFor({ timeout: 8000 }),
		page.getByText('No transactions match').waitFor({ timeout: 8000 }),
		page.getByRole('alert').first().waitFor({ timeout: 8000 })
	]).catch(() => {});
	await page.waitForTimeout(250);
}
async function snapshot() {
	return page.evaluate(() => {
		const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
		const byLabel = (t) => {
			const el = [...document.querySelectorAll('main *')].find((e) => e.children.length === 0 && norm(e.textContent) === t);
			return el ? norm(el.parentElement.innerText) : null;
		};
		const btn = (re) => [...document.querySelectorAll('button')].find((b) => re.test(norm(b.innerText)));
		const range = [...document.querySelectorAll('main *')].find((e) => /^\d+–\d+ of [\d,]+$/.test(norm(e.textContent)) && e.children.length === 0);
		const sel = (name) => { const s = [...document.querySelectorAll('select')].find((x) => x.getAttribute('aria-label') === name); return s ? s.value : null; };
		const chips = [...document.querySelectorAll('[role=group][aria-label=Channels] button')].map((b) => norm(b.innerText) + '=' + b.getAttribute('aria-pressed'));
		const sb = document.querySelector('input[type=search]');
		const exp = btn(/Export/);
		const banner = [...document.querySelectorAll('main *')].find((e) => /^Showing transactions for customer/.test(norm(e.textContent)) && norm(e.textContent).length < 120);
		const rows = [...document.querySelectorAll('table tbody tr')].map((r) => norm(r.innerText));
		const heads = [...document.querySelectorAll('table thead th')].map((h) => norm(h.innerText) + '|' + (h.getAttribute('aria-sort') ?? ''));
		const empty = /No transactions match/.test(document.body.innerText);
		const alert = [...document.querySelectorAll('[role=alert]')].map((a) => norm(a.innerText)).filter(Boolean);
		const sizeSel = [...document.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === '100'));
		const flaggedBtn = btn(/Flagged by monitoring/);
		return {
			url: location.pathname + location.search,
			matching: byLabel('Matching transactions'),
			inflow: byLabel('Total inflow'),
			outflow: byLabel('Total outflow'),
			flagged: flaggedBtn ? norm(flaggedBtn.innerText) : null,
			range: range ? norm(range.textContent) : null,
			clear: btn(/^Clear \(\d+\)$/) ? norm(btn(/^Clear \(\d+\)$/).innerText) : null,
			direction: sel('Direction'),
			flag: sel('Monitoring flag'),
			search: sb ? sb.value : null,
			chips,
			exportDisabled: exp ? exp.disabled : null,
			exportText: exp ? norm(exp.innerText) : null,
			banner: banner ? norm(banner.textContent) : null,
			empty,
			alert,
			pageSize: sizeSel ? sizeSel.value : null,
			heads,
			rows
		};
	});
}
async function csv() {
	const exp = page.getByRole('button', { name: /Export/ });
	if (await exp.isDisabled()) return { disabled: true };
	const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), exp.click()]);
	const buf = readFileSync(await dl.path());
	const toast = await page.locator('.toasts').innerText({ timeout: 5000 }).catch(() => '');
	await page.waitForTimeout(100);
	return { name: dl.suggestedFilename().replace(/\d{4}-\d{2}-\d{2}/, 'DATE'), bytes: buf.length, sha: createHash('sha256').update(buf).digest('hex').slice(0, 16), head: buf.subarray(0, 300).toString('utf8'), toast: norm(toast) };
}

const out = {};
for (const q of inputs) {
	const wantCsv = q.endsWith(' #csv');
	const [query, action] = q.replace(/ #csv$/, '').split(' >> ');
	errors.length = 0;
	try {
		await page.goto('/transactions' + (query === '-' ? '' : '?' + query));
		await settle();
		const r = { load: await snapshot() };
		if (action) {
			for (const step of action.split(' ; ')) {
				const [kind, arg] = step.split(':');
				if (kind === 'chip') await page.getByRole('group', { name: 'Channels' }).getByRole('button', { name: arg, exact: true }).click();
				else if (kind === 'range') await page.getByRole('group', { name: 'Quick date ranges' }).getByRole('button', { name: arg }).click();
				else if (kind === 'sort') await page.locator('th', { hasText: arg }).getByRole('button').click();
				else if (kind === 'dirsel') await page.getByRole('combobox', { name: 'Direction' }).selectOption(arg);
				else if (kind === 'flagsel') await page.getByRole('combobox', { name: 'Monitoring flag' }).selectOption(arg);
				else if (kind === 'search') { const b = page.getByRole('searchbox', { name: 'Search transactions' }); await b.fill(arg); await b.press('Enter'); }
				else if (kind === 'kpi') await page.getByRole('button', { name: /Flagged by monitoring/ }).click();
				else if (kind === 'clear') await page.getByRole('button', { name: /^Clear \(\d+\)$/ }).click();
				else if (kind === 'clearfilters') await page.getByRole('button', { name: 'Clear filters' }).click();
				else if (kind === 'allcust') await page.getByRole('button', { name: 'Show all customers' }).click();
				else if (kind === 'next') await page.getByRole('button', { name: /Next/ }).click();
				else if (kind === 'size') await page.locator('select').filter({ has: page.locator('option[value="100"]') }).selectOption(arg);
				await page.waitForTimeout(300);
				await settle();
			}
			r.after = await snapshot();
		}
		if (wantCsv) r.csv = await csv();
		r.errors = [...errors];
		out[q] = r;
	} catch (e) {
		out[q] = { fail: String(e.message).split('\n')[0], errors: [...errors] };
	}
}
writeFileSync(outFile, JSON.stringify(out, null, 1));
await browser.close();
console.log(label, Object.keys(out).length, 'inputs');
