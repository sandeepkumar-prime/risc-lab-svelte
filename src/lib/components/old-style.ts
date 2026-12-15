// Bound styles written as the old app's renderer wrote them (RISC-27, Verify's send-back): one property at a time
// through the element's style property, in the template's binding order, and removed when the value is null or
// undefined. Svelte's style: directive writes the first render through the style attribute instead, which the
// browser serialises differently for a long number ('0.0651239%' where the old chart held '0.0651238%').
export type Styles = Record<string, string | null | undefined>;

export function oldStyle(node: HTMLElement | SVGElement, styles: Styles) {
	let current: Styles = {};
	function apply(next: Styles): void {
		for (const property of Object.keys(current)) if (next[property] == null) node.style.removeProperty(property);
		for (const [property, value] of Object.entries(next)) {
			if (value != null && value !== current[property]) node.style.setProperty(property, value);
		}
		current = { ...next };
	}
	apply(styles);
	return { update: apply };
}
