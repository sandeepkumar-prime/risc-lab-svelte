// Test stand-in for `$app/state`'s `page`, for RISC-71's page tests (as RISC-58's): its url and state are reactive, as
// SvelteKit's are, so a navigation that lands loads the list again. Not imported by the app.
class FakePage {
	url = $state(new URL('http://localhost/'));
	state = $state<Record<string, string>>({});
}

export const page = new FakePage();
