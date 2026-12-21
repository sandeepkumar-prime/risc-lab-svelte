// node upload-probe.mjs <baseURL>: upload a 777-byte file on CS-02051 and print what the mock stored and the list shows
import { chromium } from 'playwright';
const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: process.argv[2], locale: 'en-US', timezoneId: 'UTC' });
await context.addInitScript(() => { if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true })); });
const page = await context.newPage();
await page.goto('/login');
await page.getByLabel('Work email').fill('mei.lin@riskguard.demo');
await page.getByLabel('Password').fill('demo123');
await page.getByRole('button', { name: 'Sign in', exact: true }).click();
await page.waitForURL(/dashboard/);
await page.goto('/cases/CS-02051');
await page.getByRole('tab', { name: /Evidence/ }).click();
await page.locator('input[type=file]').setInputFiles({ name: 'probe.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(777 * 1024) });
await page.waitForTimeout(800);
const doc = await page.evaluate(() => JSON.parse(localStorage.getItem('riskguard.mockdb')).cases.find((c) => c.id === 'CS-02051').documents);
console.log(JSON.stringify(doc.map((d) => ({ name: d.name, size: d.size }))));
console.log((await page.getByRole('main').innerText()).split('\n').filter((l) => /probe|KB|MB| B /.test(l)).join(' / '));
await browser.close();
