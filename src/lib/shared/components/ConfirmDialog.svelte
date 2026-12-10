<!-- The confirm dialog, ported from the reference's ConfirmDialogComponent (shared/components/overlay.components.ts).
     The comment is kept when one question replaces another, and cleared only after OK or Cancel, as before. -->
<script lang="ts">
	import { confirm } from '../../core/services/confirm.svelte';
	import { autofocus } from '../actions/autofocus';
	import { fadeIn, fadeOut } from '../transitions';

	let comment = $state('');

	function ok(): void {
		confirm.resolve(true, comment.trim());
		comment = '';
	}

	function cancel(): void {
		confirm.resolve(false);
		comment = '';
	}
</script>

{#if confirm.pending}
	{@const options = confirm.pending.options}
	<!-- The backdrop cancels on a click, as in the reference; the keyboard cancels with the Cancel button. -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="modal-backdrop" in:fadeIn out:fadeOut onclick={cancel}>
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_interactive_supports_focus -->
		<div class="modal modal--sm" role="alertdialog" aria-modal="true" aria-label={options.title} onclick={(e) => e.stopPropagation()}>
			<header class="modal__header"><h2>{options.title}</h2></header>
			<div class="modal__body">
				<p>{options.message}</p>
				{#if options.commentLabel}
					<label class="field">
						<span class="field__label">{options.commentLabel}{#if options.commentRequired}<em>{' *'}</em>{/if}</span>
						<textarea class="input" rows="3" bind:value={comment} use:autofocus></textarea>
					</label>
				{/if}
			</div>
			<footer class="modal__footer">
				<button class="btn btn--ghost" onclick={cancel}>{options.cancelLabel || 'Cancel'}</button>
				<button class="btn {options.danger ? 'btn--danger' : 'btn--primary'}" disabled={!!options.commentRequired && !comment.trim()} onclick={ok}>
					{options.confirmLabel || 'Confirm'}
				</button>
			</footer>
		</div>
	</div>
{/if}
