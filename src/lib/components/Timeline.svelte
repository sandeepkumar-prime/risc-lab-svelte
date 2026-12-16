<script lang="ts">
	// The old app-timeline (risc-lab cba2465, src/app/shared/components/ui.components.ts).
	import type { TimelineEvent } from '../core/models';
	import { dateTime } from '../format';
	import Icon from './Icon.svelte';

	interface Props {
		events?: TimelineEvent[];
	}

	let { events = [] }: Props = $props();

	const EVENT_ICON: Record<TimelineEvent['type'], string> = {
		created: 'plus',
		status: 'refresh',
		assignment: 'user',
		note: 'message',
		alert: 'alert',
		document: 'paperclip',
		sar: 'file',
		disposition: 'check'
	};

	// A sorted copy, newest first; the events given are not reordered.
	const sorted = $derived([...events].sort((a, b) => b.at.localeCompare(a.at)));
	const icon = (e: TimelineEvent) => EVENT_ICON[e.type] ?? 'info';
</script>

<app-timeline>
	<ol class="timeline">
		{#each sorted as e}
			<li class="timeline__item">
				<span class="timeline__icon"><Icon name={icon(e)} size={14} /></span>
				<div>
					<p class="timeline__msg">{e.message}</p>
					<span class="timeline__meta">{e.actor} · {dateTime(e.at)}</span>
				</div>
			</li>
		{/each}
	</ol>
</app-timeline>
