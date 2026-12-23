// Test stand-in for `$app/state`'s `page`, for RISC-58's AC4 page tests (as RISC-51's cases/page-state.svelte.ts):
// its url and state are reactive, as SvelteKit's are, so a shallow navigation (page.state.sarSearch) or a new
// address loads the list again. Not imported by the app.
class FakePage {
	url = $state(new URL('http://localhost/sar'));
	state = $state<{ sarSearch?: string }>({});
}

export const page = new FakePage();
