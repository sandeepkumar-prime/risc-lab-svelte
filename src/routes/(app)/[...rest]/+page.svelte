<script lang="ts">
	// The reference's not-found page (features/auth/not-found.component.ts, RISC-11), for any address
	// inside the app that no page answers.
	import { EmptyState } from '#lib';
</script>

<svelte:head>
	<title>Not found · RiskGuard</title>
</svelte:head>

<EmptyState
	icon="search"
	title="Page not found"
	message="The page you are looking for does not exist or you do not have access to it."
>
	<a class="btn btn--primary" href="/dashboard">Back to dashboard</a>
</EmptyState>
