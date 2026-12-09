<script lang="ts">
	// The old app-modal (risc-lab cba2465, src/app/shared/components/ui.components.ts). Its output close becomes
	// onclose; its body is children and its [modal-footer] content footer. It fades as the old @fade did.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { fade } from '../transitions';

	interface Props {
		open?: boolean;
		title?: string;
		size?: 'sm' | 'md' | 'lg';
		onclose?: () => void;
		children?: Snippet;
		footer?: Snippet;
		class?: string;
	}

	let { open = false, title = '', size = 'md', onclose, children, footer, class: className = '' }: Props = $props();

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && open) onclose?.();
	}
</script>

<svelte:document {onkeydown} />

<app-modal class={className || undefined}>
	{#if open}
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="modal-backdrop" onclick={() => onclose?.()} in:fade out:fade>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
			<div
				class="modal modal--{size}"
				role="dialog"
				aria-modal="true"
				aria-label={title}
				onclick={(e) => e.stopPropagation()}
			>
				<header class="modal__header">
					<h2>{title}</h2>
					<button class="btn btn--ghost btn--icon" onclick={() => onclose?.()} aria-label="Close"><Icon name="x" /></button>
				</header>
				<div class="modal__body">{@render children?.()}</div>
				<footer class="modal__footer">{@render footer?.()}</footer>
			</div>
		</div>
	{/if}
</app-modal>
