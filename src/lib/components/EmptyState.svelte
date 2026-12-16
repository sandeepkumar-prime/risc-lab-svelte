<script lang="ts">
	// The old app-empty-state (risc-lab cba2465, src/app/shared/components/ui.components.ts).
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	interface Props {
		title?: string;
		message?: string;
		icon?: string;
		children?: Snippet;
		class?: string;
	}

	let { title = 'Nothing here yet', message = '', icon = 'search', children, class: className = '' }: Props = $props();
</script>

<app-empty-state class={className || undefined}>
	<div class="state">
		<div class="state__icon"><Icon name={icon} size={28} /></div>
		<h3>{title}</h3>
		{#if message}<p>{message}</p>{/if}
		{@render children?.()}
	</div>
</app-empty-state>
