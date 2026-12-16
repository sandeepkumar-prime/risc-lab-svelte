// Helpers for RISC-19's component tests (AC3, AC4). The expected markup in those tests is written from
// tests/acceptance/fixtures/risc-lab-ui.components.ts, a byte copy of the old app's ui.components.ts.
import { createRawSnippet, type Snippet } from 'svelte';
import iconSource from '../../tests/acceptance/fixtures/risc-lab-icon.component.ts?raw';
import uiSource from '../../tests/acceptance/fixtures/risc-lab-ui.components.ts?raw';

export { uiSource };

// git rev-parse cba2465:src/app/shared/components/ui.components.ts in risc-lab
export const UI_BLOB = 'ad4ec5cff6cb6f94ede430663e3c2a5eb02a21c2';

export async function gitBlobHash(source: string): Promise<string> {
	const body = new TextEncoder().encode(source);
	const head = new TextEncoder().encode(`blob ${body.length}\0`);
	const all = new Uint8Array(head.length + body.length);
	all.set(head);
	all.set(body, head.length);
	const digest = await crypto.subtle.digest('SHA-1', all);
	return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

// The old icon shapes, by name, and back.
const ICON_BY_PATH = new Map<string, string>(
	Array.from(iconSource.matchAll(/^\s+'?([a-z-]+)'?: '(M[^']+)',$/gm), (m) => [m[2] ?? '', m[1] ?? ''])
);

/** The name and size an <app-icon> element draws, read from its svg. */
export function iconOf(el: Element | null | undefined): { name?: string; size?: string } {
	if (!el || el.tagName.toLowerCase() !== 'app-icon') return {};
	const svg = el.querySelector(':scope > svg');
	const d = svg?.querySelector(':scope > path')?.getAttribute('d') ?? '';
	return { name: ICON_BY_PATH.get(d), size: svg?.getAttribute('width') ?? undefined };
}

/** Text with whitespace collapsed, as the old app (preserveWhitespaces off) and a reader see it. */
export function text(el: Element | null | undefined): string {
	return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** The tag names of an element's children. */
export function tags(el: Element | null | undefined): string[] {
	return Array.from(el?.children ?? [], (c) => c.tagName.toLowerCase());
}

/** The classes of an element, sorted, without Svelte's own style-scoping classes (svelte-<hash>), which no old markup had. */
export function classes(el: Element | null | undefined): string[] {
	return Array.from(el?.classList ?? [])
		.filter((c) => !/^svelte-[a-z0-9]+$/.test(c))
		.sort();
}

/** A CSS value as the browser writes it back, so '11.200000000000001px' and '#4f46e5' compare as the browser stores them. */
export function cssValue(property: string, value: string): string {
	const probe = document.createElement('div');
	probe.style.setProperty(property, value);
	return probe.style.getPropertyValue(property);
}

/** A snippet that draws the given HTML (one root element), standing in for a page's projected content. */
export function html(markup: string): Snippet {
	return createRawSnippet(() => ({ render: () => markup }));
}

/** A <tr> on the page, to draw a table header cell into. */
export function tableRow(): HTMLTableRowElement {
	const table = document.createElement('table');
	const row = table.createTHead().insertRow();
	document.body.appendChild(table);
	return row;
}
