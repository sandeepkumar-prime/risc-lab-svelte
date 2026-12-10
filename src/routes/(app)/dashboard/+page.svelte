<script lang="ts">
	// A placeholder where sign-in lands (RISC-11), so the sign-in flow can be tried before the
	// dashboard is ported. The dashboard's own card replaces this file.
	import { auth } from '../../../lib/core/services/auth.svelte';
	import { ROLE_LABEL } from '../../../lib/core/reference';
</script>

<svelte:head>
	<title>Dashboard · RiskGuard</title>
</svelte:head>

<h1>Dashboard</h1>
{#if auth.user}
	<p class="muted">Signed in as {auth.user.name} ({ROLE_LABEL[auth.user.role]}). The dashboard arrives with its own card.</p>
{/if}
<button class="btn" type="button" onclick={() => auth.logout()}>Sign out</button>
