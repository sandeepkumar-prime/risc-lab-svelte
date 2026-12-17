// Test stand-in for `$app/state`'s `page` (page.svelte.spec.ts): the alert page reads its query string from
// page.state.alertSearch, else page.url, so both are here and reactive. Not imported by the app.
class FakePage {
	url = $state(new URL('http://localhost/alerts'));
	state = $state<{ alertSearch?: string }>({});
}

export const page = new FakePage();
