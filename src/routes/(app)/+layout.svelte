<script lang="ts">
	// The signed-in part of the app. A bare frame until the shell card (RISC-15) adds the navigation,
	// top bar and account menu here.
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

{@render children()}
