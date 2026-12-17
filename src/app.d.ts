// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			/** The alert queue's query string after a filter change (RISC-16: shallow routing, routes/(app)/alerts). */
			alertSearch?: string;
		}
		// interface Platform {}
	}
}

export {};
