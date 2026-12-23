// What the old audit and system pages do where the reference's specs do not look. Prints values; asserts nothing.
import { readFileSync } from 'fs';
import { test } from './support/fixtures';

test.use({ allowConsoleErrors: true });
const log = (k: string, v: unknown) => console.log(`PROBE ${k}: ${JSON.stringify(v)}`);
const failing = () => {
	const r = Math.random;
	(window as any).__fail = true;
	Math.random = () => ((window as any).__fail ? 0 : 0.5 + r() / 2);
};

test('audit: text, title, options', async ({ page, app }) => {
	await app.open('admin', '/admin/audit');
	await app.rows().first().waitFor();
	log('audit title', await page.title());
	log('audit head', await page.locator('table thead').innerText());
	log('audit first row', await app.rows().first().innerText());
	log('audit when tooltip', await app.rows().first().locator('td').first().getAttribute('title'));
	log('audit rows', await app.rows().count());
	log('audit range', await app.rangeLabel().innerText());
	log('audit types', await page.getByRole('combobox', { name: 'Record type' }).locator('option').allInnerTexts());
	log('audit users', await page.getByRole('combobox', { name: 'User' }).locator('option').allInnerTexts());
});

test('audit: address', async ({ page, app }) => {
	await app.open('admin', '/admin/audit?page=2&pageSize=50&entityType=alert');
	await app.rows().first().waitFor();
	log('deep link', { range: await app.rangeLabel().innerText(), type: await page.getByRole('combobox', { name: 'Record type' }).inputValue() });
	await page.getByRole('combobox', { name: 'User' }).selectOption('System');
	await page.waitForTimeout(500);
	log('after a filter', { url: page.url().replace(/^.*478\d/, ''), text: (await page.locator('main').innerText()).slice(-200) });
	await page.goto('/admin/audit?page=9999');
	await page.waitForTimeout(500);
	log('page past the end', (await page.locator('main').innerText()).slice(-300));
	await page.goto('/admin/audit?page=abc&pageSize=7');
	await page.waitForTimeout(500);
	log('odd values', { rows: await app.rows().count(), size: await page.locator('main select').last().inputValue() });
});

test('audit: export', async ({ page, app }) => {
	await app.open('admin', '/admin/audit?entityType=alert&page=2');
	await app.rows().first().waitFor();
	const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export page' }).click()]);
	const text = readFileSync((await d.path())!, 'utf8');
	log('export', { name: d.suggestedFilename(), lines: text.split('\n').length, head: text.split('\n')[0], endsWithNewline: text.endsWith('\n') });
});

test('audit: failed load and retry', async ({ page, app }) => {
	await app.login('admin');
	await app.writeStorage('riskguard.mocksettings', { minLatency: 0, maxLatency: 0, failureRate: 0.2, persist: true });
	await page.addInitScript(failing);
	await page.goto('/admin/audit');
	await page.waitForTimeout(800);
	log('audit failed load', { main: await page.locator('main').innerText(), users: await page.getByRole('combobox', { name: 'User' }).locator('option').count() });
	await page.evaluate(() => ((window as any).__fail = false));
	await page.getByRole('button', { name: 'Try again' }).click();
	await page.waitForTimeout(500);
	log('audit after retry', { rows: await app.rows().count(), users: await page.getByRole('combobox', { name: 'User' }).locator('option').count() });
});

test('system: text', async ({ page, app }) => {
	await app.open('admin', '/admin/system');
	await page.getByText('47 countries').waitFor();
	log('system title', await page.title());
	log('system text', await page.locator('main').innerText());
});

test('system: officer', async ({ page, app }) => {
	await app.open('officer', '/admin/system');
	await page.getByText('47 countries').waitFor();
	log('officer apply enabled', await page.getByRole('button', { name: 'Apply settings' }).isEnabled());
	log('officer reset enabled', await page.getByRole('button', { name: 'Reset' }).isEnabled());
});

test('system: apply', async ({ page, app }) => {
	await app.open('admin', '/admin/system');
	await page.getByRole('button', { name: 'Flaky' }).click();
	log('stored before apply', await app.readStorage('riskguard.mocksettings'));
	await page.getByRole('button', { name: 'Apply settings' }).click();
	await page.waitForTimeout(200);
	log('flaky', { toast: await page.locator('.toasts').innerText(), stored: await app.readStorage('riskguard.mocksettings') });
	await page.getByRole('button', { name: 'Instant' }).click();
	await page.getByLabel('Min latency (ms)').fill('');
	await page.getByLabel('Max latency (ms)').fill('');
	log('empty fields', { enabled: await page.getByRole('button', { name: 'Apply settings' }).isEnabled() });
	await page.getByRole('button', { name: 'Apply settings' }).click();
	await page.waitForTimeout(200);
	log('empty applied', await app.readStorage('riskguard.mocksettings'));
	await page.getByRole('checkbox').uncheck();
	await page.getByRole('button', { name: 'Apply settings' }).click();
	await page.waitForTimeout(500);
	log('persist off', { stored: await app.readStorage('riskguard.mocksettings'), dbKept: (await app.readStorage('riskguard.mockdb')) !== null });
});

test('system: reset', async ({ page, app }) => {
	await app.open('admin', '/admin/system');
	await page.getByRole('button', { name: 'Reset' }).click();
	log('reset question', await page.getByRole('alertdialog').innerText());
	await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
	log('after cancel', { dbKept: (await app.readStorage('riskguard.mockdb')) !== null });
	await page.getByRole('button', { name: 'Reset' }).click();
	await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Reset and reload' }).click()]);
	await page.waitForTimeout(800);
	log('after reset', { path: new URL(page.url()).pathname, dbStored: (await app.readStorage('riskguard.mockdb')) !== null, text: (await page.locator('main').innerText()).match(/Audit entries\s+[\d,]+/i) });
});
