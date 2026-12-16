// The old charts' shared parts (risc-lab cba2465, src/app/shared/components/charts.components.ts): the datum and
// series types, the colour list and niceMax, unchanged. No Svelte here, so the Node test project can import it.

export interface Datum {
	label: string;
	value: number;
}

export interface Series {
	name: string;
	color: string;
	values: number[];
}

export const CHART_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#64748b'];

/** The axis maximum: v rounded up to its first significant digit (12 gives 20); 1 for nothing positive. */
export function niceMax(v: number): number {
	if (v <= 0) return 1;
	const mag = Math.pow(10, Math.floor(Math.log10(v)));
	return Math.ceil(v / mag) * mag;
}
