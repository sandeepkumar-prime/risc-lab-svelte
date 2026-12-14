// Requests in flight, ported from the reference's core/services/loading.service.ts (RISC-11).
// The rxjs BehaviorSubject becomes a $state counter that the request layer (core/http/api.ts) raises
// and lowers. The debounced "loading" flag for the progress bar is the loading-indicator card's
// (RISC-24) to add on this same store.

export class LoadingService {
	/** Requests in flight. */
	active = $state(0);

	start(): void {
		this.active += 1;
	}

	stop(): void {
		this.active = Math.max(0, this.active - 1);
	}
}

/** The app's one loading counter. */
export const loading = new LoadingService();

/** How long busy or idle must hold before the bar follows it: the old `debounceTime(120)`. */
export const LOADING_DELAY_MS = 120;

export interface LoadingIndicator {
	/** True while the progress bar shows. */
	readonly visible: boolean;
}

/**
 * One reader of the count with the old `loading$` rule (RISC-24): `count > 0`, `distinctUntilChanged`,
 * `debounceTime(120)`. Each change between busy and idle, and the reader's start, restarts a 120 ms
 * wait; only when a wait ends does `visible` take the current value. Call it in a component (the shell)
 * or inside `$effect.root`; the wait is cleared when that is destroyed.
 */
export function createLoadingIndicator(source: LoadingService = loading): LoadingIndicator {
	let visible = $state(false);
	// Derived, so a count going 1 -> 2 is no change (distinctUntilChanged) and does not restart the wait.
	const isBusy = $derived(source.active > 0);
	$effect(() => {
		const busy = isBusy;
		const timer = setTimeout(() => (visible = busy), LOADING_DELAY_MS);
		return () => clearTimeout(timer);
	});
	return {
		get visible() {
			return visible;
		}
	};
}
