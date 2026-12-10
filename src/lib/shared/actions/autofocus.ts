// The reference's appAutofocus directive (shared/directives/directives.ts) as a Svelte action:
// focus the element on the next tick, once it is in the page (RISC-12).
export function autofocus(node: HTMLElement): void {
	setTimeout(() => node.focus(), 0);
}
