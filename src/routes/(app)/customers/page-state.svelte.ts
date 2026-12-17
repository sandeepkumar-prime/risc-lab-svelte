// Test stand-in for `$app/state`'s `page` (page.svelte.spec.ts): its url is reactive, as SvelteKit's is, so a
// change of the query string re-runs the page's load as a navigation would. Not imported by the app.
class FakePage {
	url = $state(new URL('http://localhost/customers'));
}

export const page = new FakePage();
