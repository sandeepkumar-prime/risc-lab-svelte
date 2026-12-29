<script lang="ts">
	// The signed-in part of the app: the reference's shell (risc-lab cba2465, src/app/layout/
	// shell.component.html and .ts), ported for RISC-15. The sidebar and top bar are their own
	// components; this frame holds the collapse and phone-menu state, the progress bar and the page.
	import { afterNavigate } from '$app/navigation';
	import { createLoadingIndicator } from '../../lib/core/services/loading.svelte';
	import { samePageCheck } from '../../lib/layout/same-page';
	import Sidebar from '../../lib/layout/Sidebar.svelte';
	import Topbar from '../../lib/layout/Topbar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const SIDEBAR_KEY = 'riskguard.sidebar';

	let sidebarOpen = $state(false);
	let collapsed = $state(localStorage.getItem(SIDEBAR_KEY) === 'collapsed');
	const loading = createLoadingIndicator();

	function toggleCollapsed(): void {
		collapsed = !collapsed;
		localStorage.setItem(SIDEBAR_KEY, collapsed ? 'collapsed' : 'expanded');
	}

	const samePage = samePageCheck();
	afterNavigate((navigation) => {
		if (samePage(navigation)) return;
		sidebarOpen = false;
	});
</script>

<!-- RISC-70: links in the signed-in app leave focus where the person was, as the old app did (keep-place.ts); the root layout's rule scrolls to the top. -->
<div class="shell" class:shell--collapsed={collapsed} class:shell--menu-open={sidebarOpen} data-sveltekit-reset="false">
	{#if loading.visible}<div class="progress"><div class="progress__bar"></div></div>{/if}

	<Sidebar {collapsed} onToggleCollapsed={toggleCollapsed} />
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="sidebar-scrim" onclick={() => (sidebarOpen = false)}></div>

	<div class="main">
		<Topbar onToggleMenu={() => (sidebarOpen = !sidebarOpen)} />

		<main class="content" id="main">
			{@render children()}
		</main>
	</div>
</div>
