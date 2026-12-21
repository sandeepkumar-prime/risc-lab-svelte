// Tess, RISC-51 Verify: old (risc-lab cba2465, ng serve in node:18) against new (PR head, vite preview), black box.
// For each step: the address the page shows, the toolbar's control values, the active view, the visible list (rows,
// board, empty/error state, pagination) and whether "New case" is shown. Usage: node sbs.mjs <oldBase> <newBase> <out.json>
import { chromium } from '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-51/verifier-1/new/node_modules/playwright/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const [, , OLD, NEW, OUT] = process.argv;
const FIX = '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-51/verifier-1/old/e2e/fixtures/';
const USERS = { analyst: 'priya.sharma@riskguard.demo', investigator: 'mei.lin@riskguard.demo', officer: 'sarah.whitfield@riskguard.demo', admin: 'arjun.mehta@riskguard.demo' };

const ADDRESSES = [
	'', '?status=all', '?status=open', '?status=investigating', '?status=pending_review', '?status=escalated', '?status=closed', '?status=sar_filed',
	'?status=bogus', '?status=', '?q=CS-02051', '?q=cs-02051', '?q=a+b', '?q=a%2Bb', '?q=a%20b', '?q=James', '?q=%20James%20', '?q=Rossi&status=all',
	'?q=%25', '?q=a,b;c$d', '?q=%C3%A9', '?q=', '?priority=high', '?priority=critical&status=all', '?type=aml', '?type=fraud&priority=low',
	'?assignee=me', '?assignee=unassigned', '?assignee=U005', '?assignee=U001', '?overdue=true', '?overdue=1', '?overdue=true&status=all',
	'?sort=id&dir=asc', '?sort=id', '?sort=totalAmount', '?sort=customerName&dir=asc', '?sort=priority&dir=asc', '?sort=status', '?sort=dueAt&dir=asc',
	'?sort=bogus', '?dir=sideways', '?dir=asc', '?page=2', '?page=0', '?page=-1', '?page=abc', '?page=99', '?page=2.5', '?pageSize=50', '?pageSize=10&page=3',
	'?pageSize=7', '?pageSize=0', '?status=all&pageSize=100', '?view=board', '?view=board&status=closed', '?view=board&page=2&q=a', '?view=BOARD', '?view=table',
	'?view=board&assignee=me', '?view=board&overdue=true', '?status=all&type=fraud&priority=critical&overdue=true', '?q=zzzz', '?q=zzzz&view=board',
	'?status=open&status=closed', '?foo=bar&status=open', '?q=CS-02051&page=3&sort=id&dir=asc&view=board&pageSize=50'
];

// Interactions: [name, start address, persona, async (page) => void]
const sel = (name) => (p) => p.getByRole('combobox', { name, exact: true });
const search = (p) => p.getByRole('searchbox', { name: 'Search cases' });
const view = (p, n) => p.getByRole('group', { name: 'View' }).getByRole('button', { name: n });
const header = (p, n) => p.locator('table thead th', { hasText: n }).first();
const INTERACTIONS = [
	['type a+b, Enter', '', 'investigator', async (p) => { await search(p).fill('a+b'); await search(p).press('Enter'); }],
	['type "a b", Enter', '', 'investigator', async (p) => { await search(p).fill('a b'); await search(p).press('Enter'); }],
	['type a,b;c$d@:, Enter', '', 'investigator', async (p) => { await search(p).fill('a,b;c$d@:'); await search(p).press('Enter'); }],
	['type CS-02051, Enter, status all', '?status=all', 'investigator', async (p) => { await search(p).fill('CS-02051'); await search(p).press('Enter'); }],
	['type "  Rossi  ", Enter', '?status=all', 'investigator', async (p) => { await search(p).fill('  Rossi  '); await search(p).press('Enter'); }],
	['clear search, Enter', '?q=James&page=2&status=all', 'investigator', async (p) => { await search(p).fill(''); await search(p).press('Enter'); }],
	['type 100%, Enter', '', 'investigator', async (p) => { await search(p).fill('100%'); await search(p).press('Enter'); }],
	['type é&x=1#h, Enter', '', 'investigator', async (p) => { await search(p).fill('é&x=1#h'); await search(p).press('Enter'); }],
	...['open', 'investigating', 'pending_review', 'escalated', 'closed', 'sar_filed', 'all', 'active'].map((v) => [`status ${v}`, '?status=open&page=2&pageSize=10', 'investigator', async (p) => { await sel('Status')(p).selectOption(v); }]),
	...['aml', 'fraud', 'sanctions', 'kyc', ''].map((v) => [`type "${v}"`, '?type=kyc&status=all', 'investigator', async (p) => { await sel('Case type')(p).selectOption(v); }]),
	...['critical', 'high', 'medium', 'low', ''].map((v) => [`priority "${v}"`, '?priority=low&status=all', 'investigator', async (p) => { await sel('Priority')(p).selectOption(v); }]),
	['assignee options listed', '', 'investigator', async () => {}],
	...['me', 'unassigned', 'U004', 'U005', 'U006', 'U007', ''].map((v) => [`assignee "${v}"`, '?assignee=U007&status=all', 'investigator', async (p) => { await sel('Assignee')(p).selectOption(v); }]),
	['overdue on', '', 'investigator', async (p) => { await p.getByRole('checkbox', { name: 'Overdue only' }).click(); }],
	['overdue off', '?overdue=true', 'investigator', async (p) => { await p.getByRole('checkbox', { name: 'Overdue only' }).click(); }],
	...['Case', 'Subject', 'Priority', 'Status', 'Exposure', 'Updated', 'Due'].map((h) => [`sort ${h} once`, '?status=all&page=2', 'investigator', async (p) => { await header(p, h).click(); }]),
	...['Case', 'Updated'].map((h) => [`sort ${h} twice`, '?status=all', 'investigator', async (p) => { await header(p, h).click(); await p.waitForTimeout(400); await header(p, h).click(); }]),
	['sort Type (not sortable)', '', 'investigator', async (p) => { await header(p, 'Type').click(); }],
	['next page', '?status=all', 'investigator', async (p) => { await p.getByRole('button', { name: 'Next page' }).click(); }],
	['next then previous', '?status=all', 'investigator', async (p) => { await p.getByRole('button', { name: 'Next page' }).click(); await p.waitForTimeout(400); await p.getByRole('button', { name: 'Previous page' }).click(); }],
	...['10', '50', '100', '20'].map((v) => [`rows per page ${v}`, '?status=all&page=2', 'investigator', async (p) => { await sel('Rows per page')(p).selectOption(v); }]),
	['view board', '?status=closed&page=2&q=a', 'investigator', async (p) => { await view(p, 'Board').click(); }],
	['view board then table', '?status=closed', 'investigator', async (p) => { await view(p, 'Board').click(); await p.waitForTimeout(400); await view(p, 'Table').click(); }],
	['view table when table', '?page=2', 'investigator', async (p) => { await view(p, 'Table').click(); }],
	['clear filters, table', '?q=zzzz&type=aml&status=all&sort=id', 'investigator', async (p) => { await p.getByRole('button', { name: 'Clear filters' }).click(); }],
	['clear filters, board', '?q=zzzz&type=aml&view=board', 'investigator', async (p) => { await p.getByRole('button', { name: 'Clear filters' }).click(); }],
	['open case link', '?status=all', 'investigator', async (p) => { await p.locator('table tbody tr').first().getByRole('link').first().click(); }],
	['open customer link', '?status=all', 'investigator', async (p) => { await p.locator('table tbody tr').first().getByRole('link').nth(1).click(); }],
	['open board card', '?view=board', 'investigator', async (p) => { await p.locator('.board__card').first().click(); }],
	['new case link', '', 'investigator', async (p) => { await p.getByRole('link', { name: 'New case' }).click(); }],
	['back after two changes', '', 'investigator', async (p) => { await sel('Priority')(p).selectOption('high'); await p.waitForTimeout(400); await sel('Case type')(p).selectOption('aml'); await p.waitForTimeout(400); await p.goBack(); }],
	['analyst list', '', 'analyst', async () => {}],
	['officer list', '', 'officer', async () => {}],
	['admin list', '', 'admin', async () => {}],
	['analyst assignee me', '?assignee=me&status=all', 'analyst', async () => {}],
	['officer board', '?view=board', 'officer', async () => {}],
];

async function snap(page) {
	await page.waitForTimeout(500);
	return page.evaluate(() => {
		const main = document.querySelector('main') ?? document.body;
		const val = (n) => { const e = main.querySelector(`[aria-label="${n}"]`); return e ? (e.tagName === 'SELECT' ? e.value : e.value) : null; };
		const opts = (n) => { const e = main.querySelector(`select[aria-label="${n}"]`); return e ? [...e.options].map((o) => `${o.value}=${o.textContent.trim()}`) : null; };
		const active = [...main.querySelectorAll('[aria-label="View"] button')].map((b) => `${b.textContent.trim()}:${b.classList.contains('is-active')}`);
		const rows = [...main.querySelectorAll('table tbody tr')].map((r) => [...r.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim()).join(' | '));
		const heads = [...main.querySelectorAll('table thead th')].map((th) => `${th.innerText.trim()}[${th.getAttribute('aria-sort') ?? ''}]`);
		const board = [...main.querySelectorAll('.board__col')].map((c) => c.innerText.replace(/\s+/g, ' ').trim());
		const cardLinks = [...main.querySelectorAll('.board__card')].map((a) => a.getAttribute('href'));
		const rowLinks = [...main.querySelectorAll('table tbody tr a')].map((a) => a.getAttribute('href'));
		const pag = main.querySelector('.pagination')?.innerText.replace(/\s+/g, ' ').trim() ?? null;
		const empty = main.querySelector('.empty-state, app-empty-state')?.innerText.replace(/\s+/g, ' ').trim() ?? null;
		const err = main.querySelector('app-error-state, .error-state')?.innerText.replace(/\s+/g, ' ').trim() ?? null;
		const overdue = main.querySelector('input[type=checkbox]')?.checked ?? null;
		const h1 = document.querySelector('h1')?.innerText.trim() ?? null;
		return {
			url: location.pathname + location.search, h1,
			q: val('Search cases'), status: val('Status'), type: val('Case type'), priority: val('Priority'), assignee: val('Assignee'), rpp: val('Rows per page'), overdue,
			statusOpts: opts('Status'), assigneeOpts: opts('Assignee'),
			active, heads, rows, board, cardLinks, rowLinks, pag, empty, err,
			newCase: [...document.querySelectorAll('a')].some((a) => a.textContent.trim() === 'New case'),
		};
	});
}

async function run(base) {
	const browser = await chromium.launch();
	const out = {};
	const ctxFor = async (persona) => {
		const ctx = await browser.newContext({ baseURL: base, locale: 'en-US', timezoneId: 'UTC', viewport: { width: 1440, height: 900 } });
		const page = await ctx.newPage();
		await page.route('https://cdn.jsdelivr.net/npm/world-countries@5/countries.json', (r) => r.fulfill({ contentType: 'application/json', body: readFileSync(FIX + 'countries.json', 'utf8') }));
		await page.route('https://open.er-api.com/v6/latest/USD', (r) => r.fulfill({ contentType: 'application/json', body: readFileSync(FIX + 'fx-latest-usd.json', 'utf8') }));
		await page.addInitScript(() => { if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true })); });
		const errors = [];
		page.on('pageerror', (e) => errors.push(e.message));
		page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_/.test(m.text())) errors.push(m.text()); });
		await page.goto('/login');
		await page.getByLabel('Work email').fill(USERS[persona]);
		await page.getByLabel('Password').fill('demo123');
		await page.getByRole('button', { name: 'Sign in', exact: true }).click();
		await page.waitForURL(/\/dashboard/);
		return { ctx, page, errors };
	};
	for (const a of ADDRESSES) {
		const { ctx, page, errors } = await ctxFor('investigator');
		await page.goto('/cases' + a);
		const s = await snap(page);
		out[`address ${a || '(none)'}`] = { ...s, errors };
		await ctx.close();
	}
	for (const [name, start, persona, act] of INTERACTIONS) {
		const { ctx, page, errors } = await ctxFor(persona);
		await page.goto('/cases' + start);
		await page.waitForTimeout(500);
		let failed = null;
		try { await act(page); } catch (e) { failed = String(e.message).split('\n')[0]; }
		const s = await snap(page);
		out[`do ${name}`] = { ...s, failed, errors };
		await ctx.close();
	}
	await browser.close();
	return out;
}

const [o, n] = await Promise.all([run(OLD), run(NEW)]);
const diffs = [];
for (const k of Object.keys(o)) {
	for (const f of Object.keys(o[k])) {
		if (JSON.stringify(o[k][f]) !== JSON.stringify(n[k][f])) diffs.push({ step: k, field: f, old: o[k][f], new: n[k][f] });
	}
}
writeFileSync(OUT, JSON.stringify({ steps: Object.keys(o).length, diffs, old: o, new: n }, null, 1));
console.log(`steps ${Object.keys(o).length}, differing fields ${diffs.length}`);
for (const d of diffs) console.log(`${d.step} :: ${d.field}\n  old ${JSON.stringify(d.old).slice(0, 300)}\n  new ${JSON.stringify(d.new).slice(0, 300)}`);
