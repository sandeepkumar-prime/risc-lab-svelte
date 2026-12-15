<script lang="ts">
	// The old app-bar-chart (risc-lab cba2465, charts.components.ts). The values ngOnChanges computed are
	// $derived, with the old formulas in the old order, so every number is written as the old chart wrote it.
	import { niceMax, type Series } from '../charts';
	import { oldStyle } from './old-style';

	interface Props {
		labels?: string[];
		series?: Series[];
		height?: number;
		money?: boolean;
	}

	let { labels = [], series = [], height = 200, money = false }: Props = $props();

	const W = 600;
	const H = 200;

	const max = $derived(niceMax(Math.max(1, ...series.flatMap((s) => s.values))));
	const groupW = $derived(W / Math.max(1, labels.length));
	const barW = $derived(Math.min(46, (groupW * 0.7) / Math.max(1, series.length)));

	function groupX(i: number): number {
		return i * groupW;
	}

	function barX(i: number, j: number): number {
		const inner = barW * series.length;
		return groupX(i) + (groupW - inner) / 2 + j * barW;
	}

	// A label past the end of a series reads undefined, as in the old chart (a zero-height bar titled "undefined").
	function barY(v: number | undefined): number {
		return 8 + (1 - (v || 0) / max) * (H - 30);
	}

	function format(v: number | undefined): string {
		return money ? '$' + Math.round(v as number).toLocaleString('en-US') : String(v);
	}
</script>

<app-bar-chart
	><div class="chart"
		>{#if series.length > 1}<div class="chart__legend"
				>{#each series as s, k (k)}<span><i use:oldStyle={{ background: s.color }}></i>{s.name}</span>{/each}</div
			>{/if}<svg viewBox={'0 0 ' + W + ' ' + H} class="chart__svg" use:oldStyle={{ height: `${height}px` }} preserveAspectRatio="none"
			><g class="chart__grid"
				>{#each [0, 0.5, 1] as t (t)}<line x1="0" x2={W} y1={8 + (1 - t) * (H - 30)} y2={8 + (1 - t) * (H - 30)}
					></line>{/each}</g
			>{#each labels as label, i (i)}{#each series as s, j (j)}<rect
						class="chart__bar"
						x={barX(i, j)}
						y={barY(s.values[i])}
						width={barW}
						height={H - 22 - barY(s.values[i])}
						use:oldStyle={{ fill: s.color }}
						rx="3"><title>{s.name} · {label}: {format(s.values[i])}</title></rect
					>{/each}<text class="chart__label" x={groupX(i) + groupW / 2} y={H - 4} text-anchor="middle">{label}</text
				>{/each}</svg
		></div
	></app-bar-chart
>
