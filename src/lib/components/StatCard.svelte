<script lang="ts">
	// The old app-stat-card (risc-lab cba2465, src/app/shared/components/ui.components.ts). Its routerLink and
	// queryParams become one href, with the query written as Angular's router writes it.
	import Icon from './Icon.svelte';

	interface Props {
		label?: string;
		value?: string | number | null;
		hint?: string;
		icon?: string;
		tone?: 'blue' | 'red' | 'amber' | 'green' | 'violet' | 'slate';
		link?: string | (string | number)[] | null;
		queryParams?: Record<string, string> | null;
		class?: string;
	}

	let {
		label = '',
		value = '',
		hint = '',
		icon = 'activity',
		tone = 'blue',
		link = null,
		queryParams = null,
		class: className = ''
	}: Props = $props();

	// Angular's encodeUriQuery: encodeURIComponent, then @ : $ , ; written plainly.
	const encode = (s: string) =>
		encodeURIComponent(s)
			.replace(/%40/g, '@')
			.replace(/%3A/gi, ':')
			.replace(/%24/g, '$')
			.replace(/%2C/gi, ',')
			.replace(/%3B/gi, ';');

	const href = $derived.by(() => {
		if (link === null || link === undefined) return undefined;
		const path = Array.isArray(link) ? link.join('/') : link;
		const query = Object.entries(queryParams ?? {})
			.map(([k, v]) => `${encode(k)}=${encode(String(v))}`)
			.join('&');
		return query ? `${path}?${query}` : path;
	});
</script>

<app-stat-card class={className || undefined}>
	<a class="stat-card stat-card--{tone}" {href}>
		<div class="stat-card__icon"><Icon name={icon} size={20} /></div>
		<div class="stat-card__body">
			<span class="stat-card__label">{label}</span>
			<strong class="stat-card__value">{value ?? ''}</strong>
			{#if hint}<span class="stat-card__hint">{hint}</span>{/if}
		</div>
	</a>
</app-stat-card>
