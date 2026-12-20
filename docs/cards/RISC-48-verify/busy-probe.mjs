// While Draft SAR is in flight (mock latency 1.5 s): are Draft SAR and the transition buttons disabled, and does a
// second click make a second SAR? node busy-probe.mjs <baseURL>
import { createRequire } from 'node:module';
const require = createRequire('/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-48/verifier-1/r2/head/package.json');
const { chromium } = require('@playwright/test');
const base = process.argv[2];
const browser = await chromium.launch();
const ctx = await browser.newContext({ baseURL: base, viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.route(/jsdelivr|er-api/, (r) => r.abort());
await page.addInitScript(() => {
	if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true }));
});
await page.goto('/login');
await page.getByLabel('Work email').fill('mei.lin@riskguard.demo');
await page.getByLabel('Password').fill('demo123');
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.getByRole('button', { name: 'Account menu' }).waitFor();
await page.evaluate(() => localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 1500, maxLatency: 1500, failureRate: 0, persist: true })));
await page.goto('/cases/CS-02051');
await page.getByRole('heading', { level: 1, name: 'CS-02051' }).waitFor({ timeout: 15000 });
await page.waitForTimeout(2000);
const state = () =>
	page.evaluate(() =>
		[...document.querySelectorAll('main button')]
			.filter((b) => /Draft SAR|Submit for QA review|Close \(no action\)/.test(b.textContent))
			.map((b) => `${b.textContent.replace(/\s+/g, ' ').trim()}:${b.disabled ? 'disabled' : 'enabled'}`)
	);
const before = await state();
await page.getByRole('button', { name: 'Draft SAR' }).click();
await page.waitForTimeout(150);
const during = await state();
await page.getByRole('button', { name: 'Draft SAR' }).click({ force: true, timeout: 1000 }).catch(() => {});
await page.waitForURL(/\/sar\//, { timeout: 10000 }).catch(() => {});
await page.waitForTimeout(2500);
await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
await page.waitForTimeout(800);
const sars = await page.evaluate(() => (JSON.parse(localStorage.getItem('riskguard.mockdb') || '{"sars":[]}').sars || []).filter((s) => s.caseId === 'CS-02051').map((s) => s.id));
console.log(JSON.stringify({ base, before, during, url: page.url().replace(base, ''), sarsForCase: sars }));
await browser.close();
