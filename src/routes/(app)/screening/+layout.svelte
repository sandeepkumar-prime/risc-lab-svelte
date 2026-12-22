<script lang="ts">
	// The old screening area's layout (risc-lab cba2465, features/screening/screening.module.ts,
	// ScreeningLayoutComponent): the page header and the three section tabs over each child page. No <title>
	// here: each child sets its own, as the old routes did.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Icon from '../../../lib/components/Icon.svelte';
	import PageHeader from '../../../lib/components/PageHeader.svelte';

	let { children }: { children: Snippet } = $props();

	const path = $derived(page.url.pathname.replace(/\/+$/, ''));
	// routerLinkActive: "Screen a name" only on exactly /screening, the others on their own address and below.
	const isActive = (href: string, exact = false) => (exact ? path === href : path === href || path.startsWith(`${href}/`));
</script>

<PageHeader title="Sanctions & PEP screening" subtitle="Fuzzy-match names against OFAC SDN, UN, EU, UK HMT and PEP lists." />
<nav class="tabs" aria-label="Screening sections">
	<a class="tabs__tab" class:tabs__tab--active={isActive('/screening', true)} href="/screening"><Icon name="search" size={14} /> Screen a name</a>
	<a class="tabs__tab" class:tabs__tab--active={isActive('/screening/history')} href="/screening/history"
		><Icon name="clock" size={14} /> Screening history</a
	>
	<a class="tabs__tab" class:tabs__tab--active={isActive('/screening/watchlists')} href="/screening/watchlists"
		><Icon name="database" size={14} /> Watchlists</a
	>
</nav>
{@render children()}
