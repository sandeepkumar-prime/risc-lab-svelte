<script lang="ts">
	// The old app-tabs (risc-lab cba2465, src/app/shared/components/ui.components.ts). Its output activeChange
	// becomes onactivechange; the page that uses the tabs sets active.
	interface Props {
		tabs?: { id: string; label: string; count?: number }[];
		active?: string;
		onactivechange?: (id: string) => void;
		class?: string;
	}

	let { tabs = [], active = '', onactivechange, class: className = '' }: Props = $props();
</script>

<app-tabs class={className || undefined}>
	<div class="tabs" role="tablist">
		{#each tabs as t (t.id)}
			<button
				type="button"
				role="tab"
				class="tabs__tab"
				class:tabs__tab--active={t.id === active}
				aria-selected={t.id === active ? 'true' : 'false'}
				onclick={() => onactivechange?.(t.id)}
			>
				<!-- The space before the count only when there is one, so a tab without a count reads its label alone. -->
				{t.label}{#if t.count !== undefined}{' '}<span class="tabs__count">{t.count}</span>{/if}
			</button>
		{/each}
	</div>
</app-tabs>
