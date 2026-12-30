// Lists every button, tab and summary in main on every page and record, for one role. Usage: node sweep.mjs <base> <role> <out>
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire('/mnt/d/projects/AI-Labs/prime-plugin-test/risc/risc-lab-migration-programme/.prime/tmp/RISC-72/work/package.json');
const { chromium } = require('playwright');
const [base, role, out] = process.argv.slice(2);
const EMAIL = { admin: 'arjun.mehta@riskguard.demo', officer: 'sarah.whitfield@riskguard.demo', analyst: 'priya.sharma@riskguard.demo' };
const PAGES = ['/dashboard', '/alerts', '/cases', '/cases/new', '/customers', '/customers/onboard', '/transactions', '/screening', '/screening/history', '/screening/watchlists', '/rules', '/sar', '/admin', '/admin/audit', '/admin/system', '/customers/C99999', '/nowhere'];
const b = await chromium.launch(); const ctx = await b.newContext({ baseURL: base, viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' }); const page = await ctx.newPage();
await page.goto('/login');
await page.getByLabel('Work email').fill(EMAIL[role]);
await page.getByLabel('Password').fill('demo123');
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.waitForURL(/dashboard/); await page.waitForTimeout(800); await page.evaluate(() => localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true })));
const db = JSON.parse(await page.evaluate(() => localStorage.getItem('riskguard.mockdb')));
const routes = [...PAGES.map((p) => [p, '-'])];
for (const a of db.alerts) routes.push([`/alerts/${a.id}`, a.status]);
for (const c of db.cases) routes.push([`/cases/${c.id}`, c.status]);
for (const s of db.sars) routes.push([`/sar/${s.id}`, s.status]);
for (const c of db.customers) routes.push([`/customers/${c.id}`, `${c.kycStatus}/${c.type}`]);
for (const r of db.rules) routes.push([`/rules/${r.id}`, r.enabled ? 'enabled' : 'disabled']);
const res = [];
for (const [route, status] of routes) {
  await page.goto(route);
  let last = '', same = 0;
  for (let i = 0; i < 40 && same < 4; i++) { await page.waitForTimeout(150); const t = await page.evaluate(() => document.body.innerText); if (t === last && t.trim()) same++; else same = 0; last = t; }
  const ctrls = await page.evaluate(() => [...document.querySelectorAll('main button, main [role=tab], main summary')].filter((e) => e.offsetParent !== null || e.getClientRects().length).map((e) => ({ name: (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' '), disabled: !!e.disabled || e.getAttribute('aria-disabled') === 'true' })));
  res.push({ route, status, url: new URL(page.url()).pathname, ctrls });
}
writeFileSync(out, JSON.stringify(res));
console.log(role, res.length);
await b.close();
