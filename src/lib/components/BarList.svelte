<script lang="ts">
	// The old app-bar-list (risc-lab cba2465, charts.components.ts). No whitespace between the row's label and
	// value, as Angular dropped it: the row reads "Structuring31", as the old one did.
	import { CHART_COLORS, type Datum } from '../charts';
	import { money as moneyText, statusLabel } from '../format';
	import { oldStyle } from './old-style';

	interface Props {
		data?: Datum[];
		money?: boolean;
		colors?: string[];
	}

	let { data = [], money = false, colors = CHART_COLORS }: Props = $props();

	const max = $derived(Math.max(0, ...data.map((d) => d.value)));
</script>

<app-bar-list
	><ul class="bar-list">
		{#each data as d, i (i)}<li
				><div class="bar-list__row"
					><span>{statusLabel(d.label)}</span><strong>{money ? moneyText(d.value, 'USD', true) : d.value}</strong></div
				><div class="bar-list__track"
					><div
						class="bar-list__fill"
						use:oldStyle={{ width: `${max ? (d.value / max) * 100 : 0}%`, background: colors[i % colors.length] }}
					></div></div
				></li
			>{/each}
	</ul></app-bar-list
>
