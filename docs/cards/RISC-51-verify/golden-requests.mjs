// Tess, RISC-51 Verify: the golden's list requests, regenerated from the live old app: wrap the singleton old
// CaseService's HttpClient.get, navigate with the old Router to each golden address (and after each change), and read
// the HttpParams the old code built, as the wire string (params.toString()) and decoded pairs.
import { chromium } from '/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-51/verifier-1/new/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';

const [, , OLD, GOLDEN] = process.argv;
const g = JSON.parse(readFileSync(GOLDEN, 'utf8'));
const browser = await chromium.launch();
const page = await (await browser.newContext({ baseURL: OLD })).newPage();
await page.addInitScript(() => { if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true })); });
await page.goto('/login');
await page.getByLabel('Work email').fill('mei.lin@riskguard.demo');
await page.getByLabel('Password').fill('demo123');
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.waitForURL(/\/dashboard/);
await page.goto('/cases');
await page.waitForSelector('app-case-list');
await page.evaluate(() => {
	const c = window.ng.getComponent(document.querySelector('app-case-list'));
	window.__reqs = [];
	const http = c.cases.http;
	const orig = http.get.bind(http);
	http.get = (url, opts) => { if (url === '/api/cases') window.__reqs.push({ raw: opts.params.toString(), params: opts.params.keys().map((k) => [k, opts.params.get(k)]) }); return orig(url, opts); };
});
const nav = (url) => page.evaluate(async (u) => { const c = window.ng.getComponent(document.querySelector('app-case-list')); window.__reqs = []; await c.router.navigateByUrl(u); }, url);
const last = () => page.evaluate(() => window.__reqs.at(-1));
let bad = 0, n = 0;
const cmp = (name, got, want) => { n++; if (!got || got.raw !== want.raw || JSON.stringify(got.params) !== JSON.stringify(want.params)) { bad++; console.log(`DIFF ${name}: old ${JSON.stringify(got)} golden ${JSON.stringify(want)}`); } };
for (const a of g.addresses) {
	await nav('/cases?__=' + n); // force a fresh navigation so an identical address still loads
	await nav('/cases' + a.search);
	await page.waitForTimeout(100);
	cmp(`address ${a.name}`, await last(), a.request);
}
for (const c of g.changes) {
	await nav('/cases?__=' + n);
	await nav('/cases' + c.from);
	await page.waitForTimeout(100);
	await page.evaluate(([action, patch]) => { const c = window.ng.getComponent(document.querySelector('app-case-list')); window.__reqs = []; action === 'clearFilters' ? c.clearFilters() : c.update(patch); }, [c.action, c.patch]);
	await page.waitForTimeout(200);
	const got = await last();
	// An update that leaves the address unchanged makes no new request in the old app; the golden then holds the request for that address.
	if (!got) { n++; const same = c.address.raw === c.from.replace(/^\?/, ''); console.log(`note ${c.name}: no new request (address unchanged: ${same})`); if (!same) bad++; continue; }
	cmp(`change ${c.name}`, got, c.request);
}
console.log(`checked ${n} golden requests against the live old app: ${n - bad} same or unchanged, ${bad} differ`);
await browser.close();
