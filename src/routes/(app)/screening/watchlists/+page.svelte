<script lang="ts">
	// The old watchlist browser (risc-lab cba2465, features/screening/watchlist.component.ts): local state, not in the
	// URL. Every load, the first included, waits 200 ms from the last change and then cancels the one before it (the
	// old debounceTime and switchMap).
	import { onMount } from 'svelte';
	import EmptyState from '../../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../../lib/components/ErrorState.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import Pagination from '../../../../lib/components/Pagination.svelte';
	import Skeleton from '../../../../lib/components/Skeleton.svelte';
	import SortHeader, { type SortState } from '../../../../lib/components/SortHeader.svelte';
	import { errorMessage } from '../../../../lib/core/http/api';
	import type { ListQuery, Paged, WatchlistEntry, WatchlistSource } from '../../../../lib/core/models';
	import { screening } from '../../../../lib/core/services/screening';
	import { countryName, flag, formatDate, statusLabel } from '../../../../lib/format';
	import { ALL_SOURCES } from '../screening';
	import { rescreenHref } from '../history/history';

	type WatchlistQuery = {
		q: string;
		source: string;
		type: string;
		sort: string;
		dir: 'asc' | 'desc';
		page: number;
		pageSize: number;
	};

	const DEBOUNCE_MS = 200;
	const DESCRIPTIONS: Record<WatchlistSource, string> = {
		'OFAC SDN': 'US Treasury Specially Designated Nationals',
		'UN Consolidated': 'UN Security Council sanctions',
		'EU Sanctions': 'EU consolidated financial sanctions',
		'UK HMT': 'UK OFSI consolidated list',
		PEP: 'Politically exposed persons & associates'
	};
	const chip = (source: string) => (source === 'PEP' ? 'chip--pep' : 'chip--sanction');

	let query = $state.raw<WatchlistQuery>({ q: '', source: '', type: '', sort: 'name', dir: 'asc', page: 1, pageSize: 20 });
	let result = $state.raw<Paged<WatchlistEntry> | null>(null);
	let loading = $state(true);
	let error = $state('');
	const sortState: SortState = $derived({ sort: query.sort, dir: query.dir });

	let timer: ReturnType<typeof setTimeout> | undefined;
	let request: AbortController | undefined;

	function set(patch: Partial<WatchlistQuery>): void {
		query = { ...query, page: 1, ...patch };
		schedule();
	}

	// Leaving the page stops neither the timer nor the request: the old page had no takeUntil.
	function schedule(): void {
		clearTimeout(timer);
		timer = setTimeout(load, DEBOUNCE_MS);
	}

	async function load(): Promise<void> {
		request?.abort();
		const { signal } = (request = new AbortController());
		loading = true;
		error = '';
		try {
			const res = await screening.watchlist(query as unknown as ListQuery, signal);
			if (signal.aborted) return;
			result = res;
		} catch (err) {
			if (signal.aborted) return;
			error = errorMessage(err);
		}
		loading = false;
	}

	schedule();

	// The old router's scrollPositionRestoration 'top': arriving here, by Back included, lands at the top of the page.
	// The timer lets SvelteKit first restore the position it remembers. Changes on the page are not navigations.
	onMount(() => {
		const timer = setTimeout(() => window.scrollTo(0, 0));
		return () => clearTimeout(timer);
	});
</script>

<svelte:head>
	<title>Watchlists · RiskGuard</title>
</svelte:head>

<div class="source-cards">
	{#each ALL_SOURCES as s (s)}
		<button type="button" class="source-card" class:is-active={query.source === s} onclick={() => set({ source: query.source === s ? '' : s })}>
			<span class="chip chip--sm {chip(s)}">{s}</span>
			<small class="muted">{DESCRIPTIONS[s]}</small>
		</button>
	{/each}
</div>

<section class="card card--flush mt">
	<div class="toolbar">
		<div class="input-icon">
			<Icon name="search" size={16} />
			<input
				class="input"
				type="search"
				placeholder="Search name, alias, programme or ID…"
				value={query.q}
				oninput={(e) => set({ q: e.currentTarget.value })}
				aria-label="Search watchlist"
			/>
		</div>
		<select class="input" value={query.type} onchange={(e) => set({ type: e.currentTarget.value })} aria-label="Type">
			<option value="">Individuals &amp; entities</option>
			<option value="individual">Individuals</option>
			<option value="entity">Entities</option>
		</select>
		<span class="chip"><Icon name="database" size={14} /> {result?.total ?? '…'} entries</span>
	</div>

	{#if error}
		<ErrorState message={error} onretry={() => set({})} />
	{/if}
	{#if loading && !result}
		<Skeleton rows={8} class="pad" />
	{/if}

	{#if !error && result}
		{#if !result.items.length}
			<EmptyState icon="database" title="No list entries match" />
		{:else}
			<div class="table-wrap" class:is-loading={loading}>
				<table class="table">
					<thead>
						<tr>
							<SortHeader key="name" state={sortState} onsortchange={set}>Listed party</SortHeader>
							<SortHeader key="source" state={sortState} onsortchange={set}>List</SortHeader>
							<SortHeader key="program" state={sortState} onsortchange={set} class="hide-sm">Programme</SortHeader>
							<SortHeader key="country" state={sortState} onsortchange={set} class="hide-sm">Country</SortHeader>
							<th class="hide-md">Aliases</th>
							<SortHeader key="addedAt" state={sortState} onsortchange={set} class="hide-md">Listed</SortHeader>
							<th></th>
						</tr>
					</thead>
					<tbody>
						{#each result.items as e (e.id)}
							<tr>
								<td
									><strong>{e.name}</strong>
									<div class="muted small">{e.id} · {statusLabel(e.type)}{#if e.dob}<span>{' · b. '}{formatDate(e.dob, 'y')}</span>{/if}</div></td
								>
								<td><span class="chip chip--sm {chip(e.source)}">{e.source}</span></td>
								<td class="hide-sm">{e.program}</td>
								<td class="hide-sm">{flag(e.country)} {countryName(e.country)}</td>
								<td class="hide-md muted small">{e.aliases.join(' · ')}</td>
								<td class="hide-md">{formatDate(e.addedAt, 'MMM y')}</td>
								<td
									><a class="btn btn--ghost btn--sm" href={rescreenHref({ query: e.name, country: e.country })} title="Screen this name">Test</a></td
								>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
		<Pagination
			page={query.page}
			pageSize={query.pageSize}
			total={result.total}
			onpagechange={(p) => set({ page: p })}
			onpagesizechange={(s) => set({ pageSize: s, page: 1 })}
		/>
	{/if}
</section>
