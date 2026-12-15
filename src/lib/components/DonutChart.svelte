<script lang="ts">
	// The old app-donut-chart (risc-lab cba2465, charts.components.ts). The segments ngOnChanges computed are
	// $derived, with the old formulas in the old order, so every number is written as the old chart wrote it.
	import { CHART_COLORS, type Datum } from '../charts';
	import { statusLabel } from '../format';
	import { oldStyle } from './old-style';

	interface Props {
		data?: Datum[];
		colors?: string[];
		size?: number;
		caption?: string;
	}

	let { data = [], colors = CHART_COLORS, size = 150, caption = 'total' }: Props = $props();

	const total = $derived(data.reduce((s, d) => s + d.value, 0));
	const segments = $derived.by(() => {
		let acc = 0;
		return data.map((d, i) => {
			const pct = total ? (d.value / total) * 100 : 0;
			const seg = { ...d, pct, offset: 25 - acc, color: colors[i % colors.length] };
			acc += pct;
			return seg;
		});
	});
</script>

<app-donut-chart
	><div class="donut"
		><svg viewBox="0 0 42 42" class="donut__svg" use:oldStyle={{ width: `${size}px`, height: `${size}px` }}
			><circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--border)" stroke-width="5"
			></circle
			>{#each segments as s, k (k)}<circle
					cx="21"
					cy="21"
					r="15.915"
					fill="transparent"
					stroke={s.color}
					stroke-width="5"
					stroke-dasharray={s.pct + ' ' + (100 - s.pct)}
					stroke-dashoffset={s.offset}><title>{s.label}: {s.value}</title></circle
				>{/each}<text x="21" y="21" class="donut__total">{total}</text><text x="21" y="26.5" class="donut__caption"
				>{caption}</text
			></svg
		><ul class="donut__legend">
			{#each segments as s, k (k)}<li
					><i use:oldStyle={{ background: s.color }}></i><span class="donut__label">{statusLabel(s.label)}</span><strong
						>{s.value}</strong
					></li
				>{/each}
		</ul></div
	></app-donut-chart
>
