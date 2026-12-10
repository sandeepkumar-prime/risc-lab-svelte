<!-- The toast list, ported from the reference's ToastContainerComponent (shared/components/overlay.components.ts). -->
<script lang="ts">
	import Icon from '../../components/Icon.svelte';
	import { toast, type ToastKind } from '../../core/services/toast.svelte';
	import { slideIn, slideOut } from '../transitions';

	const icons: Record<ToastKind, string> = { success: 'check', error: 'alert', info: 'info', warning: 'alert' };
</script>

<div class="toasts" aria-live="polite">
	{#each toast.toasts as t (t.id)}
		<div class="toast toast--{t.kind}" in:slideIn out:slideOut>
			<Icon name={icons[t.kind]} size={18} />
			<div class="toast__body">
				<strong>{t.title}</strong>
				{#if t.message}<p>{t.message}</p>{/if}
			</div>
			<button class="btn btn--ghost btn--icon btn--sm" onclick={() => toast.dismiss(t.id)} aria-label="Dismiss"><Icon name="x" size={14} /></button>
		</div>
	{/each}
</div>
