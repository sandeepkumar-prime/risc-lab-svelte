// Side-by-side of the Transactions page: old (reference build) against new (a build of the card's head or main).
// usage: node sbs.mjs <old base url> <new base url> <out dir>
// For each scenario, both apps start from a fresh signed-in page, run the same user steps, and record:
// the URL query, the h1, the stat cards region, the range label, the table header and every row's cells,
// the main region's text (whitespace collapsed), and for export scenarios the CSV's file name and bytes.
import { chromium } from '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-53/verifier-1/head/node_modules/@playwright/test/index.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [OLD, NEW, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const FIX = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-53/verifier-1/ref/e2e/fixtures';
const countries = readFileSync(join(FIX, 'countries.json'), 'utf8');
const fx = readFileSync(join(FIX, 'fx-latest-usd.json'), 'utf8');
const browser = await chromium.launch();
// The mock ledger is dated relative to now: both sides see the same fixed clock.
const NOW = new Date(process.env.SBS_NOW ?? '2026-12-21T07:00:00Z');

async function open(base, persona = 'priya.sharma@riskguard.demo', viewport = { width: 1440, height: 900 }) {
	const ctx = await browser.newContext({ baseURL: base, locale: 'en-US', timezoneId: 'UTC', viewport, acceptDownloads: true });
	const page = await ctx.newPage();
	await page.clock.setFixedTime(NOW);	await page.route('https://cdn.jsdelivr.net/npm/world-countries@5/countries.json', (r) => r.fulfill({ contentType: 'application/json', body: countries }));
	await page.route('https://open.er-api.com/v6/latest/USD', (r) => r.fulfill({ contentType: 'application/json', body: fx }));
	await page.addInitScript(() => {
		if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true }));
	});
	const errors = [];
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) errors.push(`console: ${m.text()}`); });
	await page.goto('/login');
	await page.getByLabel('Work email').fill(persona);
	await page.getByLabel('Password').fill('demo123');
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
	await page.waitForURL(/\/dashboard/);
	await page.getByRole('button', { name: 'Account menu' }).waitFor();
	return { ctx, page, errors };
}

async function settle(page) {
	await page.waitForTimeout(150);
	await page.waitForFunction(() => {
		const m = document.querySelector('main');
		if (!m) return false;
		const t = m.innerText;
		return /\d+–\d+ of [\d,]+/.test(t) || /No transactions match|went wrong|Could not|error/i.test(t);
	}, null, { timeout: 8000 }).catch(() => {});
	await page.waitForTimeout(150);
}

const norm = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

async function snap(page) {
	const u = new URL(page.url());
	const params = [...u.searchParams.entries()].sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
	return page.evaluate((params) => {
		const n = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
		const main = document.querySelector('main');
		const table = main?.querySelector('table');
		const header = table ? [...table.querySelectorAll('thead th')].map((th) => n(th.innerText)) : null;
		const rows = table ? [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => n(td.innerText)).join(' | ')) : null;
		const range = (main?.innerText.match(/\d+–\d+ of [\d,]+/) ?? [null])[0];
		const h1 = n(document.querySelector('h1')?.innerText);
		const pressed = [...(main?.querySelectorAll('[aria-pressed]') ?? [])].map((b) => `${n(b.innerText)}=${b.getAttribute('aria-pressed')}`);
		const selects = [...(main?.querySelectorAll('select') ?? [])].map((s) => `${s.getAttribute('aria-label') ?? s.id}=${s.value}`);
		const search = [...(main?.querySelectorAll('input[type=search]') ?? [])].map((i) => i.value);
		return { path: location.pathname, params, h1, title: document.title, range, header, rows, pressed, selects, search, main: n(main?.innerText) };
	}, params);
}

async function scenario(base, steps, opts = {}) {
	const { ctx, page, errors } = await open(base, opts.persona, opts.viewport);
	if (opts.settings) await page.evaluate((s) => localStorage.setItem('riskguard.mocksettings', JSON.stringify(s)), opts.settings);
	await page.goto(opts.path ?? '/transactions');
	if (opts.early) {
		// A snapshot while the request is still in flight (loading state).
		await page.waitForTimeout(opts.early);
		const s = await page.evaluate(() => ({ main: (document.querySelector('main')?.innerText ?? '').replace(/\s+/g, ' ').trim(), skeletons: document.querySelectorAll('main [class*=skeleton], main [aria-busy=true]').length, busy: [...document.querySelectorAll('main [aria-busy]')].map((e) => e.getAttribute('aria-busy')) }));
		await ctx.close();
		return { main: s.main, rows: [String(s.skeletons)], pressed: s.busy, errors };
	}
	await settle(page);
	let download = null;
	try {
		for (const step of steps) {
			const r = await step(page);
			if (r && r.download) download = r.download;
			await settle(page);
		}
	} catch (e) {
		const s = await snap(page);
		await ctx.close();
		return { error: String(e.message).split('\n')[0], ...s, errors };
	}
	const s = await snap(page);
	// Deep link: the final URL reopened in a fresh page gives the same view.
	const url = page.url().replace(/^https?:\/\/[^/]+/, '');
	const p2 = await ctx.newPage();
	await p2.clock.setFixedTime(NOW);
	await p2.route('https://cdn.jsdelivr.net/npm/world-countries@5/countries.json', (r) => r.fulfill({ contentType: 'application/json', body: countries }));
	await p2.route('https://open.er-api.com/v6/latest/USD', (r) => r.fulfill({ contentType: 'application/json', body: fx }));
	await p2.goto(url);
	await settle(p2);
	const reload = await snap(p2);
	await ctx.close();
	return { ...s, reloadMain: reload.main, reloadRows: reload.rows, download, errors };
}

const chip = (name) => async (p) => p.getByRole('group', { name: 'Channels' }).getByRole('button', { name, exact: true }).click();
const sel = (label, v) => async (p) => p.getByRole('combobox', { name: label }).selectOption(v);
const quick = (name) => async (p) => p.getByRole('group', { name: 'Quick date ranges' }).getByRole('button', { name }).click();
const sortBy = (col) => async (p) => p.locator('th', { hasText: col }).getByRole('button').click();
const flaggedCard = async (p) => p.getByRole('button', { name: /Flagged by monitoring/ }).click();
const search = (q) => async (p) => { const b = p.getByRole('searchbox', { name: 'Search transactions' }); await b.fill(q); await b.press('Enter'); };
const searchType = (q) => async (p) => { await p.getByRole('searchbox', { name: 'Search transactions' }).fill(q); await p.waitForTimeout(600); };
const clickText = (re) => async (p) => p.getByRole('button', { name: re }).first().click();
const exportCsv = async (p) => {
	const [d] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }), p.getByRole('button', { name: /Export/ }).click()]);
	const path = await d.path();
	const bytes = readFileSync(path);
	await p.waitForTimeout(200);
	const toast = await p.locator('.toasts').innerText().catch(() => null);
	return { download: { name: d.suggestedFilename().replace(/\d{4}-\d{2}-\d{2}/, 'DATE'), sha: (await import('node:crypto')).createHash('sha256').update(bytes).digest('hex'), size: bytes.length, lines: bytes.toString('utf8').split('\n').length, head: bytes.toString('utf8').slice(0, 300), toast: norm(toast) } };
};
const pageSizeSel = (v) => async (p) => { const s = p.locator('main select').filter({ has: p.locator(`option[value="${v}"]`) }).last(); await s.selectOption(String(v)); };
const nextPage = async (p) => p.getByRole('button', { name: /next/i }).first().click();
const lastPage = async (p) => p.getByRole('button', { name: /last/i }).first().click();
const prevPage = async (p) => p.getByRole('button', { name: /prev/i }).first().click();

const CHANNELS = ['WIRE', 'ACH', 'CARD', 'CASH', 'CRYPTO', 'CHECK', 'SWIFT', 'SEPA'];
const COLS = ['Date', 'ID', 'Customer', 'Channel', 'Counterparty', 'Amount'];
const S = {};
S['plain'] = [];
for (const c of CHANNELS) S[`chip ${c}`] = [chip(c)];
S['chip CASH+CRYPTO'] = [chip('CASH'), chip('CRYPTO')];
S['chip CASH+CRYPTO-CASH'] = [chip('CASH'), chip('CRYPTO'), chip('CASH')];
S['chip WIRE+CARD+ACH'] = [chip('WIRE'), chip('CARD'), chip('ACH')];
for (const d of ['in', 'out', '']) S[`dir ${d}`] = [sel('Direction', d)];
for (const f of ['true', 'false', '']) S[`flag ${f}`] = [sel('Monitoring flag', f)];
S['dir in + flag true'] = [sel('Direction', 'in'), sel('Monitoring flag', 'true')];
S['dir out + CRYPTO + flag false'] = [sel('Direction', 'out'), chip('CRYPTO'), sel('Monitoring flag', 'false')];
S['flagged card'] = [flaggedCard];
S['flagged card twice'] = [flaggedCard, flaggedCard];
S['flagged card + flag select false'] = [flaggedCard, sel('Monitoring flag', 'false')];
for (const q of ['Last 7 days', 'Last 30 days', 'Last 90 days']) { S[`quick ${q}`] = [quick(q)]; S[`quick ${q} twice`] = [quick(q), quick(q)]; }
S['quick 7 then 90'] = [quick('Last 7 days'), quick('Last 90 days')];
for (const c of COLS) { S[`sort ${c} x1`] = [sortBy(c)]; S[`sort ${c} x2`] = [sortBy(c), sortBy(c)]; S[`sort ${c} x3`] = [sortBy(c), sortBy(c), sortBy(c)]; }
S['sort Amount then Date'] = [sortBy('Amount'), sortBy('Date')];
for (const q of ['T000466', 't000466', 'Lotus', 'lotus holdings', 'C10001', 'Cobalt', 'qqq-no-such-tx', '   ', 'é', '"', '%', 'USD', 'IR', '1000', 'WIRE']) S[`search ${JSON.stringify(q)}`] = [search(q)];
S['search typed without Enter "Lotus"'] = [searchType('Lotus')];
S['search nonsense then Clear filters'] = [search('qqq-no-such-tx'), clickText(/^Clear filters$/)];
for (const n of [50, 100, 25]) S[`page size ${n}`] = [pageSizeSel(n)];
S['next page'] = [nextPage];
S['next next prev'] = [nextPage, nextPage, prevPage];
S['last page'] = [lastPage];
S['page size 100 + last'] = [pageSizeSel(100), lastPage];
S['next page then chip CASH'] = [nextPage, chip('CASH')];
S['sort Amount + next page'] = [sortBy('Amount'), nextPage];
S['export plain'] = [exportCsv];
S['export CASH flagged'] = [chip('CASH'), flaggedCard, exportCsv];
S['export sort amount'] = [sortBy('Amount'), exportCsv];
S['export search Lotus'] = [search('Lotus'), exportCsv];
S['export page 2 size 50'] = [pageSizeSel(50), nextPage, exportCsv];

const PATHS = {
	'url customerId=C10001': '/transactions?customerId=C10001',
	'url customerId=C10001 Show all': '/transactions?customerId=C10001',
	'url customerId=NOPE': '/transactions?customerId=NOPE',
	'url customerId=': '/transactions?customerId=',
	'url customerId=c10001': '/transactions?customerId=c10001',
	'url flagged=true': '/transactions?flagged=true',
	'url flagged=false': '/transactions?flagged=false',
	'url flagged=maybe': '/transactions?flagged=maybe',
	'url sort=amount': '/transactions?sort=amount',
	'url sort=bogus': '/transactions?sort=bogus',
	'url sort=amount&dir=asc': '/transactions?sort=amount&dir=asc',
	'url sort=amount&dir=bogus': '/transactions?sort=amount&dir=bogus',
	'url page=999': '/transactions?page=999',
	'url page=-1': '/transactions?page=-1',
	'url page=abc': '/transactions?page=abc',
	'url page=2': '/transactions?page=2',
	'url size=7': '/transactions?size=7',
	'url size=100': '/transactions?size=100',
	'url pageSize=100': '/transactions?pageSize=100',
	'url from=notadate': '/transactions?from=notadate',
	'url from=2030-01-01': '/transactions?from=2030-01-01',
	'url to=2000-01-01': '/transactions?to=2000-01-01',
	'url from>to': '/transactions?from=2026-12-01&to=2026-11-01',
	'url direction=in': '/transactions?direction=in',
	'url direction=sideways': '/transactions?direction=sideways',
	'url channel=CASH': '/transactions?channel=CASH',
	'url channels=CASH,CRYPTO': '/transactions?channels=CASH,CRYPTO',
	'url channels=CASH&channels=CRYPTO': '/transactions?channels=CASH&channels=CRYPTO',
	'url channels=BOGUS': '/transactions?channels=BOGUS',
	'url q=Lotus': '/transactions?q=Lotus',
	'url search=Lotus': '/transactions?search=Lotus',
	'url minAmount=100000': '/transactions?minAmount=100000',
	'url min=100000': '/transactions?min=100000',
	'url country=IR': '/transactions?country=IR',
	'url counterpartyCountry=IR': '/transactions?counterpartyCountry=IR'
};
const pathSteps = { 'url customerId=C10001 Show all': [clickText(/^Show all customers$/)] };

const results = [];
const run = async (name, steps, opts) => {
	const [o, n] = [await scenario(OLD, steps, opts), await scenario(NEW, steps, opts)];
	results.push({ name, old: o, new: n });
};
const ONLY = process.argv[5];
if (ONLY !== 'states') for (const [name, steps] of Object.entries(S)) await run(name, steps);
// States: the mock back end failing every call, and slow.
await run('state error', [], { settings: { minLatency: 0, maxLatency: 0, failureRate: 1, persist: true } });
await run('state error then Retry', [clickText(/retry|try again/i)], { settings: { minLatency: 0, maxLatency: 0, failureRate: 1, persist: true } });
await run('state loading at 400 ms', [], { settings: { minLatency: 2500, maxLatency: 2500, failureRate: 0, persist: true }, early: 400 });
await run('state slow then loaded', [], { settings: { minLatency: 800, maxLatency: 800, failureRate: 0, persist: true } });
if (ONLY === 'states') {
	await browser.close();
	writeFileSync(join(OUT, 'detail.json'), JSON.stringify(results, null, 1));
	for (const r of results) console.log(`${r.name}: ${JSON.stringify(r.old.main) === JSON.stringify(r.new.main) && JSON.stringify(r.old.rows) === JSON.stringify(r.new.rows) && JSON.stringify(r.old.errors) === JSON.stringify(r.new.errors) ? 'same' : 'DIFFERS'}`);
	process.exit(0);
}
for (const [name, path] of Object.entries(PATHS)) await run(name, pathSteps[name] ?? [], { path });
// Personas: every role's view of the page.
for (const who of ['daniel.okafor@riskguard.demo', 'mei.lin@riskguard.demo', 'sarah.whitfield@riskguard.demo', 'arjun.mehta@riskguard.demo']) await run(`persona ${who}`, [], { persona: who });
// Phone.
await run('phone plain', [], { viewport: { width: 412, height: 915 } });
await run('phone chip CASH', [chip('CASH')], { viewport: { width: 412, height: 915 } });
await browser.close();

writeFileSync(join(OUT, 'detail.json'), JSON.stringify(results, null, 1));
const fields = ['error', 'path', 'params', 'h1', 'title', 'range', 'header', 'rows', 'pressed', 'selects', 'search', 'main', 'reloadMain', 'reloadRows', 'download', 'errors'];
const lines = [];
let same = 0;
for (const r of results) {
	const diffs = fields.filter((f) => JSON.stringify(r.old[f] ?? null) !== JSON.stringify(r.new[f] ?? null));
	if (diffs.length === 0) same++;
	else lines.push(`${r.name}: differs in ${diffs.join(', ')}`);
}
const summary = `scenarios ${results.length}, identical ${same}, differ ${results.length - same}\n` + lines.join('\n') + '\n';
writeFileSync(join(OUT, 'summary.txt'), summary);
console.log(summary);
