<script lang="ts">
	// The old app-page-header (risc-lab cba2465, src/app/shared/components/ui.components.ts).
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	interface Props {
		title?: string;
		subtitle?: string;
		crumbs?: { label: string; link?: string }[];
		/** The old [header-badge] content, drawn after the title. */
		badge?: Snippet;
		/** The actions. */
		children?: Snippet;
		class?: string;
	}

	let { title = '', subtitle = '', crumbs = [], badge, children, class: className = '' }: Props = $props();
</script>

<app-page-header class={className || undefined}>
	{#if crumbs.length}
		<nav class="breadcrumbs" aria-label="Breadcrumb">
			{#each crumbs as c, i (i)}
				{#if c.link}<a href={c.link}>{c.label}</a>{:else}<span>{c.label}</span>{/if}
				{#if i < crumbs.length - 1}<Icon name="chevron-right" size={14} />{/if}
			{/each}
		</nav>
	{/if}
	<div class="page-header">
		<div class="page-header__text">
			<h1>{title} {@render badge?.()}</h1>
			{#if subtitle}<p>{subtitle}</p>{/if}
		</div>
		<div class="page-header__actions">{@render children?.()}</div>
	</div>
</app-page-header>
