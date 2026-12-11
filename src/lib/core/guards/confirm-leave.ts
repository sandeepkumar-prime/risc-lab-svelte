// The pending-changes guard wired to SvelteKit navigation (RISC-11): a page with unsaved edits calls
// `confirmLeave(() => dirty)` while it initialises. Any in-app navigation away from it is held,
// "Discard unsaved changes?" is asked, and the navigation goes on only if the user discards.
// As in the reference (Angular's CanDeactivate), closing or reloading the tab is not asked about.
import { beforeNavigate, goto } from '$app/navigation';
import { canLeave } from './guards';

export function confirmLeave(hasUnsavedChanges: () => boolean): void {
	let discarded = false;
	beforeNavigate((navigation) => {
		if (discarded || navigation.type === 'leave' || !navigation.to) return;
		if (!hasUnsavedChanges()) return;
		navigation.cancel();
		const to = navigation.to;
		const delta = navigation.type === 'popstate' ? navigation.delta : 0;
		void canLeave(hasUnsavedChanges).then((ok) => {
			if (!ok) return;
			discarded = true;
			if (delta) history.go(delta);
			else void goto(to.url);
		});
	});
}
