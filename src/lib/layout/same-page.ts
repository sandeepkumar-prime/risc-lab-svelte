import { beforeNavigate, type afterNavigate } from '$app/navigation';

type AfterNavigate = Parameters<Parameters<typeof afterNavigate>[0]>[0];

/**
 * Tells whether a finished navigation was a link, or a button's `goto`, to the address already open. The old app's router
 * ignored such a navigation (RISC-70, the answer to RISC-Q159): the window stayed where it was and the shell's menus,
 * which close when a navigation ends, stayed open. SvelteKit runs it as any other.
 *
 * The address is the address bar's, read before each navigation: on a list whose filters are shallow navigations,
 * SvelteKit's own `from.url` and `page.url` keep the list's first address.
 *
 * Call during component initialisation; pass the result each `afterNavigate` event.
 */
export function samePageCheck(): (navigation: AfterNavigate) => boolean {
	let before = '';
	beforeNavigate(() => {
		before = location.href;
	});
	return ({ type }) => (type === 'link' || type === 'goto') && location.href === before;
}
