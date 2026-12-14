<script lang="ts">
	// The sidebar of the reference's shell (risc-lab cba2465, src/app/layout/shell.component.html):
	// brand, the role-filtered links in their sections, the active link, and the collapse button.
	import { page } from '$app/state';
	import Icon from '../components/Icon.svelte';
	import { auth } from '../core/services/auth.svelte';
	import { isActive, visibleNav } from './nav';

	interface Props {
		collapsed: boolean;
		onToggleCollapsed: () => void;
	}

	let { collapsed, onToggleCollapsed }: Props = $props();

	const sections = $derived(visibleNav(auth.user?.role));
</script>

<aside class="sidebar" aria-label="Primary">
	<div class="sidebar__brand">
		<span class="brand-mark"><Icon name="shield" size={20} stroke={2.4} /></span>
		<span class="sidebar__brand-text">RiskGuard <small>Financial Crime Suite</small></span>
	</div>
	<nav class="sidebar__nav" aria-label="Main">
		{#each sections as section (section.name)}
			<div class="sidebar__section">
				<span class="sidebar__section-title">{section.name}</span>
				{#each section.items as item (item.link)}
					<a
						class="sidebar__link"
						class:sidebar__link--active={isActive(page.url.pathname, item.link)}
						href={item.link}
						title={collapsed ? item.label : undefined}
					>
						<Icon name={item.icon} />
						<span class="sidebar__label">{item.label}</span>
					</a>
				{/each}
			</div>
		{/each}
	</nav>
	<button class="sidebar__collapse" onclick={onToggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
		<Icon name={collapsed ? 'chevron-right' : 'chevron-left'} />
		<span class="sidebar__label">Collapse</span>
	</button>
</aside>
