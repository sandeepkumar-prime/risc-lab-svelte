// What the old page does where the reference's specs do not look: failed writes, a failed load, a slow write.
import { test, type App } from './support/fixtures';
import type { Page } from '@playwright/test';

test.use({ allowConsoleErrors: true });
const log = (k: string, v: unknown) => console.log(`PROBE ${k}: ${JSON.stringify(v)}`);
const role = (p: Page, n: string) => p.getByRole('combobox', { name: `Role for ${n}` });
const active = (p: Page, n: string) => p.getByRole('checkbox', { name: `Active ${n}` });

async function openWith(page: Page, app: App, settings: object) {
  await page.addInitScript(() => { const r = Math.random; (window as any).__fail = false; Math.random = () => ((window as any).__fail ? 0 : 0.5 + r() / 2); });
  await app.login('admin');
  await app.writeStorage('riskguard.mocksettings', settings);
  await page.goto('/admin');
}

test('markup', async ({ page, app }) => {
  await app.open('admin', '/admin');
  await role(page, 'Priya Sharma').waitFor();
  log('main text (admin)', await page.locator('main').innerText());
  log('title', await page.title());
  log('role options', await role(page, 'Priya Sharma').locator('option').evaluateAll((o) => o.map((x) => [(x as HTMLOptionElement).value, x.textContent])));
  log('active tab', await page.locator('.tabs__tab--active').allInnerTexts());
});

test('failed writes', async ({ page, app }) => {
  await openWith(page, app, { minLatency: 0, maxLatency: 0, failureRate: 0.2, persist: true });
  await role(page, 'Priya Sharma').waitFor();
  await page.evaluate(() => ((window as any).__fail = true));
  await role(page, 'Priya Sharma').selectOption('investigator');
  await page.waitForTimeout(500);
  log('failed role change', { shown: await role(page, 'Priya Sharma').inputValue(), disabled: await role(page, 'Priya Sharma').isDisabled(), toasts: await page.locator('.toasts').innerText() });
  await active(page, 'Tom Becker').check({ force: true });
  await page.waitForTimeout(500);
  log('failed reactivate', { checked: await active(page, 'Tom Becker').isChecked(), muted: await page.locator('tr.is-muted').count() });
  await active(page, 'Daniel Okafor').uncheck({ force: true });
  await page.getByRole('alertdialog').getByRole('button', { name: 'Deactivate' }).click();
  await page.waitForTimeout(500);
  log('failed deactivate', { checked: await active(page, 'Daniel Okafor').isChecked(), muted: await page.locator('tr.is-muted').count() });
  const db = await app.readStorage<{ users: { name: string; role: string; active: boolean }[] }>('riskguard.mockdb');
  log('stored', db?.users?.map((u) => [u.name, u.role, u.active]));
});

test('failed load and retry', async ({ page, app }) => {
  await app.login('admin');
  await app.writeStorage('riskguard.mocksettings', { minLatency: 0, maxLatency: 0, failureRate: 0.2, persist: true });
  await page.addInitScript(() => { const r = Math.random; (window as any).__fail = true; Math.random = () => ((window as any).__fail ? 0 : 0.5 + r() / 2); });
  await page.goto('/admin');
  await page.waitForTimeout(800);
  log('failed load', { main: await page.locator('main').innerText(), toasts: await page.locator('.toasts').innerText() });
  await page.evaluate(() => ((window as any).__fail = false));
  await page.locator('main').getByRole('button').first().click();
  await page.waitForTimeout(500);
  log('after retry', { rows: await page.locator('table').first().locator('tbody tr').count() });
});

test('slow write', async ({ page, app }) => {
  await openWith(page, app, { minLatency: 600, maxLatency: 600, failureRate: 0, persist: true });
  await page.getByRole('heading', { name: 'Permission matrix' }).waitFor(); // the two apps mount at different speeds
  log('loading', { skeleton: await page.locator('app-skeleton').count(), matrix: await page.getByRole('heading', { name: 'Permission matrix' }).count() });
  await role(page, 'Priya Sharma').waitFor();
  await role(page, 'Priya Sharma').selectOption('investigator');
  log('in flight', { select: await role(page, 'Priya Sharma').isDisabled(), box: await active(page, 'Priya Sharma').isDisabled(), otherSelect: await role(page, 'Daniel Okafor').isDisabled() });
  // A second write while the first is in flight: one busyId, so the first row is freed at once.
  await role(page, 'Daniel Okafor').selectOption('investigator');
  log('two in flight', { first: await role(page, 'Priya Sharma').isDisabled(), second: await role(page, 'Daniel Okafor').isDisabled() });
  await page.waitForTimeout(1500);
  log('settled', { toasts: await page.locator('.toasts').innerText(), first: await role(page, 'Priya Sharma').inputValue(), second: await role(page, 'Daniel Okafor').inputValue() });
});

test('officer view', async ({ page, app }) => {
  await app.open('officer', '/admin');
  await page.locator('table').first().locator('tbody tr').first().waitFor();
  log('main text (officer)', await page.locator('main').innerText());
});
