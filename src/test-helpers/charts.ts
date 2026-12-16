// Helpers for RISC-27's chart tests (AC1, AC2, AC3, AC7). The expected values come from the side-by-side
// record of the old charts (docs/cards/RISC-27-sbs/golden-ref.json, written by characterise-ref.mjs from
// risc-lab cba2465's charts.components.ts), for the input sets in docs/cards/RISC-27-sbs/scenarios.mjs.
import type { Component } from 'svelte';
import * as lib from '#lib';
import goldenJson from '../../docs/cards/RISC-27-sbs/golden-ref.json';

export type Point = { label: string; value: number };

export interface LineRecord {
	viewBox: string;
	height: string;
	color: string;
	unit: string;
	grid: { x1: string; x2: string; y1: string; y2: string }[];
	area: string;
	line: string;
	ticks: { y: string; text: string }[];
	labels: { x: string; y: string; text: string }[];
	hover: Record<string, LineHover>;
}
export interface LineHover {
	index: number;
	cursorX: string;
	dotCx: string;
	dotCy: string;
	tooltipLeft: string;
	tooltipValue: string;
	tooltipLabel: string;
	tooltipText: string;
}
export interface BarRecord {
	viewBox: string;
	height: string;
	legend: { color: string; name: string; text: string }[] | null;
	grid: { x1: string; x2: string; y1: string; y2: string }[];
	groups: {
		bars: { x: string; y: string; width: string; height: string; fill: string; title: string }[];
		label: { x: string; y: string; text: string };
	}[];
}
export interface DonutRecord {
	size: string;
	total: string;
	caption: string;
	segments: { stroke: string; dasharray: string; dashoffset: string; title: string }[];
	legend: { color: string; label: string; value: string; text: string }[];
}
export interface BarListRecord {
	rows: { label: string; value: string; rowText: string; width: string; background: string }[];
}

export const golden = goldenJson as unknown as {
	CHART_COLORS: string[];
	defaults: Record<string, Record<string, unknown>>;
	line: Record<string, LineRecord>;
	bar: Record<string, BarRecord>;
	donut: Record<string, DonutRecord>;
	barList: Record<string, BarListRecord>;
};

// Loaded through Vite rather than a plain import: the recorded scenarios.mjs is plain JavaScript that must stay
// byte-identical (AC6), and a plain import would have svelte-check type-check it.
const scenarioModules = import.meta.glob('../../docs/cards/RISC-27-sbs/scenarios.mjs', { eager: true });
const scenarioModule = Object.values(scenarioModules)[0] as { scenarios?: unknown } | undefined;
if (!scenarioModule?.scenarios) throw new Error('docs/cards/RISC-27-sbs/scenarios.mjs did not load');

export const scenarios = scenarioModule.scenarios as {
	line: Record<string, Record<string, unknown> & { data: Point[] }>;
	bar: Record<string, Record<string, unknown>>;
	donut: Record<string, Record<string, unknown>>;
	barList: Record<string, Record<string, unknown>>;
};

/** A chart component from the library's exports, or a failure that names the missing export. */
export function chart(name: 'LineChart' | 'BarChart' | 'DonutChart' | 'BarList'): Component<Record<string, unknown>> {
	const c = (lib as unknown as Record<string, unknown>)[name];
	if (typeof c !== 'function') throw new Error(`src/lib/index.ts exports no component ${name}`);
	return c as Component<Record<string, unknown>>;
}

/** The old colour list as the library exports it (undefined when it is not exported). */
export function exportedColors(): unknown {
	return (lib as unknown as Record<string, unknown>)['CHART_COLORS'];
}

/**
 * A 600 pixel wide box, 40 pixels right of the body's left edge, to draw a chart into: the old chart's hover
 * was recorded with an SVG 600 units wide, so pixels and view-box units match, and the left offset shows the
 * chart measures the mouse from the SVG's own left edge. Whole pixels, because a MouseEvent's clientX is.
 */
export function stage(): HTMLElement {
	const el = document.createElement('div');
	el.dataset['chartStage'] = '';
	el.style.cssText = 'width: 600px; margin: 0 0 0 40px; padding: 0; border: 0;';
	document.body.appendChild(el);
	return el;
}

export function removeStages(): void {
	for (const el of document.querySelectorAll('[data-chart-stage]')) el.remove();
}

/** The named attributes of an element, null for those it lacks. */
export function attrs<K extends string>(el: Element | null | undefined, names: readonly K[]): Record<K, string | null> {
	return Object.fromEntries(names.map((n) => [n, el?.getAttribute(n) ?? null])) as Record<K, string | null>;
}

/** An inline style property as the browser serialises it ('' when unset or refused). */
export function styleOf(el: Element | null | undefined, property: string): string {
	return (el as HTMLElement | SVGElement | null | undefined)?.style?.getPropertyValue(property) ?? '';
}

/**
 * The browser's serialisations of a recorded style value: set through the style property (as Angular's
 * renderer set it) and through the style attribute (as Svelte writes it on first render). The two can differ
 * in a long number's last digit ('0.0651238%' and '0.0651239%' for the recorded '0.06512385919165581%').
 */
export function serialisations(property: string, value: string): string[] {
	const byProperty = document.createElement('div');
	byProperty.style.setProperty(property, value);
	const byAttribute = document.createElement('div');
	byAttribute.setAttribute('style', `${property}: ${value}`);
	return [byProperty.style.getPropertyValue(property), byAttribute.style.getPropertyValue(property)];
}

/**
 * An element's inline style, given back as the recorded value when the browser holds exactly what it holds for
 * the recorded value (either serialisation above), and as the browser holds it otherwise, so a difference shows
 * the recorded value beside the drawn one.
 */
export function styleAs(el: Element | null | undefined, property: string, recorded: string | undefined): string {
	const drawn = styleOf(el, property);
	if (recorded !== undefined && serialisations(property, recorded).includes(drawn)) return recorded;
	return `${drawn} (drawn)`;
}

/** The whole text of an element, exactly as the DOM holds it (no trimming, no collapsing). */
export function whole(el: Element | null | undefined): string | null {
	return el ? (el.textContent ?? '') : null;
}

/** Element children matching a selector, in document order. */
export function kids(el: Element | null | undefined, selector = '*'): Element[] {
	return Array.from(el?.children ?? []).filter((c) => c.matches(selector));
}
