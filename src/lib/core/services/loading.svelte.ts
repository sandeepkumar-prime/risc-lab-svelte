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
