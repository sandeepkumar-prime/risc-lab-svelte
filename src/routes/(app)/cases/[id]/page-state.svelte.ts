// Test stand-in for `$app/state`'s `page` (page.svelte.spec.ts): its params are reactive, as SvelteKit's are, so a
// new id loads that case as a navigation would. Not imported by the app.
class FakePage {
	params = $state<Record<string, string>>({ id: '' });
}

export const page = new FakePage();
