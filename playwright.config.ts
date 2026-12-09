import { defineConfig, devices } from '@playwright/test';

// The reference's shape: port 4317 (or BASE_URL when set), desktop and mobile
// projects, en-US and UTC, so its black-box e2e specs can run against this app.
const port = 4317;
const baseURL = process.env['BASE_URL'] ?? `http://localhost:${port}`;

export default defineConfig({
	testDir: './e2e',
	testMatch: '**/*.spec.ts',
	fullyParallel: true,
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
