<script lang="ts">
	// The old app-notes (risc-lab cba2465, src/app/shared/components/ui.components.ts).
	// The old (add) output becomes the onadd callback.
	import type { Note } from '../core/models';
	import { dateTime } from '../format';
	import Avatar from './Avatar.svelte';
	import EmptyState from './EmptyState.svelte';
	import Icon from './Icon.svelte';

	interface Props {
		notes?: Note[];
		busy?: boolean;
		readonly?: boolean;
		placeholder?: string;
		onadd?: (text: string) => void;
	}

	let { notes = [], busy = false, readonly = false, placeholder = 'Add an investigation note…', onadd }: Props = $props();

	let draft = $state('');

	const sorted = $derived([...notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

	function submit(event: SubmitEvent): void {
		event.preventDefault();
		if (!draft.trim()) return;
		onadd?.(draft.trim());
		draft = '';
	}
</script>

<app-notes>
	{#if !readonly}
		<form class="notes__form" onsubmit={submit}>
			<textarea class="input" rows="3" name="note" bind:value={draft} {placeholder} maxlength="2000"></textarea>
			<div class="notes__actions">
				<span class="muted">{draft.length}/2000</span>
				<button class="btn btn--primary btn--sm" type="submit" disabled={!draft.trim() || busy}>
					<Icon name="send" size={14} />
					{busy ? 'Saving…' : 'Add note'}
				</button>
			</div>
		</form>
	{/if}
	{#if !notes.length}
		<EmptyState icon="message" title="No notes yet" message="Document your findings so reviewers can follow your reasoning." />
	{/if}
	<ul class="notes__list">
		{#each sorted as n}
			<li class="note">
				<Avatar name={n.authorName} size={30} />
				<div>
					<div class="note__meta"><strong>{n.authorName}</strong> <span class="muted">{dateTime(n.createdAt)}</span></div>
					<p class="note__text">{n.text}</p>
				</div>
			</li>
		{/each}
	</ul>
</app-notes>
