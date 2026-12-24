// RISC-71 Assess: the old app (risc-lab cba2465) and this app, side by side, over the two navigation faults of RISC-67.
//
// Usage: node docs/cards/RISC-71-sbs/run.mjs <old build folder> <new build folder> <out.json>
//   old build folder: risc-lab's dist/riskguard (npm ci && npm run build); new: this repository's build (npm run build).
// Run it from this repository, after npm ci and npx playwright install chromium. It serves both builds itself (any
// free port, index.html for unknown paths) and drives each in Chromium, one fresh browser context per input.
//
// Per input it records: the address after the action; whether the page was loaded again (a mark on window is lost);
// how many history entries the action added; whether a dialog is open; and after one Back, the address and the search
// box's text. Query strings are compared decoded. Nothing is masked. Not compared: screen content and requests.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium } from '@playwright/test';

const [oldDir, newDir, out] = process.argv.slice(2);
if (!out) {
	console.error('usage: node run.mjs <old build folder> <new build folder> <out.json>');
	process.exit(2);
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = (dir) =>
	new Promise((ok) => {
		const server = createServer((req, res) => {
			const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
			let file = join(dir, path);
			if (!existsSync(file) || statSync(file).isDirectory()) file = join(dir, 'index.html');
			res.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
			res.end(readFileSync(file));
		});
		server.listen(0, '127.0.0.1', () => ok({ server, base: `http://127.0.0.1:${server.address().port}` }));
	});

const EMAIL = { investigator: 'mei.lin@riskguard.demo', admin: 'arjun.mehta@riskguard.demo' };
const fixtures = join(import.meta.dirname, '../../../e2e/fixtures');
const box = (p) => p.locator('main input[type=search], .card input[type=search]').first();
const enter = (text) => async (p) => {
	await box(p).fill(text);
	await box(p).press('Enter');
};
const customerLink = (n) => (p) => p.locator('table tbody tr').nth(n).locator('a[href^="/customers/"]');

const inputs = [];
const add = (name, start, act, persona = 'investigator') => inputs.push({ name, start, act, persona });

// Fault 1: links to a customer on Transactions (and, for comparison, on Cases).
for (const start of ['/transactions', '/transactions?direction=in', '/transactions?sort=amount&dir=asc&page=2'])
	for (const n of [0, 5, 24]) add(`customer link, row ${n + 1}, click`, start, (p) => customerLink(n)(p).click());
add('customer link, Enter key', '/transactions', async (p) => {
	await customerLink(0)(p).focus();
	await p.keyboard.press('Enter');
});
add('row click opens the details', '/transactions', (p) => p.locator('table tbody tr').first().locator('td').first().click());
add('row Enter opens the details', '/transactions', async (p) => {
	await p.locator('table tbody tr').first().focus();
	await p.keyboard.press('Enter');
});
add('customer link in the details', '/transactions', async (p) => {
	await p.locator('table tbody tr').first().locator('td').first().click();
	await p.locator('dl a[href^="/customers/"]').click();
});
// Only a flagged transaction's details have "Related alerts".
for (const label of ['Related alerts', 'Screen counterparty', 'All activity for customer'])
	add(`"${label}" in the details`, '/transactions?flagged=true', async (p) => {
		await p.locator('table tbody tr').first().locator('td').first().click();
		await p.getByRole('dialog').getByRole('link', { name: label }).click();
	});
add('"Re-screen" in the details', '/screening/history', async (p) => {
	await p.locator('table tbody tr').first().locator('td').first().click();
	await p.getByRole('dialog').getByRole('link', { name: 'Re-screen' }).click();
});
add('customer link in the banner', '/transactions?customerId=C10001', (p) => p.locator('.banner a[href^="/customers/"]').click());
add('customer link, click', '/cases', (p) => customerLink(0)(p).click());
add('case link, click', '/cases', (p) => p.locator('table tbody tr a.link-strong').first().click());

// Fault 2: a search with Enter, then one Back. Every list page with a search box in the query string.
const LISTS = [
	['/cases', 'CS-0'],
	['/cases?view=board', 'a'],
	['/cases?status=closed', 'a'],
	['/cases?status=active', 'a'],
	['/transactions', 'a'],
	['/transactions?direction=in', 'a'],
	['/alerts', 'a'],
	['/customers', 'a'],
	['/sar', 'SAR'],
	['/screening/history', 'a'],
	['/admin/audit', 'a']
];
for (const [start, text] of LISTS) {
	const persona = start.startsWith('/admin') ? 'admin' : 'investigator';
	add(`search "${text}" with Enter`, start, enter(text), persona);
	add('Enter in the empty box', start, enter(''), persona);
	add(`search "${text}" with Enter twice`, start, async (p) => {
		await enter(text)(p);
		await p.waitForTimeout(300);
		await box(p).press('Enter');
	}, persona);
}
// An apostrophe, which the browser stores as %27 and both apps write as '.
for (const start of ['/cases', '/alerts', '/transactions', '/customers']) {
	add(`search "o'b" with Enter`, start, enter("o'b"));
	add(`search "o'b" with Enter twice`, start, async (p) => {
		await enter("o'b")(p);
		await p.waitForTimeout(300);
		await box(p).press('Enter');
	});
}
// Addresses the app's own links write, with a filter at its default or a comma, then Enter in the box as it is.
for (const [link, start] of [
	['My open alerts', '/alerts?assignee=me&status=open'],
	['My active cases', '/cases?assignee=me&status=active'],
	['Cases awaiting SAR decision', '/cases?status=pending_review,escalated']
])
	add(`Enter in the empty box after "${link}"`, start, enter(''));
// The same wiring through the case list's other controls: an address equal to the one shown.
add('Table button while on the table', '/cases', (p) => p.getByRole('button', { name: 'Table' }).click());
add('Board button while on the board', '/cases?view=board', (p) => p.getByRole('button', { name: 'Board' }).click());
add('Board button', '/cases', (p) => p.getByRole('button', { name: 'Board' }).click());
add('Status closed', '/cases', (p) => p.getByLabel('Status', { exact: true }).selectOption('closed'));

const decoded = (url) => {
	const u = new URL(url);
	return u.pathname + (u.search ? ` ${JSON.stringify([...u.searchParams])}` : '');
};
async function run(browser, base, input) {
	const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', viewport: { width: 1440, height: 900 } });
	const p = await context.newPage();
	p.setDefaultTimeout(10_000);
	await p.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ contentType: 'application/json', body: readFileSync(join(fixtures, 'countries.json')) }));
	await p.route('https://open.er-api.com/**', (r) => r.fulfill({ contentType: 'application/json', body: readFileSync(join(fixtures, 'fx-latest-usd.json')) }));
	await p.addInitScript(() => {
		if (!localStorage.getItem('riskguard.mocksettings'))
			localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true }));
	});
	try {
		await p.goto(`${base}/login`);
		await p.getByLabel('Work email').fill(EMAIL[input.persona]);
		await p.getByLabel('Password').fill('demo123');
		await p.getByRole('button', { name: 'Sign in', exact: true }).click();
		await p.waitForURL(/\/dashboard/);
		await p.goto(base + input.start);
		await p.locator('table tbody tr, .board__card, app-empty-state').first().waitFor();
		await p.evaluate(() => (window.riscMark = 71));
		const before = await p.evaluate(() => history.length);
		await input.act(p);
		await p.waitForTimeout(700);
		const result = {
			address: decoded(p.url()),
			loadedAgain: (await p.evaluate(() => window.riscMark)) !== 71,
			entriesAdded: (await p.evaluate(() => history.length)) - before,
			dialog: (await p.getByRole('dialog').count()) > 0
		};
		if (result.entriesAdded > 0) {
			await p.goBack();
			await p.waitForTimeout(500);
			result.afterBack = decoded(p.url());
			result.boxAfterBack = (await box(p).count()) ? await box(p).inputValue() : null;
		}
		return result;
	} catch (e) {
		return { failed: String(e.message).split('\n')[0] };
	} finally {
		await context.close();
	}
}

const [oldApp, newApp] = await Promise.all([serve(oldDir), serve(newDir)]);
const browser = await chromium.launch();
const rows = [];
for (const input of inputs) {
	const [was, now] = await Promise.all([run(browser, oldApp.base, input), run(browser, newApp.base, input)]);
	const same = JSON.stringify(was) === JSON.stringify(now);
	rows.push({ name: input.name, start: input.start, same, old: was, new: now });
}
await browser.close();
oldApp.server.close();
newApp.server.close();
writeFileSync(out, `${JSON.stringify(rows, null, '\t')}\n`);
const failed = rows.filter((r) => r.old.failed || r.new.failed);
console.log(`${rows.length} inputs, ${rows.filter((r) => !r.same).length} differ, ${failed.length} could not run`);
for (const r of rows.filter((r) => !r.same || r.old.failed)) console.log(`${r.start} | ${r.name}\n  old ${JSON.stringify(r.old)}\n  new ${JSON.stringify(r.new)}`);
