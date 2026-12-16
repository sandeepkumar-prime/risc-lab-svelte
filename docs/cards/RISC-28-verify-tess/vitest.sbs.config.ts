// Tess, RISC-28 Verify: the recorder spec in seven time zones (scratch only).
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

const zones = ['UTC', 'Pacific/Kiritimati', 'America/New_York', 'Australia/Adelaide', 'Asia/Kolkata', 'America/St_Johns', 'Europe/London'];

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: { runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true) },
			adapter: adapter({ fallback: 'index.html' })
		})
	],
	test: {
		projects: zones.map((timezoneId) => ({
			extends: true,
			test: {
				name: `sbs-${timezoneId}`,
				browser: {
					enabled: true,
					provider: playwright({ contextOptions: { timezoneId, locale: 'en-US' } }),
					instances: [{ browser: 'chromium' as const, headless: true }]
				},
				include: ['src/zz-sbs/**/*.svelte.spec.ts']
			}
		}))
	}
});
