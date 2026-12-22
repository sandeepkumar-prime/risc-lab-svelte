<script lang="ts">
	// The old admin area's layout (risc-lab cba2465, features/admin/admin-layout.component.ts), RISC-61: the page
	// header and the three section tabs over each child page. No <title> here: each child sets its own, as the old
	// routes did. The role guard is in +layout.ts.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Icon from '../../../lib/components/Icon.svelte';
	import PageHeader from '../../../lib/components/PageHeader.svelte';

	let { children }: { children: Snippet } = $props();

	const path = $derived(page.url.pathname.replace(/\/+$/, ''));
	// routerLinkActive: "Users & roles" only on exactly /admin with no query string (Angular's exact match compares it,
	// and ignores the fragment), the others on their own address and below.
	const isActive = (href: string, exact = false) =>
		exact ? path === href && page.url.search === '' : path === href || path.startsWith(`${href}/`);
</script>

<PageHeader title="Administration" subtitle="Access control, the immutable audit trail and demo environment settings." />
<nav class="tabs" aria-label="Administration sections">
	<a class="tabs__tab" class:tabs__tab--active={isActive('/admin', true)} href="/admin"><Icon name="users" size={14} /> Users &amp; roles</a>
	<a class="tabs__tab" class:tabs__tab--active={isActive('/admin/audit')} href="/admin/audit"><Icon name="list" size={14} /> Audit trail</a>
	<a class="tabs__tab" class:tabs__tab--active={isActive('/admin/system')} href="/admin/system"
		><Icon name="database" size={14} /> System &amp; mock API</a
	>
</nav>
{@render children()}
