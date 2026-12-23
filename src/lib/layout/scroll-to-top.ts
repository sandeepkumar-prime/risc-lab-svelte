import { afterNavigate } from '$app/navigation';
import { onDestroy } from 'svelte';

/**
 * Every navigation ends at the top of the page, as the old router's `scrollPositionRestoration: 'top'` did
 * (risc-lab cba2465, src/app/app-routing.module.ts). The focus is left where the page put it.
 *
 * - `afterNavigate` covers every SvelteKit navigation, `goto(..., { reset: false })` and shallow ones included. It runs
 *   after SvelteKit has restored or kept the scroll, so the top wins.
 * - Back and Forward between two shallow entries (alerts, cases) are no navigation to SvelteKit: it puts back the
 *   scroll it remembered in its own `popstate` handler and runs no `afterNavigate`. A `popstate` listener goes to the
 *   top one timer tick later, after that restore, as Angular's router scrolled one tick after the navigation.
 * - A navigation that loads the document (Back to a page left by a full page load, a reload) is an `enter`: after it,
 *   SvelteKit puts back the scroll it kept for that history entry, after `afterNavigate` has run. The top again one
 *   timer tick later, after that restore, as the old router did on its first navigation.
 *
 * Call once, from the root layout, during component initialisation.
 */
export function scrollToTopOnNavigation(): void {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const toTopNextTick = (): void => {
		clearTimeout(timer);
		timer = setTimeout(() => window.scrollTo(0, 0));
	};

	afterNavigate((navigation) => {
		window.scrollTo(0, 0);
		if (navigation.type === 'enter') toTopNextTick();
	});

	const onPopState = toTopNextTick;
	window.addEventListener('popstate', onPopState);
	onDestroy(() => {
		clearTimeout(timer);
		window.removeEventListener('popstate', onPopState);
	});
}
