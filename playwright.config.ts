import { defineConfig, devices } from '@playwright/test';

// The reference's shape: port 4317 (or BASE_URL when set), desktop and mobile
// projects, en-US and UTC, so its black-box e2e specs can run against this app.
const port = 4317;
const baseURL = process.env['BASE_URL'] ?? `http://localhost:${port}`;

// The reference's specs that need pages not built yet. The spec files stay byte-identical to the
// reference, so they are left out here by title; the card that builds the page deletes its lines,
// and the spec then runs as that card's proof (docs/cards/RISC-11.md, Test design).
export const deferredSpecs: RegExp[] = [
	/Authentication signs in with e-mail and password and lands on the dashboard$/, // dashboard page (no card yet)
	/Authentication a persona button signs in with one click$/, // dashboard page (no card yet)
	/Authentication returns to the originally requested page after sign-in$/, // alerts RISC-16
	/Authentication the session survives a full page reload$/, // cases page (no card yet)
	/Authentication a token the API rejects ends the session and explains why$/, // alerts RISC-16
	// RISC-15: the reference's shell specs that need page content (docs/cards/RISC-15.md, Test design).
	/Role-based navigation every sidebar link opens its page with the right heading and document title$/, // every feature page, dashboard
	/Top bar global search finds customers, alerts and cases and navigates to them$/, // customers RISC-13
	/Mobile layout \/dashboard has no horizontal page scroll$/, // dashboard page (no card yet)
	/Mobile layout \/alerts has no horizontal page scroll$/, // alerts RISC-16
	/Mobile layout \/alerts\/AL-00051 has no horizontal page scroll$/, // alerts RISC-16
	/Mobile layout \/transactions has no horizontal page scroll$/, // transactions page (no card yet)
	/Mobile layout \/screening has no horizontal page scroll$/, // screening page (no card yet)
	/Mobile layout \/cases has no horizontal page scroll$/, // cases page (no card yet)
	/Mobile layout \/cases\/CS-02051 has no horizontal page scroll$/, // cases page (no card yet)
	/Mobile layout \/customers has no horizontal page scroll$/, // customers RISC-13
	/Mobile layout \/customers\/C10001 has no horizontal page scroll$/, // customers RISC-13
	/Mobile layout \/customers\/onboard has no horizontal page scroll$/, // customers RISC-13
	/Mobile layout \/sar has no horizontal page scroll$/, // SAR page (no card yet)
	/Mobile layout \/sar\/SAR-00501 has no horizontal page scroll$/, // SAR page (no card yet)
	/Mobile layout \/rules has no horizontal page scroll$/, // rules page (no card yet)
	/Mobile layout \/rules\/R001 has no horizontal page scroll$/, // rules page (no card yet)
	/Mobile layout \/admin has no horizontal page scroll$/, // admin page (no card yet)
	/Mobile layout \/admin\/audit has no horizontal page scroll$/, // admin page (no card yet)
	/Mobile layout \/admin\/system has no horizontal page scroll$/, // admin page (no card yet)
	/Mobile layout alert triage is possible on a phone$/ // alerts RISC-16
];

export default defineConfig({
	testDir: './e2e',
	testMatch: '**/*.spec.ts',
	fullyParallel: true,
	grepInvert: deferredSpecs.length ? deferredSpecs : undefined,
	forbidOnly: !!process.env['CI'],
	retries: process.env['CI'] ? 1 : 0,
	reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL,
		locale: 'en-US',
		timezoneId: 'UTC',
		trace: 'retain-on-failure'
	},
	projects: [
		{
			name: 'desktop',
			// ref-mobile.spec.ts is the reference's mobile.spec.ts, renamed beside RISC-7's own (RISC-15).
			// The reference's page specs run in playwright.pages.config.ts, test by test as their pages are built (RISC-29).
			// The reference's onboarding spec runs in playwright.onboarding.config.ts, test by test (RISC-13).
			testIgnore: ['**/mobile.spec.ts', '**/ref-mobile.spec.ts', '**/risc-15-mobile.spec.ts', '**/customers.spec.ts', '**/resilience.spec.ts', '**/alerts.spec.ts', '**/onboarding.spec.ts', '**/cases.spec.ts', '**/transactions.spec.ts', '**/screening.spec.ts', '**/sar.spec.ts', '**/rules.spec.ts', '**/dashboard.spec.ts', '**/admin.spec.ts'],
			use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
		},
		{
			name: 'mobile',
			testMatch: ['**/mobile.spec.ts', '**/ref-mobile.spec.ts', '**/styles.spec.ts', '**/risc-15-mobile.spec.ts', '**/risc-72-visible-text.spec.ts'],
			use: { ...devices['Pixel 7'] }
		}
	],
	webServer: process.env['BASE_URL']
		? undefined
		: {
				command: `npm run build && npx vite preview --port ${port} --strictPort`,
				url: baseURL,
				// Never test whatever else holds the port (the reference app also uses 4317):
				// fail instead, and use BASE_URL to point at a server started elsewhere.
				reuseExistingServer: false,
				timeout: 120_000
			}
});
