import { defineConfig, devices } from '@playwright/test';

// The reference's shape: port 4317 (or BASE_URL when set), desktop and mobile
// projects, en-US and UTC, so its black-box e2e specs can run against this app.
const port = 4317;
const baseURL = process.env['BASE_URL'] ?? `http://localhost:${port}`;

// The reference's specs that need pages not built yet. The spec files stay byte-identical to the
// reference, so they are left out here by title; the card that builds the page deletes its lines,
// and the spec then runs as that card's proof (docs/cards/RISC-11.md, Test design).
export const deferredSpecs: RegExp[] = [
	/Authentication signs in with e-mail and password and lands on the dashboard$/, // shell RISC-15, dashboard
	/Authentication a persona button signs in with one click$/, // shell RISC-15, dashboard
	/Authentication returns to the originally requested page after sign-in$/, // shell RISC-15, alerts RISC-16
	/Authentication the session survives a full page reload$/, // shell RISC-15, cases
	/Authentication an expired session forces sign-in again$/, // shell RISC-15
	/Authentication a token the API rejects ends the session and explains why$/, // shell RISC-15, alerts RISC-16
	/Authentication signing out clears the session and protects the app again$/, // shell RISC-15
	/Authentication an already signed-in user visiting \/login is sent onwards$/ // shell RISC-15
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
			testIgnore: '**/mobile.spec.ts',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
		},
		{
			name: 'mobile',
			testMatch: ['**/mobile.spec.ts', '**/styles.spec.ts'],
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
