<script lang="ts">
	// The old screening history (risc-lab cba2465, features/screening/screening-history.component.ts). The filters
	// live in the query string (history.ts holds the logic); every change of it, or a refresh, loads the list again,
	// and a newer load cancels an older one, as the old switchMap did.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import Avatar from '../../../../lib/components/Avatar.svelte';
	import Badge from '../../../../lib/components/Badge.svelte';
	import EmptyState from '../../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../../lib/components/ErrorState.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import Modal from '../../../../lib/components/Modal.svelte';
	import Pagination from '../../../../lib/components/Pagination.svelte';
	import Skeleton from '../../../../lib/components/Skeleton.svelte';
	import SortHeader, { type SortState } from '../../../../lib/components/SortHeader.svelte';
	import { errorMessage } from '../../../../lib/core/http/api';
	import type { ListQuery, Paged, ScreeningRun } from '../../../../lib/core/models';
	import { confirm } from '../../../../lib/core/services/confirm.svelte';
	import { screening } from '../../../../lib/core/services/screening';
	import { toast } from '../../../../lib/core/services/toast.svelte';
	import { countryName, flag, relativeTime } from '../../../../lib/format';
	import HitList from '../HitList.svelte';
	import { decisionPrompt, decisionToast } from '../screening';
	import { canDecide, opensRun, parse, rescreenHref, sameSearch, updateSearch, type HistoryFilters } from './history';

	// By the query string's text, so a navigation to the same address does not load again.
	const query = $derived(page.url.search);
	const filters = $derived(parse(new URLSearchParams(query)));
	const sortState: SortState = $derived({ sort: filters.sort, dir: filters.dir });

	let result = $state<Paged<ScreeningRun> | null>(null);
	let loading = $state(true);
	let error = $state('');
	let refresh = $state(0);
	let selected = $state<ScreeningRun | null>(null);
	let box: HTMLInputElement | undefined = $state();

	$effect(() => {
		const f = filters;
		void refresh;
		const request = new AbortController();
		loading = true;
		error = '';
		// untrack: the request layer reads and writes the app-wide loading count as it starts.
		untrack(() => screening.history(f as unknown as ListQuery, request.signal)).then(
			(res) => {
				if (request.signal.aborted) return;
				result = res;
				loading = false;
				// Deep link from "Recent screenings" opens the run directly.
				selected = opensRun(f, res) ?? selected;
			},
			(err: unknown) => {
				if (request.signal.aborted) return;
				error = errorMessage(err);
				loading = false;
			}
		);
		return () => request.abort();
	});

	// The search of a navigation still in flight: a change made before the URL catches up builds on it.
	let pendingSearch: string | null = null;

	function update(patch: Partial<HistoryFilters>): void {
		const current = pendingSearch ?? page.url.search;
		const search = updateSearch(parse(new URLSearchParams(current)), patch);
		if (sameSearch(search, current)) return;
		pendingSearch = search;
		// The old router.navigate([], { queryParams }) left the focus where it was. `reset: false` leaves the scroll
		// too, which the effect below puts back to the top.
		void goto(`${page.url.pathname}${search}`, { reset: false }).finally(() => {
			if (pendingSearch === search) pendingSearch = null;
		});
	}

	// The old router's scrollPositionRestoration 'top': every navigation, Back included, ends at the top of the page.
	// The timer lets SvelteKit first restore the position it remembers, on Back from another page.
	$effect(() => {
		void query;
		const timer = setTimeout(() => window.scrollTo(0, 0));
		return () => clearTimeout(timer);
	});

	function search(event?: Event): void {
		event?.preventDefault();
		update({ q: box?.value ?? '' });
	}

	// The old (search) binding: the search box's own "search" event (Enter, or its clear button).
	$effect(() => {
		const input = box;
		if (!input) return;
		const onSearch = () => search();
		input.addEventListener('search', onSearch);
		return () => input.removeEventListener('search', onSearch);
	});

	// The old (keydown.enter): Enter with no modifier held.
	const isPlainEnter = (e: KeyboardEvent) => e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;

	async function decide(decision: ScreeningRun['decision']): Promise<void> {
		if (!selected) return;
		const run = selected;
		const answer = await confirm.ask(decisionPrompt(run, decision));
		if (!answer.confirmed) return;
		let updated: ScreeningRun;
		try {
			updated = await screening.decide(run.id, decision, answer.comment);
		} catch {
			return; // the request layer has already shown "Action failed"
		}
		const said = decisionToast(updated, updated);
		toast.success(said.title, said.message);
		selected = null;
		refresh++;
	}
</script>

<svelte:head>
	<title>Screening history · RiskGuard</title>
</svelte:head>

<section class="card card--flush">
	<form class="toolbar" onsubmit={search}>
		<div class="input-icon">
			<Icon name="search" size={16} />
			<input
				bind:this={box}
				class="input"
				type="search"
				placeholder="Search name, run ID or analyst…"
				value={filters.q}
				aria-label="Search screenings"
			/>
		</div>
		<select class="input" value={filters.decision} name="decision" onchange={(e) => update({ decision: e.currentTarget.value })} aria-label="Decision">
			<option value="">All decisions</option>
			<option value="pending">Pending review</option>
			<option value="escalated">Escalated</option>
			<option value="true_match">True match</option>
			<option value="cleared">Cleared</option>
		</select>
	</form>

	{#if error}
		<ErrorState message={error} onretry={() => refresh++} />
	{/if}
	{#if loading && !result}
		<Skeleton rows={8} class="pad" />
	{/if}

	{#if !error && result}
		{#if !result.items.length}
			<EmptyState icon="clock" title="No screenings found" message="Run a screening or change the filters." />
		{:else}
			<div class="table-wrap" class:is-loading={loading}>
				<table class="table table--clickable">
					<thead>
						<tr>
							<SortHeader key="id" state={sortState} onsortchange={update} class="hide-sm">Run</SortHeader>
							<SortHeader key="query" state={sortState} onsortchange={update}>Screened name</SortHeader>
							<SortHeader key="hitCount" state={sortState} onsortchange={update} class="num">Matches</SortHeader>
							<SortHeader key="topScore" state={sortState} onsortchange={update} class="num">Top score</SortHeader>
							<SortHeader key="decision" state={sortState} onsortchange={update}>Decision</SortHeader>
							<SortHeader key="by" state={sortState} onsortchange={update} class="hide-md">Analyst</SortHeader>
							<SortHeader key="at" state={sortState} onsortchange={update} class="hide-sm">When</SortHeader>
						</tr>
					</thead>
					<tbody>
						{#each result.items as r (r.id)}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
							<tr onclick={() => (selected = r)} tabindex="0" onkeydown={(e) => isPlainEnter(e) && (selected = r)}>
								<td class="mono hide-sm">{r.id}</td>
								<td><strong>{r.query}</strong>{#if r.country}<div class="muted small">{flag(r.country)} {countryName(r.country)}</div>{/if}</td>
								<td class="num">{r.hitCount}</td>
								<td class="num"><span class:text-danger={r.topScore >= 95}>{r.topScore || '—'}</span></td>
								<td><Badge value={r.decision} /></td>
								<td class="hide-md"><span class="assignee"><Avatar name={r.by} size={22} />{r.by}</span></td>
								<td class="hide-sm">{relativeTime(r.at)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
		<Pagination
			page={filters.page}
			pageSize={filters.pageSize}
			total={result.total}
			onpagechange={(p) => update({ page: p })}
			onpagesizechange={(s) => update({ pageSize: s })}
		/>
	{/if}
</section>

<Modal open={!!selected} title={selected ? 'Screening ' + selected.id : ''} size="lg" onclose={() => (selected = null)}>
	{#if selected}
		<div class="kv-grid">
			<div><span>Screened name</span><strong>{selected.query}</strong></div>
			<div><span>Analyst</span><strong>{selected.by}</strong></div>
			<div><span>Decision</span><Badge value={selected.decision} /></div>
		</div>
		<HitList hits={selected.hits} />
	{/if}
	{#snippet footer()}
		{#if selected}
			{#if canDecide(selected)}
				<button class="btn btn--secondary" onclick={() => decide('cleared')}>No match</button>
				<button class="btn btn--secondary" onclick={() => decide('escalated')}>Escalate</button>
				<button class="btn btn--danger" onclick={() => decide('true_match')}>Confirm true match</button>
			{/if}
			<a class="btn btn--primary" href={rescreenHref(selected)}>Re-screen</a>
		{/if}
	{/snippet}
</Modal>
