// Sequences after a failed save, and focus after a save: run on the old and the new app, output compared.
import { test, type App } from './support/fixtures';
import type { Page } from '@playwright/test';

test.use({ allowConsoleErrors: true });
const log = (k: string, v: unknown) => console.log(`PROBE2 ${test.info().project.name} ${k}: ${JSON.stringify(v)}`);
const role = (p: Page, n: string) => p.getByRole('combobox', { name: `Role for ${n}` });
const active = (p: Page, n: string) => p.getByRole('checkbox', { name: `Active ${n}` });
const fail = (p: Page, on: boolean) => p.evaluate((v) => { (window as any).__fail = v; }, on);

async function openWith(page: Page, app: App) {
  await page.addInitScript(() => { const r = Math.random; (window as any).__fail = false; Math.random = () => ((window as any).__fail ? 0 : 0.5 + r() / 2); });
  await app.login('admin');
  await app.writeStorage('riskguard.mocksettings', { minLatency: 0, maxLatency: 0, failureRate: 0.2, persist: true });
  await page.goto('/admin');
  await role(page, 'Priya Sharma').waitFor();
}

test('failed role change, then a saved switch on the same row', async ({ page, app }) => {
  await openWith(page, app);
  await fail(page, true);
  await role(page, 'Priya Sharma').selectOption('investigator');
  await page.waitForTimeout(400);
  await fail(page, false);
  await active(page, 'Priya Sharma').uncheck({ force: true });
  await page.getByRole('alertdialog').getByRole('button', { name: 'Deactivate' }).click();
  await page.waitForTimeout(400);
  log('same row', { role: await role(page, 'Priya Sharma').inputValue(), active: await active(page, 'Priya Sharma').isChecked(), muted: await page.locator('tr.is-muted').count() });
});

test('failed role change, then a saved change on another row', async ({ page, app }) => {
  await openWith(page, app);
  await fail(page, true);
  await role(page, 'Priya Sharma').selectOption('investigator');
  await page.waitForTimeout(400);
  await fail(page, false);
  await role(page, 'Daniel Okafor').selectOption('admin');
  await page.waitForTimeout(400);
  log('other row', { failed: await role(page, 'Priya Sharma').inputValue(), saved: await role(page, 'Daniel Okafor').inputValue() });
});

test('focus after a saved and after a failed role change', async ({ page, app }) => {
  await openWith(page, app);
  const at = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName);
  await role(page, 'Priya Sharma').focus();
  await role(page, 'Priya Sharma').selectOption('investigator');
  await page.waitForTimeout(400);
  log('focus after saved', await at());
  await fail(page, true);
  await role(page, 'Mei Lin').focus();
  await role(page, 'Mei Lin').selectOption('analyst');
  await page.waitForTimeout(400);
  log('focus after failed', await at());
});
