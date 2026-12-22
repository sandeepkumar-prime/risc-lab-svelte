// A stand-in for SvelteKit's `page` and `goto`, for RISC-57's page tests: `goto` changes `page.url` a moment later,
// as the real one does, so a page that navigates twice for one act is caught.
import { vi } from 'vitest';

export const page = $state({ url: new URL('http://localhost/screening/history') });

export const goto = vi.fn(async (href: string | URL, _options?: unknown): Promise<void> => {
	const next = new URL(href, page.url);
	await new Promise((r) => setTimeout(r, 5));
	page.url = next;
});
