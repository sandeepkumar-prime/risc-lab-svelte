// RISC-70: the old app's router never moved keyboard focus and always opened the next page at the top (risc-lab
// cba2465, app-routing.module.ts, scrollPositionRestoration 'top'). SvelteKit 3 ties both to one option, `reset`:
// left on, it sends focus and the Tab starting point to the page itself; turned off, it also stops the scroll to the
// top. So the signed-in shell turns it off for its links (data-sveltekit-reset="false"), the app's one scroll rule
// (scroll-to-top.ts, RISC-69) goes to the top, and the buttons that open another page put the person's place back
// after SvelteKit's own navigation.
import { goto } from '$app/navigation';

/** Where a control sat in the page: the control and, for each of its ancestors, the node just before it. */
interface Place {
	control: Element;
	chain: { node: Node; before: Node | null }[];
}

function placeOf(control: Element): Place {
	const chain: Place['chain'] = [];
	for (let node: Node | null = control; node && node !== document.body; node = node.parentNode) {
		chain.push({ node, before: node.previousSibling });
	}
	return { control, chain };
}

/**
 * Puts the person's place back after a navigation, as a browser does when a router leaves focus alone: focus on the
 * control while it is still in the page; when it has gone, the Tab starting point where it was, so that the next Tab
 * goes on from there (a stand-in is focused at that spot and removed, and the browser keeps the spot); when it went
 * with the page itself, the start of the new page's content, as in the old app.
 */
function restore({ control, chain }: Place): void {
	if (control.isConnected) {
		if (control instanceof HTMLElement || control instanceof SVGElement) control.focus({ preventScroll: true });
		return;
	}
	const i = chain.findIndex(({ node }, n) => !node.isConnected && (chain[n + 1]?.node ?? document.body).isConnected);
	if (i < 0) return;
	const parent = chain[i + 1]?.node ?? document.body;
	// The page the control sat in has been replaced by the next one: the place is the start of the new page's content.
	if (parent instanceof Element && parent.closest('main')) return startOfContent();
	const { before } = chain[i]!;
	const spot = document.createElement('span');
	spot.tabIndex = -1;
	parent.insertBefore(spot, before && before.parentNode === parent ? before.nextSibling : parent.firstChild);
	spot.focus({ preventScroll: true });
	spot.remove();
}

/**
 * Opens another page from a button, as a link in the shell does: SvelteKit's navigation opens it at the top, then focus
 * goes back to where the person was. `from` is the control used; by default the focused one (a mouse click on
 * something that takes no focus, such as a table row, passes the event's target). When nothing holds focus any more
 * (a button disabled while its request runs), the place is the start of the page's content, where the old app's
 * next Tab went on from. For the page already open the window stays where it is (scroll-to-top.ts), so SvelteKit's own
 * scroll to the top is turned off.
 */
export function openPage(url: string, from: EventTarget | null = document.activeElement): Promise<void> {
	const control = from instanceof Element && from !== document.body ? from : null;
	const place = control ? placeOf(control) : null;
	const samePage = new URL(url, location.href).href === location.href;
	return Promise.resolve(samePage ? goto(url, { reset: false }) : goto(url)).then(() => {
		if (place) restore(place);
		else startOfContent();
	});
}

/** The Tab starting point at the start of the page's content, before its first control. */
function startOfContent(): void {
	const main = document.querySelector('main');
	if (!main || document.activeElement !== document.body) return;
	const spot = document.createElement('span');
	spot.tabIndex = -1;
	main.prepend(spot);
	spot.focus({ preventScroll: true });
	spot.remove();
}
