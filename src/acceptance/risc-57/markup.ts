// Shared by RISC-57's list tests (added after the fourth review): what a table's markup says, to hold against the old
// templates (risc-lab cba2465, screening-history.component.ts and watchlist.component.ts).
import { text } from './harness';

/** Each header's label, sort state (null when it does not sort) and classes. */
export const headers = (root: ParentNode) =>
	Array.from(root.querySelectorAll('thead th')).map((th) => [text(th), th.getAttribute('aria-sort'), th.className]);

/** The classes of each cell of a row. */
export const cellClasses = (row: Element) => Array.from(row.querySelectorAll('td')).map((td) => td.className);

// The start of each icon's path in the old icon.component.ts.
const SHAPES: Record<string, string> = {
	search: 'M11 19a8 8',
	clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
	database: 'M12 8c5 0'
};

/** The icon drawn inside an element: its name and its size. */
export function icon(root: ParentNode | null | undefined): [string, string | null] {
	const d = root?.querySelector('app-icon path')?.getAttribute('d') ?? '';
	const name = Object.keys(SHAPES).find((k) => d.startsWith(SHAPES[k])) ?? `unknown: ${d}`;
	return [name, root?.querySelector('app-icon svg')?.getAttribute('width') ?? null];
}

export const classes = (els: Iterable<Element>) => Array.from(els).map((el) => [text(el), el.className]);
