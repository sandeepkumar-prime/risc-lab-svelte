// RISC-69, AC2: a Back that the pending-changes guard cancels is no navigation. The old router (risc-lab cba2465,
// scrollPositionRestoration 'top') scrolled only on NavigationEnd, so a Back the CanDeactivate guard refused left the
// window where it was. On a form with unsaved edits, Back asks "Discard unsaved changes?"; Cancel keeps the person on
// the form, and the window must stay where they had scrolled to, not jump to the top. Runs in the main config's desktop
// project, in a short window so every form can scroll.
import type { Page } from '@playwright/test';
import { expect, test } from './support/fixtures';

type Persona = 'investigator' | 'officer' | 'analyst';

interface GuardedForm {
	name: string;
	/** The page the form is opened from, in the app, so that Back is a navigation SvelteKit can hold. */
	from: string;
	persona: Persona;
	/** The link on `from` that opens the form. */
	link: string;
	form: RegExp;
	/** Makes the form dirty. */
	edit: (page: Page) => Promise<void>;
}

const forms: GuardedForm[] = [
	{
		name: '/cases/new',
		from: '/cases',
		persona: 'investigator',
		link: 'a[href="/cases/new"]',
		form: /\/cases\/new$/,
		edit: (page) => page.getByLabel('Title *').fill('Something worth keeping')
	},
	{
		name: '/rules/R001',
		from: '/rules',
		persona: 'officer',
		link: 'a[href="/rules/R001"]',
		form: /\/rules\/R001$/,
		edit: (page) => page.getByRole('spinbutton').first().fill('20000')
	},
	{
		name: '/customers/onboard',
		from: '/customers',
		persona: 'analyst',
		link: 'a[href="/customers/onboard"]',
		form: /\/customers\/onboard$/,
		edit: (page) => page.getByLabel('Full legal name *').fill('Half Finished')
	}
];

const SHORT = { width: 1440, height: 400 };
const top = (page: Page) => page.evaluate(() => window.scrollY);

for (const { name, from, persona, link, form, edit } of forms) {
	test(`AC2 a Back the leave guard cancels keeps the scroll on ${name}`, async ({ page, app }) => {
		await page.setViewportSize(SHORT);
		await app.open(persona, from);
		// A click by script: an in-app navigation, so Back to `from` is one the guard can hold.
		await page.locator(link).first().evaluate((a: HTMLElement) => a.click());
		await expect(page).toHaveURL(form);
		await edit(page);
		await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
		const kept = await top(page);
		expect(kept, 'the form can scroll').toBeGreaterThan(0);

		await page.goBack();
		const dlg = app.confirmDialog('Discard unsaved changes?');
		await expect(dlg).toBeVisible();
		await dlg.getByRole('button', { name: 'Cancel' }).evaluate((b: HTMLElement) => b.click());
		await expect(dlg).toHaveCount(0);
		await expect(page).toHaveURL(form);

		// Past any timer a navigation rule would use.
		await page.waitForTimeout(1000);
		expect(await top(page), 'the window stays where it was').toBe(kept);
	});
}
