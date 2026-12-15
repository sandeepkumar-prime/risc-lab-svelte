<script lang="ts">
	// The old app-line-chart (risc-lab cba2465, charts.components.ts). The values ngOnChanges computed are
	// $derived, with the old formulas in the old order, so every number is written as the old chart wrote it.
	// Known difference (RISC-27 AC7): a hover over a point that does not exist draws nothing; the old chart threw.
	// The old div and svg carry no role, so Svelte's static-element warning is silenced rather than answered with
	// an added role="presentation" (Verify's send-back). Styles go through oldStyle, as the old renderer set them.
	import { niceMax, type Datum } from '../charts';
	import { oldStyle } from './old-style';

	interface Props {
		data?: Datum[];
		height?: number;
		color?: string;
		unit?: string;
	}

	let { data = [], height = 220, color = '#4f46e5', unit = '' }: Props = $props();

	const W = 600;
	const H = 220;
	const P = 28;

	let hover = $state(-1);

	const max = $derived(niceMax(Math.max(...data.map((d) => d.value), 1)));
	const ticks = $derived([0, max / 2, max].map((v) => Math.round(v)));
	const labelEvery = $derived(Math.max(1, Math.ceil(data.length / 7)));
	const line = $derived.by(() => {
		const pts = data.map((d, i) => `${x(i)},${y(d.value)}`);
		return pts.length ? 'M' + pts.join(' L') : '';
	});
	const area = $derived(data.length ? `${line} L${x(data.length - 1)},${H - 22} L${x(0)},${H - 22} Z` : '');
	const point = $derived(hover >= 0 ? data[hover] : undefined);

	function x(i: number): number {
		return P + (i * (W - P - 8)) / Math.max(1, data.length - 1);
	}

	function y(v: number): number {
		return 8 + (1 - v / max) * (H - 32);
	}

	function onMove(e: MouseEvent & { currentTarget: SVGSVGElement }): void {
		const rect = e.currentTarget.getBoundingClientRect();
		const rel = ((e.clientX - rect.left) / rect.width) * W;
		const i = Math.round(((rel - P) / (W - P - 8)) * (data.length - 1));
		hover = Math.max(0, Math.min(data.length - 1, i));
	}
</script>

<app-line-chart
	><!-- svelte-ignore a11y_no_static_element_interactions --><div class="chart" onmouseleave={() => (hover = -1)}
		><!-- svelte-ignore a11y_no_static_element_interactions --><svg
			viewBox={'0 0 ' + W + ' ' + H}
			preserveAspectRatio="none"
			class="chart__svg"
			use:oldStyle={{ height: `${height}px` }}
			onmousemove={onMove}
			><g class="chart__grid"
				>{#each ticks as t, k (k)}<line x1={P} x2={W - 4} y1={y(t)} y2={y(t)}></line>{/each}</g
			><path d={area} class="chart__area" use:oldStyle={{ fill: color }}></path><path
				d={line}
				class="chart__line"
				use:oldStyle={{ stroke: color }}
			></path
			>{#if point}<g
					><line x1={x(hover)} x2={x(hover)} y1="6" y2={H - 22} class="chart__cursor"></line><circle
						cx={x(hover)}
						cy={y(point.value)}
						r="4"
						use:oldStyle={{ fill: color }}
						class="chart__dot"
					></circle></g
				>{/if}{#each ticks as t, k (k)}<text class="chart__tick" x="2" y={y(t) + 4}>{t}</text>{/each}{#each data as d, i (i)}{#if i % labelEvery === 0}<text
						class="chart__label"
						x={x(i)}
						y={H - 4}
						text-anchor="middle">{d.label}</text
					>{/if}{/each}</svg
		>{#if point}<div class="chart__tooltip" use:oldStyle={{ left: `${(x(hover) / W) * 100}%` }}
				><strong>{point.value}</strong> {unit}<br /><span>{point.label}</span></div
			>{/if}</div
	></app-line-chart
>
