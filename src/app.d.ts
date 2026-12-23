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
			/** The case list's query string after a filter change (RISC-51: the same pattern, routes/(app)/cases). */
			caseSearch?: string;
			/** The SAR list's query string after a filter change (RISC-58: the same pattern, routes/(app)/sar). */
			sarSearch?: string;
		}
		// interface Platform {}
	}
}

export {};
