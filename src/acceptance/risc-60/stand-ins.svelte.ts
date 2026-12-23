// RISC-60 page tests' stand-ins for SvelteKit's modules (vi.mock factories import this file): `page` for
// `$app/state`'s page (the editor reads the rule id from page.params.id) and `navigation` for `$app/navigation`, which
// keeps the callbacks the page registers with beforeNavigate (RISC-11's confirmLeave), so a test can hand them a
// navigation as SvelteKit would. It imports nothing of the app: the app's request layer imports `$app/navigation`, so
// a stand-in that imported it would wait on itself. Not imported by the app.
import { vi } from 'vitest';

class FakePage {
	params = $state<Record<string, string>>({ id: 'R001' });
	url = $state(new URL('http://localhost/rules/R001'));
	state = $state<Record<string, unknown>>({});
	route = $state({ id: '/(app)/rules/[id]' });
}

export const page = new FakePage();

export const nav = {
	callbacks: [] as ((n: unknown) => void)[],
	goto: vi.fn((_url: string | URL) => Promise.resolve())
};

export const navigation = {
	goto: (url: string | URL) => nav.goto(url),
	beforeNavigate: (cb: (n: unknown) => void) => {
		nav.callbacks.push(cb);
	},
	afterNavigate: () => undefined,
	onNavigate: () => undefined,
	invalidate: () => Promise.resolve(),
	invalidateAll: () => Promise.resolve(),
	preloadData: () => Promise.resolve(),
	preloadCode: () => Promise.resolve()
};
