<script lang="ts">
	// The old hit list (risc-lab cba2465, features/screening/hit-list.component.ts): ranked potential watchlist
	// matches, each row a button that opens the list record. Styles are the shared ones in app.css.
	import EmptyState from '../../../lib/components/EmptyState.svelte';
	import Icon from '../../../lib/components/Icon.svelte';
	import type { ScreeningHit } from '../../../lib/core/models';
	import { countryName, flag, formatDate, statusLabel } from '../../../lib/format';
	import { band } from './screening';

	let { hits = [] }: { hits?: ScreeningHit[] } = $props();
	let open = $state(-1);
</script>

{#if !hits.length}
	<EmptyState
		icon="shield-check"
		title="No potential matches"
		message="No watchlist entry scored above the match threshold. The name can be cleared."
	/>
{/if}
{#if hits.length}
	<ul class="hits">
		{#each hits as h, i (i)}
			<li class="hit" class:is-open={open === i}>
				<button type="button" class="hit__row" onclick={() => (open = open === i ? -1 : i)} aria-expanded={open === i}>
					<span class="hit__score hit__score--{band(h.score)}">{h.score}</span>
					<span class="hit__main">
						<strong>{h.entry.name}</strong>
						<span class="muted small"
							>Matched on “{h.matchedOn}” · {statusLabel(h.entry.type)} · {flag(h.entry.country)} {countryName(h.entry.country)}</span
						>
					</span>
					<span class="chip chip--sm hit__source {h.entry.source === 'PEP' ? 'chip--pep' : 'chip--sanction'}">{h.entry.source}</span>
					<span class="hit__bar hide-sm"><span style:width="{h.score}%" class="hit__bar-fill--{band(h.score)}"></span></span>
					<Icon name={open === i ? 'chevron-up' : 'chevron-down'} size={16} />
				</button>
				{#if open === i}
					<div class="hit__detail">
						<dl class="dl dl--wide">
							<dt>List entry ID</dt><dd class="mono">{h.entry.id}</dd>
							<dt>Source list</dt><dd>{h.entry.source}</dd>
							<dt>Programme</dt><dd>{h.entry.program}</dd>
							<dt>Aliases</dt><dd>{h.entry.aliases.join(' · ') || '—'}</dd>
							{#if h.entry.dob}<dt>Date of birth</dt><dd>{formatDate(h.entry.dob, 'MMM d, y')}</dd>{/if}
							<dt>Listed since</dt><dd>{formatDate(h.entry.addedAt, 'MMM d, y')}</dd>
						</dl>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
{/if}
