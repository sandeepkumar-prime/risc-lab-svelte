// The old app's click-outside and autofocus directives (risc-lab cba2465, src/app/shared/directives/directives.ts)
// as Svelte actions: use:clickOutside={() => ...} and use:autofocus.

/** Calls back for every click on the page outside the element. */
export function clickOutside(node: HTMLElement, callback: () => void) {
	let current = callback;
	const onClick = (event: MouseEvent) => {
		const target = event.target;
		if (target instanceof Node && !node.contains(target)) current();
	};
	document.addEventListener('click', onClick);
	return {
		update(next: () => void) {
			current = next;
		},
		destroy() {
			document.removeEventListener('click', onClick);
		}
	};
}

// autofocus has one copy, RISC-12's, which does what the old directive did: focus in a setTimeout(0).
export { autofocus } from './shared/actions/autofocus';
