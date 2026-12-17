// RISC-16, added in Build after the blind review: two behaviours of the old alert list that AC2 and AC3 carry
// and that no other test saw (docs/cards/RISC-16.md, "Build, after the blind review"). The card's own tests
// in e2e/risc-16-queue.spec.ts are unchanged. The mock API's latency is minLatency + Math.random() *
// (maxLatency - minLatency), so holding Math.random from sessionStorage lets the test choose how long the
// next request takes: 'risc16.random' 0 answers at once, 1 takes SLOW ms.
import type { Page } from '@playwright/test';
import { expect, STORAGE_KEYS, test } from './support/fixtures';

const SLOW = 3000;

async function holdLatency(page: Page): Promise<void> {
	await page.addInitScript(
		([key, slow]) => {
			localStorage.setItem(key as string, JSON.stringify({ minLatency: 0, maxLatency: slow, failureRate: 0, persist: true }));
			Math.random = () => Number(sessionStorage.getItem('risc16.random') ?? '0');
		},
		[STORAGE_KEYS.settings, SLOW] as const
	);
}
const slowNext = (page: Page) => page.evaluate(() => sessionStorage.setItem('risc16.random', '1'));
const fastNext = (page: Page) => page.evaluate(() => sessionStorage.setItem('risc16.random', '0'));

test.describe('RISC-16 alert queue, after review', () => {
	test('AC2 a newer load replaces an older one still on its way, whose answer never shows', async ({ page, app }) => {
		await holdLatency(page);
		await app.open('analyst', '/alerts');
		await expect(app.rangeLabel()).toHaveText(/of 108$/);
		await slowNext(page);
		await page.getByRole('combobox', { name: 'Priority' }).selectOption('critical');
		await expect(page.locator('.table-wrap.is-loading')).toBeVisible();
		await fastNext(page);
		await page.getByRole('combobox', { name: 'Priority' }).selectOption('high');
		await expect(app.rangeLabel()).toHaveText(/of 47$/);
		await expect(page.locator('.table-wrap.is-loading')).toHaveCount(0);
		// Past the older (critical) load's answer: the list still shows the newer one.
		await page.waitForTimeout(SLOW + 1000);
		await expect(app.rangeLabel()).toHaveText(/of 47$/);
		expect(new URL(page.url()).searchParams.get('priority')).toBe('high');
	});

	test('AC3 the bulk dialog\'s Assign button is disabled and reads "Assigning…" while the request runs', async ({ page, app }) => {
		await holdLatency(page);
		await app.open('analyst', '/alerts');
		await expect(app.rangeLabel()).toHaveText(/of 108$/);
		await page.getByRole('checkbox', { name: 'Select AL-00051' }).check();
		await page.getByRole('button', { name: 'Assign…' }).click();
		const modal = app.dialog('Assign selected alerts');
		await modal.getByRole('combobox', { name: 'Assignee' }).selectOption('U003');
		await slowNext(page);
		await modal.getByRole('button', { name: 'Assign', exact: true }).click();
		const busy = modal.getByRole('button', { name: 'Assigning…', exact: true });
		await expect(busy).toBeVisible();
		await expect(busy).toBeDisabled();
		await expect(modal.getByRole('button', { name: 'Assign', exact: true })).toHaveCount(0);
		await fastNext(page);
		await expect(app.toast('1 alert(s) updated.')).toBeVisible({ timeout: SLOW + 5000 });
		await expect(modal).toHaveCount(0);
	});
});
