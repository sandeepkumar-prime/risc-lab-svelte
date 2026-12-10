<script lang="ts">
	// The old app-skeleton (risc-lab cba2465, src/app/shared/components/ui.components.ts), with its :host style.
	interface Props {
		rows?: number;
		height?: number;
		class?: string;
	}

	let { rows = 5, height = 38, class: className = '' }: Props = $props();
</script>

<app-skeleton class={className || undefined}>
	{#each { length: rows }, i (i)}
		<div class="skeleton" style:height="{height}px"></div>
	{/each}
</app-skeleton>

<style>
	app-skeleton {
		display: grid;
		gap: 10px;
	}
</style>
