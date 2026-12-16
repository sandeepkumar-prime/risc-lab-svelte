<script lang="ts">
	// The old app-error-state (risc-lab cba2465, src/app/shared/components/ui.components.ts). Its output retry
	// becomes onretry; the button is drawn whether or not a page listens.
	import Icon from './Icon.svelte';

	interface Props {
		title?: string;
		message?: string;
		onretry?: () => void;
		class?: string;
	}

	let { title = 'Could not load data', message = '', onretry, class: className = '' }: Props = $props();
</script>

<app-error-state class={className || undefined}>
	<div class="state state--error" role="alert">
		<div class="state__icon"><Icon name="alert" size={28} /></div>
		<h3>{title}</h3>
		<p>{message}</p>
		<button class="btn btn--secondary" onclick={() => onretry?.()}><Icon name="refresh" size={16} /> Try again</button>
	</div>
</app-error-state>
