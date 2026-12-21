// Tess, RISC-51 Verify: regenerate the golden's addresses and filters from the old app running in a browser (ng serve,
// dev mode), calling the live CaseListComponent's own update()/clearFilters() through window.ng, and reading the
// address bar as raw bytes. Compare with the committed golden. Usage: node golden-check.mjs <oldBase> <golden.json>
import { chromium } from '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-51/verifier-1/new/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';

const [, , OLD, GOLDEN] = process.argv;
const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: OLD });
const page = await ctx.newPage();
await page.addInitScript(() => { if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true })); });
await page.goto('/login');
await page.getByLabel('Work email').fill('mei.lin@riskguard.demo');
await page.getByLabel('Password').fill('demo123');
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.waitForURL(/\/dashboard/);

const comp = () => page.evaluate(() => { const c = window.ng.getComponent(document.querySelector('app-case-list')); return { ...c.filters }; });
let bad = 0, n = 0;
for (const a of g.addresses) {
	await page.goto('/cases' + a.search);
	await page.waitForSelector('app-case-list');
	await page.waitForTimeout(150);
	const f = await comp();
	n++;
	if (JSON.stringify(f) !== JSON.stringify(a.filters)) { bad++; console.log(`DIFF address ${a.name}: old ${JSON.stringify(f)} golden ${JSON.stringify(a.filters)}`); }
}
for (const c of g.changes) {
	await page.goto('/cases' + c.from);
	await page.waitForSelector('app-case-list');
	await page.waitForTimeout(150);
	const before = await comp();
	await page.evaluate(([action, patch]) => { const c = window.ng.getComponent(document.querySelector('app-case-list')); action === 'clearFilters' ? c.clearFilters() : c.update(patch); }, [c.action, c.patch]);
	await page.waitForTimeout(200);
	const raw = await page.evaluate(() => location.search.replace(/^\?/, ''));
	const after = await comp();
	n++;
	const ok = raw === c.address.raw && JSON.stringify(before) === JSON.stringify(c.before) && JSON.stringify(after) === JSON.stringify(c.filters);
	if (!ok) { bad++; console.log(`DIFF change ${c.name}: old raw ${JSON.stringify(raw)} golden ${JSON.stringify(c.address.raw)}; after ${JSON.stringify(after)} vs ${JSON.stringify(c.filters)}`); }
}
console.log(`checked ${n} golden entries against the live old app: ${n - bad} same, ${bad} differ`);
await browser.close();
