// node focus-probe.mjs <baseURL>: settled focus 500 ms after each confirm dialog opens, and after it closes
import { chromium } from 'playwright';
const browser = await chromium.launch();
const runs = [
	['officer', 'CS-02051', 'Submit for QA review'], ['officer', 'CS-02051', 'Close (no action)'],
	['officer', 'CS-02053', 'Return to investigator'], ['officer', 'CS-02053', 'Escalate for SAR'], ['officer', 'CS-02053', 'Approve closure'],
	['officer', 'CS-02042', 'Mark SAR filed'], ['officer', 'CS-02042', 'Close without SAR'], ['officer', 'CS-02010', 'Close case'], ['officer', 'CS-02007', 'Reopen case'],
	['investigator', 'CS-02001', 'REMOVE']
];
const emails = { officer: 'sarah.whitfield@riskguard.demo', investigator: 'mei.lin@riskguard.demo' };
const act = (page) => page.evaluate(() => { const a = document.activeElement; return a.tagName + (a.closest('[role=alertdialog]') ? ':in' : ':out') + ':' + (a.getAttribute('aria-label') || a.innerText || '').trim().slice(0, 30); });
for (const [who, id, label] of runs) {
	const context = await browser.newContext({ baseURL: process.argv[2], locale: 'en-US', timezoneId: 'UTC' });
	await context.addInitScript(() => { if (!localStorage.getItem('riskguard.mocksettings')) localStorage.setItem('riskguard.mocksettings', JSON.stringify({ minLatency: 0, maxLatency: 0, failureRate: 0, persist: true })); });
	const page = await context.newPage();
	await page.goto('/login');
	await page.getByLabel('Work email').fill(emails[who]);
	await page.getByLabel('Password').fill('demo123');
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
	await page.waitForURL(/dashboard/);
	await page.goto('/cases/' + id);
	await page.getByRole('heading', { level: 1, name: id }).waitFor();
	if (label === 'REMOVE') { await page.getByRole('tab', { name: /Evidence/ }).click(); await page.getByRole('button', { name: /^Remove / }).first().click(); }
	else await page.getByRole('main').getByRole('button', { name: label, exact: true }).click();
	await page.getByRole('alertdialog').waitFor();
	await page.waitForTimeout(500);
	const open = await act(page);
	await page.keyboard.press('Escape');
	await page.waitForTimeout(400);
	const closed = await act(page);
	const still = await page.getByRole('alertdialog').count();
	console.log(`${id} ${label}\topen=${open}\tafterEscape=${closed}\tdialogLeft=${still}`);
	await context.close();
}
await browser.close();
