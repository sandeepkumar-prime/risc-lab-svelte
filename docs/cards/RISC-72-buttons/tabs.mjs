// For every record of one detail page type, clicks each tab and lists the buttons in main. Usage: node tabs.mjs <base> <kind> <out>
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('/mnt/d/projects/AI-Labs/prime-plugin-test/risc/risc-lab-migration-programme/.prime/tmp/RISC-72/work/package.json');
const { chromium } = require('playwright');
const [base, kind, out] = process.argv.slice(2);
const b = await chromium.launch(); const ctx = await b.newContext({ baseURL: base, viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' }); const page = await ctx.newPage();
await page.goto('/login'); await page.getByLabel('Work email').fill('arjun.mehta@riskguard.demo'); await page.getByLabel('Password').fill('demo123');
await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await page.waitForURL(/dashboard/); await page.waitForTimeout(800); await page.evaluate(() => localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true })));
const db = JSON.parse(await page.evaluate(() => localStorage.getItem('riskguard.mockdb')));
const recs = { alerts: db.alerts.map((r) => [`/alerts/${r.id}`, r.status]), cases: db.cases.map((r) => [`/cases/${r.id}`, r.status]), customers: db.customers.map((r) => [`/customers/${r.id}`, `${r.kycStatus}/${r.type}`]) }[kind];
const settle = async () => { let last = '', same = 0; for (let i = 0; i < 40 && same < 4; i++) { await page.waitForTimeout(120); const t = await page.evaluate(() => document.querySelector('main')?.innerText ?? ''); if (t === last && t.trim()) same++; else same = 0; last = t; } };
const ctrls = () => page.evaluate(() => [...document.querySelectorAll('main button, main [role=tab], main summary')].filter((e) => e.getClientRects().length).map((e) => ({ name: (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' '), disabled: !!e.disabled })));
const res = [];
for (const [route, status] of recs) {
  await page.goto(route); await settle();
  const tabs = await page.locator('main [role=tab]').allInnerTexts();
  for (let i = 1; i < tabs.length; i++) {
    await page.locator('main [role=tab]').nth(i).click(); await settle();
    res.push({ route, status, tab: tabs[i].trim().replace(/\s+/g, ' '), ctrls: await ctrls() });
  }
}
writeFileSync(out, JSON.stringify(res)); console.log(kind, res.length);
await b.close();
