import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// SvelteKit 3 reads its config here; it refuses a svelte.config.js file.
			// A single-page app: every route falls back to index.html (see src/routes/+layout.ts).
			adapter: adapter({ fallback: 'index.html' })
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					// RISC-28's browser tests run in the project below, in UTC; RISC-55's local-hour greeting tests in
					// the three zone projects.
					exclude: ['src/lib/server/**', 'src/acceptance/risc-28/**', 'src/acceptance/risc-55/local-time/**']
				}
			},

			// RISC-28: the old date text ('MMM d, y, HH:mm') is in the browser's time zone, so these tests run in
			// UTC and en-US, as the reference's e2e does and as the side-by-side record was made.
			{
				extends: './vite.config.ts',
				test: {
					name: 'client-utc',
					browser: {
						enabled: true,
						provider: playwright({ contextOptions: { timezoneId: 'UTC', locale: 'en-US' } }),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/acceptance/risc-28/**/*.svelte.{test,spec}.{js,ts}'],
					// The local-time tests run in the three projects below.
					exclude: ['src/acceptance/risc-28/local-time/**']
				}
			},

			// RISC-28: the same date text outside UTC, where local time and UTC differ (UTC+14, a zone with
			// daylight saving, and a half-hour offset, so local minutes differ from UTC's), against Angular's own
			// output in that zone. RISC-55: the dashboard greeting by the local hour, in the same zones.
			...['Pacific/Kiritimati', 'America/New_York', 'Australia/Adelaide'].map((timezoneId) => ({
				extends: './vite.config.ts',
				test: {
					name: `client-${timezoneId}`,
					browser: {
						enabled: true,
						provider: playwright({ contextOptions: { timezoneId, locale: 'en-US' } }),
						instances: [{ browser: 'chromium' as const, headless: true }]
					},
					include: ['src/acceptance/risc-28/local-time/**/*.svelte.{test,spec}.{js,ts}', 'src/acceptance/risc-55/local-time/**/*.svelte.{test,spec}.{js,ts}']
				}
			})),

			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					// The reference's core specs and the AC4 probe run in the two projects below.
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}', 'src/lib/core/**', 'src/testing/**']
				}
			},

			// The reference app's specs for core models, utils and mock (risc-lab cba2465), byte-identical
			// (RISC-8). In Chromium, as the reference's Karma ran in Chrome, with Jasmine-style globals.
			{
				extends: './vite.config.ts',
				test: {
					name: 'reference',
					globals: true,
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/lib/core/**/*.spec.ts']
				}
			},

			// The same specs under time zone UTC+14 and locale ar-EG (RISC-8, AC4), with a probe that
			// proves the browser has them.
			{
				extends: './vite.config.ts',
				test: {
					name: 'reference-utc14',
					globals: true,
					browser: {
						enabled: true,
						provider: playwright({
							contextOptions: { timezoneId: 'Pacific/Kiritimati', locale: 'ar-EG' }
						}),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/lib/core/**/*.spec.ts', 'src/testing/AC4-environment.spec.ts']
				}
			}
		]
	}
});
