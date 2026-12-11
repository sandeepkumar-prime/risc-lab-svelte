<script module lang="ts">
	// The old app-modal listened on document:keydown.escape. Angular 15.2.10 (KeyEventsPlugin.matchEventFullKeyCode)
	// maps the key values Esc and \x1B to Escape, lowercases the key, and prefixes each held modifier among alt,
	// control, meta and shift, so plain `escape` matched only with none of them held. Lowercasing means ESCAPE would
	// match too, as it did there; browsers do not send it.
	const OLD_KEY_MAP: Record<string, string> = { Esc: 'Escape', '\x1B': 'Escape' };

	function isPlainEscape(event: KeyboardEvent): boolean {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
		const key = OLD_KEY_MAP[event.key] || event.key;
		return !!key && key.toLowerCase() === 'escape';
	}
</script>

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
		if (open && isPlainEscape(event)) onclose?.();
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
