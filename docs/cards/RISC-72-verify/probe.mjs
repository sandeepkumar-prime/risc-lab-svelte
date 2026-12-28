// Tess's own side-by-side probe for RISC-72: every route x 3 personas x 2 sizes, old app vs new app.
// Usage: node probe.mjs <baseURL> <out.json>
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(process.env.PW_FROM);
const { chromium, devices } = require('playwright');

const [base, out] = process.argv.slice(2);
const NOW = new Date('2026-12-20T10:00:00Z');
const SEED = new Date('2026-12-20T10:00:30Z');
const USERS = {
	officer: 'sarah.whitfield@riskguard.demo',
	admin: 'arjun.mehta@riskguard.demo',
	analyst: 'priya.sharma@riskguard.demo',
	investigator: 'mei.lin@riskguard.demo'
};
const ROUTES = ['/dashboard', '/alerts', '/alerts/AL-00051', '/alerts/AL-00006', '/cases', '/cases/CS-02051', '/cases/CS-02005',
	'/cases/new', '/customers', '/customers/C10001', '/customers/C10020', '/customers/onboard', '/transactions', '/screening',
	'/screening/history', '/screening/watchlists', '/rules', '/rules/R001', '/rules/R002', '/sar', '/sar/SAR-00501',
	'/sar/SAR-00528', '/customers/C99999', '/nowhere', '/admin', '/admin/audit', '/admin/system'];
const SIZES = { desktop: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }, mobile: devices['Pixel 7'] };

async function text(page) {
	return page.evaluate(() => {
		document.querySelectorAll('#svelte-announcer, .toasts').forEach((e) => (e.style.display = 'none'));
		return document.body.innerText
			.split('Angular 15 · NgModules · RxJS 7').join('[FW]')
			.split('SvelteKit 3 · Svelte 5').join('[FW]');
	});
}
async function settle(page) {
	let last = null, same = 0;
	for (let i = 0; i < 80; i++) {
		await page.clock.runFor(250);
		await page.waitForTimeout(50);
		const t = await text(page);
		if (t === last && t.trim()) { if (++same >= 4) return t; } else same = 0;
		last = t;
	}
	return 'UNSETTLED\n' + last;
}

const browser = await chromium.launch();
const result = {};
for (const [size, dev] of Object.entries(SIZES)) {
	for (const [who, email] of Object.entries(USERS)) {
		for (const route of ROUTES) {
			const ctx = await browser.newContext({ ...dev, baseURL: base, locale: 'en-US', timezoneId: 'UTC' });
			const page = await ctx.newPage();
			const key = `${size} ${who} ${route}`;
			try {
				await page.clock.install({ time: NOW });
				await page.clock.pauseAt(SEED);
				await page.goto('/login');
				await page.getByLabel('Work email').waitFor();
				await page.getByLabel('Work email').fill(email);
				await page.getByLabel('Password').fill('demo123');
				await page.getByRole('button', { name: 'Sign in', exact: true }).click();
				for (let i = 0; i < 100; i++) {
					const ok = /\/dashboard/.test(page.url()) && (await page.evaluate(() => localStorage.getItem('riskguard.mockdb') !== null));
					if (ok) break;
					await page.clock.runFor(100);
				}
				await page.clock.resume();
				if (new URL(page.url()).pathname !== route) await page.goto(route);
				await settle(page);
				result[key] = await settle(page);
			} catch (e) {
				result[key] = 'ERROR ' + e.message.split('\n')[0];
			}
			await ctx.close();
		}
	}
}
await browser.close();
writeFileSync(out, JSON.stringify(result, null, 1));
console.log('states', Object.keys(result).length);
