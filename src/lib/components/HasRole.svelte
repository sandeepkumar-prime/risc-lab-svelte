<script lang="ts">
	// The old *appHasRole structural directive (risc-lab cba2465, src/app/shared/directives/directives.ts) as a
	// component: `<HasRole roles={['admin']}>...{#snippet fallback()}...{/snippet}</HasRole>`. The old
	// appHasRoleElse template is the fallback snippet. Reading auth.user ($state) follows sign-in and sign-out,
	// as the old user$ subscription did. It draws no element of its own. Display only: route guards check access.
	import type { Snippet } from 'svelte';
	import type { Role } from '../core/models';
	import { auth } from '../core/services/auth.svelte';

	interface Props {
		roles?: Role[];
		children?: Snippet;
		fallback?: Snippet;
	}

	let { roles = [], children, fallback }: Props = $props();

	const allowed = $derived(!!auth.user && roles.includes(auth.user.role));
</script>

{#if allowed}
	{@render children?.()}
{:else}
	{@render fallback?.()}
{/if}
