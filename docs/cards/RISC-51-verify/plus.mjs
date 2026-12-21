// Tess, RISC-51 Verify: the + in the search, with a seeded case whose title holds "a+b" so the result tells.
// Also: does the old app rewrite a + in the address on another, already-ported page (/alerts, /customers)?
import { chromium } from '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-51/verifier-1/new/node_modules/playwright/index.mjs';

const [, , OLD, NEW] = process.argv;

async function run(base) {
	const browser = await chromium.launch();
	const ctx = await browser.newContext({ baseURL: base, locale: 'en-US', timezoneId: 'UTC' });
	const page = await ctx.newPage();
	await page.addInitScript(() => { if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true })); });
	await page.goto('/login');
	await page.getByLabel('Work email').fill('mei.lin@riskguard.demo');
	await page.getByLabel('Password').fill('demo123');
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
	await page.waitForURL(/\/dashboard/);
	await page.goto('/cases?status=all');
	await page.waitForTimeout(800);
	const seeded = await page.evaluate(() => {
		const db = JSON.parse(localStorage.getItem('riskguard.mockdb'));
		const c = db.cases.find((x) => x.id === 'CS-02051');
		c.title = 'Probe a+b wire';
		const d = db.cases.find((x) => x.id === 'CS-02052');
		d.title = 'Probe a b wire';
		localStorage.setItem('riskguard.mockdb', JSON.stringify(db));
		return Object.keys(db);
	});
	const res = { seeded };
	const rows = async () => { await page.waitForTimeout(600); return page.evaluate(() => [...document.querySelectorAll('table tbody tr td:first-child a')].map((a) => a.textContent.trim())); };
	for (const typed of ['a+b', 'a b', '+', 'Probe a+b', 'a%2Bb']) {
		await page.goto('/cases?status=all');
		await page.waitForTimeout(600);
		const box = page.getByRole('searchbox', { name: 'Search cases' });
		await box.fill(typed);
		await box.press('Enter');
		const r = await rows();
		res[`typed ${typed}`] = { url: await page.evaluate(() => location.search), rows: r };
		await page.reload();
		res[`typed ${typed}, reload`] = { url: await page.evaluate(() => location.search), rows: await rows(), box: await box.inputValue() };
	}
	for (const addr of ['/cases?status=all&q=a+b', '/cases?status=all&q=a%2Bb', '/alerts?q=a+b', '/customers?q=a+b', '/cases/new?x=a+b']) {
		await page.goto(addr);
		await page.waitForTimeout(800);
		res[`address ${addr}`] = { url: await page.evaluate(() => location.pathname + location.search), rows: await rows() };
	}
	await browser.close();
	return res;
}

const [o, n] = await Promise.all([run(OLD), run(NEW)]);
for (const k of Object.keys(o)) console.log(`${JSON.stringify(o[k]) === JSON.stringify(n[k]) ? 'same' : 'DIFF'} ${k}\n  old ${JSON.stringify(o[k])}\n  new ${JSON.stringify(n[k])}`);
