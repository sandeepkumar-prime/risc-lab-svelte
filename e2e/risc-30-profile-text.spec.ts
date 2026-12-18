// RISC-30 AC5: the profile reads as in the old app. For five seeded customers (C10001, low risk; C10020, critical
// with a sanctions match; the first PEP without a sanctions match; the first with an overdue review; the first
// other medium-risk customer, with its accounts removed so it has none), the visible text of the page's main landmark (header, banners, side card) on every tab is
// compared, line by line, with the old build's (risc-lab cba2465), captured into
// e2e/fixtures/risc-30-profile-text.json by this same spec with AC5_CAPTURE=1 and BASE_URL at the old build.
// Both builds run on the same fixed clock, in UTC and en-US, with the same FX and countries fixtures, signed in
// as the compliance officer (who sees every action). Nothing is masked.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from './support/fixtures';

const GOLDEN = join(__dirname, 'fixtures', 'risc-30-profile-text.json');
const NOW = new Date('2026-11-20T10:00:00Z');
const TABS = ['Overview', 'Risk assessment', 'Accounts', 'KYC documents', 'Alerts', 'Cases'];

interface SeedCustomer {
	id: string;
	pep: boolean;
	sanctionsHit: boolean;
	accounts: unknown[];
	nextReviewAt: string;
	riskLevel: string;
}

type Capture = { picks: Record<string, string>; text: Record<string, Record<string, string[]>> };

function lines(text: string): string[] {
	return text
		.split('\n')
		.map((l) => l.replace(/\s+/g, ' ').trim())
		.filter(Boolean);
}

test.describe('AC5 the profile reads as in the old app', () => {
	test('AC5 the profile text of five customers on every tab matches the old build', async ({ page, app }) => {
		test.setTimeout(120_000);
		await page.clock.setFixedTime(NOW);
		await app.login('officer');

		// Signing in writes to the mock database, which stores itself 300 ms later.
		await expect.poll(() => app.readStorage('riskguard.mockdb'), { message: 'the mock database is stored' }).not.toBeNull();
		const db = (await app.readStorage<{ customers: SeedCustomer[] }>('riskguard.mockdb'))!;
		const customers = db.customers;
		const taken = new Set(['C10001', 'C10020']);
		const first = (ok: (c: SeedCustomer) => boolean) => {
			const found = customers.find((c) => !taken.has(c.id) && ok(c));
			expect(found, 'a seeded customer of this kind').toBeTruthy();
			taken.add(found!.id);
			return found!.id;
		};
		const picks: Record<string, string> = {
			low: 'C10001',
			sanctions: 'C10020',
			pep: first((c) => c.pep && !c.sanctionsHit),
			overdue: first((c) => Date.parse(c.nextReviewAt) < NOW.getTime()),
			noAccounts: first((c) => c.riskLevel === 'medium' && !c.pep && !c.sanctionsHit)
		};
		// The seed has no customer without accounts (only a blocked onboarding makes one), so the fifth customer's
		// accounts are removed in the stored data, the same way for both builds, before any profile opens.
		customers.find((c) => c.id === picks.noAccounts)!.accounts = [];
		await app.writeStorage('riskguard.mockdb', db);

		const text: Capture['text'] = {};
		for (const [kind, id] of Object.entries(picks)) {
			await page.goto(`/customers/${id}`);
			await expect(app.heading(/./)).toBeVisible();
			text[kind] = {};
			for (const tab of TABS) {
				await page.getByRole('tab', { name: new RegExp(`^${tab}`) }).click();
				await expect(page.getByRole('tab', { name: new RegExp(`^${tab}`) })).toHaveAttribute('aria-selected', 'true');
				if (tab === 'Accounts') await expect(page.getByText(/Converted at (live|fallback) FX rates/)).toBeVisible();
				text[kind][tab] = lines(await page.getByRole('main').innerText());
			}
		}

		const capture: Capture = { picks, text };
		if (process.env['AC5_CAPTURE'] === '1') {
			writeFileSync(GOLDEN, JSON.stringify(capture, null, '\t') + '\n');
			return;
		}
		expect(existsSync(GOLDEN), `${GOLDEN} holds the old build's capture`).toBe(true);
		const old = JSON.parse(readFileSync(GOLDEN, 'utf8')) as Capture;
		expect(picks, 'the same five customers as the old capture').toEqual(old.picks);
		for (const kind of Object.keys(old.text)) {
			for (const tab of TABS) expect.soft(text[kind][tab], `${kind} (${picks[kind]}), ${tab}`).toEqual(old.text[kind][tab]);
		}
	});
});
