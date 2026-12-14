<script lang="ts">
	// A feature page that is not ported yet (RISC-15, answer RISC-Q42): the reference's document
	// title and one line, inside the shell. Each feature card replaces the route files that use it.
	interface Props {
		/** The reference's route title, without " · RiskGuard". */
		title: string;
		/** The card that ports the page, when there is one. */
		card?: string;
	}

	let { title, card }: Props = $props();
</script>

<svelte:head>
	<title>{title} · RiskGuard</title>
</svelte:head>

<p class="muted">{title} arrives with its own card{card ? ` (${card})` : ''}.</p>
