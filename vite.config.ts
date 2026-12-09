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
					exclude: ['src/lib/server/**']
				}
			},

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
