// Test stand-in for `$app/state`'s `page` (AC3-failed-writes.svelte.spec.ts): the investigation page reads the
// alert id from page.params.id, so params, url and state are here and reactive. Not imported by the app.
class FakePage {
	params = $state<Record<string, string>>({ id: 'AL-00051' });
	url = $state(new URL('http://localhost/alerts/AL-00051'));
	state = $state<Record<string, unknown>>({});
}

export const page = new FakePage();
