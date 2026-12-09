<script lang="ts">
	// The old app-pagination (risc-lab cba2465, src/app/shared/components/ui.components.ts). Its outputs
	// pageChange and pageSizeChange become onpagechange and onpagesizechange.
	import Icon from './Icon.svelte';

	interface Props {
		page?: number;
		pageSize?: number;
		total?: number;
		sizes?: number[];
		onpagechange?: (page: number) => void;
		onpagesizechange?: (pageSize: number) => void;
		class?: string;
	}

	let {
		page = 1,
		pageSize = 20,
		total = 0,
		sizes = [10, 20, 50, 100],
		onpagechange,
		onpagesizechange,
		class: className = ''
	}: Props = $props();

	const pages = $derived(Math.max(1, Math.ceil(total / pageSize)));
	const start = $derived((page - 1) * pageSize + 1);
	const end = $derived(Math.min(total, page * pageSize));
</script>

<app-pagination class={className || undefined}>
	{#if total > 0}
		<div class="pagination">
			<span class="pagination__summary">{start}–{end} of {total.toLocaleString('en-US')}</span>
			<div class="pagination__controls">
				<select
					class="input input--sm"
					value={String(pageSize)}
					onchange={(e) => onpagesizechange?.(+e.currentTarget.value)}
					aria-label="Rows per page"
				>
					{#each sizes as s (s)}<option value={String(s)}>{s} / page</option>{/each}
				</select>
				<button class="btn btn--ghost btn--icon" disabled={page <= 1} onclick={() => onpagechange?.(page - 1)} aria-label="Previous page">
					<Icon name="chevron-left" />
				</button>
				<span class="pagination__page">Page {page} / {pages}</span>
				<button class="btn btn--ghost btn--icon" disabled={page >= pages} onclick={() => onpagechange?.(page + 1)} aria-label="Next page">
					<Icon name="chevron-right" />
				</button>
			</div>
		</div>
	{/if}
</app-pagination>
