// When does the confirm dialog's comment box get focus? node focus.mjs <base> ; and the Investigator list during a slow load.
import { createRequire } from 'node:module';
const require = createRequire('/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/t4/head/package.json');
const { chromium } = require('playwright');
const base = process.argv[2];
const b = await chromium.launch();
const c = await b.newContext({ baseURL: base });
await c.addInitScript(() => {
	if (!localStorage.getItem('riskguard.mocksettings'))
		localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true }));
});
const p = await c.newPage();
await p.goto('/login');
await p.getByLabel('Work email').fill('sarah.whitfield@riskguard.demo');
await p.getByLabel('Password').fill('demo123');
await p.getByRole('button', { name: 'Sign in', exact: true }).click();
await p.waitForURL(/dashboard/);
const res = [];
const pairs = process.argv[3] === 'inv' ? [] : [['CS-02051', 'Submit for QA review'], ['CS-02051', 'Close (no action)'], ['CS-02053', 'Return to investigator'], ['CS-02053', 'Escalate for SAR']];
for (const [id, label] of pairs) {
	for (let i = 0; i < 5; i++) {
		await p.goto(`/cases/${id}`);
		await p.getByRole('heading', { level: 1, name: id }).waitFor();
		await p.getByRole('button', { name: label, exact: true }).click();
		await p.getByRole('alertdialog').waitFor();
		const t = [];
		for (const ms of [0, 50, 200, 600]) {
			if (ms) await p.waitForTimeout(ms);
			t.push(await p.evaluate(() => document.activeElement?.tagName));
		}
		res.push(`${id} ${label}: ${t.join(',')}`);
		await p.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
	}
}
console.log(res.join('\n'));
// Investigator list while a slow back end loads the page.
await p.evaluate(() => localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 1500, maxLatency: 1500, failureRate: 0, persist: true })));
await p.goto('/cases/CS-02051');
await p.getByRole('heading', { level: 1, name: 'CS-02051' }).waitFor({ timeout: 10000 });
for (const ms of [0, 300, 800, 1600, 3200]) {
	if (ms) await p.waitForTimeout(ms);
	const s = await p.getByLabel('Investigator').evaluate((e) => `${e.value} [${[...e.options].map((o) => o.value).join(',')}] disabled=${e.disabled}`);
	console.log('investigator +', ms, s);
}
await b.close();
