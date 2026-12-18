// Test stand-in for `$app/state`'s `page` (page.svelte.spec.ts): its url and state are reactive, as SvelteKit's
// are, so a shallow navigation (page.state.caseSearch) or a new address loads the list again. Not imported by the app.
class FakePage {
	url = $state(new URL('http://localhost/cases'));
	state = $state<{ caseSearch?: string }>({});
}

export const page = new FakePage();
