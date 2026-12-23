// RISC-62 Plan: when the old system page refreshes its counts, storage size and theme, and a few audit filter
// states the reference's specs do not reach. Prints values; asserts nothing.
import { test } from './support/fixtures';

test.use({ allowConsoleErrors: true });
const log = (k: string, v: unknown) => console.log(`PLAN ${k}: ${JSON.stringify(v)}`);

test('system: when the values refresh', async ({ page, app }) => {
	await app.open('admin', '/admin/system');
	await page.getByText('47 countries').waitFor();
	const dl = async () => (await page.locator('dl').innerText()).replace(/\s+/g, ' ');
	const counts = async () => (await page.locator('.kv-grid').innerText()).replace(/\s+/g, ' ');
	log('first', await dl());
	await page.getByRole('button', { name: 'Switch to dark theme' }).click();
	log('theme toggled', await dl());
	await page.getByRole('checkbox').uncheck();
	log('persist unticked, not applied', await dl());
	await page.getByRole('button', { name: 'Apply settings' }).click();
	log('persist off applied', await dl());
	await page.getByRole('checkbox').check();
	await page.getByRole('button', { name: 'Apply settings' }).click();
	log('persist on applied, at once', await dl());
	await page.mouse.move(5, 5);
	await page.waitForTimeout(600);
	log('persist on applied, 600 ms later', await dl());
	// Another tab changes the stored data: nothing in this page causes a redraw by itself.
	await page.waitForTimeout(6000);
	const other = await page.context().newPage();
	await other.goto('/login');
	await other.evaluate(() => localStorage.setItem('riskguard.mockdb', 'x'.repeat(10240)));
	await page.waitForTimeout(1000);
	log('changed in another tab, idle 1 s', await dl());
	await page.getByRole('button', { name: 'Instant' }).click();
	log('then a click on a button', await dl());
	log('counts', await counts());
});

test('system: open before the first save, and slow public APIs', async ({ page, app }) => {
	await app.login('admin');
	await page.evaluate(() => localStorage.removeItem('riskguard.mockdb'));
	await page.route(/jsdelivr|er-api/, async (r) => {
		await new Promise((f) => setTimeout(f, 1500));
		await r.fallback();
	});
	await page.goto('/admin/system');
	await page.locator('.source-list').waitFor();
	log('sources while loading', (await page.locator('.source-list').innerText()).replace(/\s+/g, ' '));
	await page.getByText('47 countries').waitFor();
	log('sources loaded', (await page.locator('.source-list').innerText()).replace(/\s+/g, ' '));
});

test('audit: filter states', async ({ page, app }) => {
	await app.open('admin', '/admin/audit?actor=Mei%20Lin');
	await app.rows().first().waitFor();
	const user = page.getByRole('combobox', { name: 'User' });
	const box = page.getByRole('searchbox', { name: 'Search audit trail' });
	log('deep link user', await user.inputValue());
	await box.fill('typed');
	await page.getByRole('combobox', { name: 'Record type' }).selectOption('case');
	await page.waitForTimeout(400);
	log('typed text not submitted, after a type change', { url: new URL(page.url()).search, box: await box.inputValue() });
	await page.getByRole('button', { name: 'Clear' }).click();
	await page.waitForTimeout(400);
	log('after Clear', { url: new URL(page.url()).search, box: await box.inputValue(), user: await user.inputValue() });
	await page.goto('/admin/audit?entityType=nonsense&actor=Nobody&other=1');
	await page.waitForTimeout(500);
	log('unknown values', { type: await page.getByRole('combobox', { name: 'Record type' }).inputValue(), user: await user.inputValue(), empty: await page.getByText('No audit entries match').count(), pager: await page.locator('.pagination').count() });
	await page.goto('/admin/audit?pageSize=50&other=1');
	await app.rows().first().waitFor();
	await page.getByRole('button', { name: 'Next page' }).click();
	await page.waitForTimeout(400);
	log('unknown parameter after next page', new URL(page.url()).search);
	const links: Record<string, string | null> = {};
	for (const t of ['alert', 'case', 'customer', 'sar', 'rule', 'screening', 'user', 'session']) {
		await page.goto(`/admin/audit?entityType=${t}`);
		await page.waitForTimeout(300);
		const a = page.locator('tbody tr a').first();
		links[t] = (await a.count()) ? await a.getAttribute('href') : null;
	}
	log('record links', links);
});
