import { afterNavigate } from '$app/navigation';
import { page } from '$app/state';
import { onDestroy } from 'svelte';
import { samePageCheck } from './same-page';

/**
 * Every navigation ends at the top of the page, as the old router's `scrollPositionRestoration: 'top'` did
 * (risc-lab cba2465, src/app/app-routing.module.ts). The focus is left where the page put it.
 *
 * - `afterNavigate` covers every SvelteKit navigation, `goto(..., { reset: false })` and shallow ones included. It runs
 *   after SvelteKit has restored or kept the scroll, so the top wins.
 * - Back and Forward between two shallow entries (alerts, cases) are no navigation to SvelteKit: it puts back the
 *   scroll it remembered in its own `popstate` handler and runs no `afterNavigate`. A `popstate` listener goes to the
 *   top one timer tick later, after that restore, as Angular's router scrolled one tick after the navigation. It goes
 *   to the top only when the page did change (its URL or its shallow state): a Back the pending-changes guard cancels
 *   (src/lib/core/guards/confirm-leave.ts) changes neither, and the old router did not scroll on a cancelled
 *   navigation, so the window stays where the person left it.
 * - A navigation that loads the document (Back to a page left by a full page load, a reload) is an `enter`: after it,
 *   SvelteKit puts back the scroll it kept for that history entry, after `afterNavigate` has run. The top again one
 *   timer tick later, after that restore, as the old router did on its first navigation.
 * - A link, or a button's `goto`, to the address already open leaves the window where it is: the old router ignored such
 *   a navigation (same-page.ts).
 *
 * Call once, from the root layout, during component initialisation.
 */
export function scrollToTopOnNavigation(): void {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const toTopNextTick = (): void => {
		clearTimeout(timer);
		timer = setTimeout(() => window.scrollTo(0, 0));
	};

	// The page as last seen: a popstate that leaves it unchanged was no navigation.
	let seenUrl = '';
	let seenState: unknown;
	const seen = (): void => {
		seenUrl = page.url.href;
		seenState = page.state;
	};

	const samePage = samePageCheck();
	afterNavigate((navigation) => {
		if (!samePage(navigation)) window.scrollTo(0, 0);
		seen();
		if (navigation.type === 'enter') toTopNextTick();
	});

	const onPopState = (): void => {
		clearTimeout(timer);
		timer = setTimeout(() => {
			if (page.url.href === seenUrl && page.state === seenState) return;
			window.scrollTo(0, 0);
			seen();
		});
	};
	window.addEventListener('popstate', onPopState);
	onDestroy(() => {
		clearTimeout(timer);
		window.removeEventListener('popstate', onPopState);
	});
}
