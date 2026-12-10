<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { ConfirmDialog, ToastContainer } from '#lib';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
<!-- Mounted once for the whole app, after the page, as the reference's app.component.ts does. -->
<ToastContainer />
<ConfirmDialog />
