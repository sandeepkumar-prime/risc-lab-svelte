<script lang="ts">
	// The old SAR filings list (risc-lab cba2465, features/sar/sar-list.component.ts), RISC-58. The filters live in
	// the query string (sar-list.ts holds the old component's logic); every change of the query string or a retry
	// loads the list again, and a newer load cancels the older one, as the old combineLatest + switchMap did. One
	// count request of 1000 on open fills the status strip; its failure leaves '–', as the old subscriber had no error
	// handler. The markup is the old template's, on the shared components. A change of filters is a shallow
	// navigation with the query string in page.state, as the case list does (RISC-51).
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import { openPage } from '../../../lib/layout/keep-place';
	import Badge from '../../../lib/components/Badge.svelte';
	import EmptyState from '../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../lib/components/ErrorState.svelte';
	import Icon from '../../../lib/components/Icon.svelte';
	import PageHeader from '../../../lib/components/PageHeader.svelte';
	import Pagination from '../../../lib/components/Pagination.svelte';
	import Skeleton from '../../../lib/components/Skeleton.svelte';
	import SortHeader, { type SortState } from '../../../lib/components/SortHeader.svelte';
	import { errorMessage } from '../../../lib/core/http/api';
	import type { Paged, Sar, SarStatus } from '../../../lib/core/models';
	import { sars } from '../../../lib/core/services/sars';
	import { money, relativeTime } from '../../../lib/format';
	import {
		JURISDICTIONS,
		SAR_STATUSES,
		clearSearch,
		countByStatus,
		filtersToSearch,
		listQuery,
		parseFilters,
		toggleStatus,
		type SarFilters
	} from './sar-list';

	// The query string: the one a shallow navigation wrote (page.state), else the address the page was opened at.
	const filters = $derived(parseFilters(new URLSearchParams(page.state.sarSearch ?? page.url.search)));
	const sortState: SortState = $derived({ sort: filters.sort, dir: filters.dir });

	let result = $state<Paged<Sar> | null>(null);
	let counts = $state<Partial<Record<SarStatus, number>> | null>(null);
	let loading = $state(true);
	let error = $state('');
	let refresh = $state(0);
	let box: HTMLInputElement | undefined = $state();

	onMount(() => {
		sars.list({ pageSize: 1000 }).then(
			(r) => (counts = countByStatus(r.items)),
			() => undefined
		);
	});

	$effect(() => {
		const f = filters;
		void refresh;
		const controller = new AbortController();
		loading = true;
		error = '';
		// untrack: the request layer reads and writes the app-wide loading count as it starts, and this effect
		// must depend on the filters and the refresh count only.
		untrack(() => sars.list(listQuery(f), controller.signal)).then(
			(res) => {
				// A load cancelled by a newer one never shows, even if its answer was already on the way.
				if (controller.signal.aborted) return;
				result = res;
				loading = false;
			},
			(err: unknown) => {
				if (controller.signal.aborted) return;
				error = errorMessage(err);
				loading = false;
			}
		);
		return () => controller.abort();
	});

	// The address asked for and not yet reached, so a second change made meanwhile builds on the first one.
	let pending: string | null = null;

	// The old Router ignored a navigation to the address it was already at: Enter in the search box fires both the
	// box's "search" event and the form's submit, and the second must add no history entry and no request.
	function navigate(search: string): void {
		if (search === (pending ?? page.state.sarSearch ?? page.url.search)) return;
		pending = search;
		void goto(`${page.url.pathname}${search}`, { reset: false, shallow: true, state: { sarSearch: search } }).finally(() => {
			if (pending === search) pending = null;
		});
	}

	function current(): SarFilters {
		return pending === null ? filters : parseFilters(new URLSearchParams(pending));
	}

	function update(patch: Partial<SarFilters>): void {
		navigate(filtersToSearch(current(), patch));
	}

	function clear(): void {
		navigate(clearSearch());
	}

	function search(event?: Event): void {
		event?.preventDefault();
		update({ q: box?.value ?? '' });
	}

	// The old row's (click)="open(s)". A click on the SAR id link is the link's own (SvelteKit's router takes it at the
	// document, so it must not be stopped there: a stopped click makes the browser load the whole app again).
	function open(event: MouseEvent, s: Sar): void {
		if ((event.target as Element | null)?.closest('a')) return;
		void openPage(`/sar/${s.id}`, event.target);
	}

	// The old (search) binding: the search box's own "search" event (Enter, or its clear button).
	$effect(() => {
		const input = box;
		if (!input) return;
		const onSearch = () => search();
		input.addEventListener('search', onSearch);
		return () => input.removeEventListener('search', onSearch);
	});
</script>

<svelte:head>
	<title>SAR filings · RiskGuard</title>
</svelte:head>

<PageHeader title="SAR filings" subtitle="Suspicious activity reports: drafting, four-eyes review and regulator filing.">
	<a class="btn btn--secondary" href="/cases?status=pending_review,escalated"><Icon name="folder" size={16} /> Cases awaiting SAR decision</a>
</PageHeader>

<div class="status-strip">
	{#each SAR_STATUSES as s (s)}
		<button
			type="button"
			class="status-strip__item"
			class:is-active={filters.status === s}
			onclick={() => update({ status: toggleStatus(current().status, s) })}
		>
			<Badge value={s} kind="sar" />
			<strong>{counts ? (counts[s] ?? 0) : '–'}</strong>
		</button>
	{/each}
</div>

<section class="card card--flush">
	<form class="toolbar" onsubmit={search}>
		<div class="input-icon">
			<Icon name="search" size={16} />
			<input
				bind:this={box}
				class="input"
				type="search"
				placeholder="Search SAR, case, customer or reference…"
				value={filters.q}
				aria-label="Search SARs"
			/>
		</div>
		<select
			class="input"
			value={filters.jurisdiction}
			name="jurisdiction"
			onchange={(e) => update({ jurisdiction: e.currentTarget.value })}
			aria-label="Jurisdiction"
		>
			<option value="">All jurisdictions</option>
			{#each JURISDICTIONS as j (j)}
				<option value={j}>{j}</option>
			{/each}
		</select>
		{#if filters.q || filters.status || filters.jurisdiction}
			<button type="button" class="btn btn--ghost" onclick={clear}><Icon name="x" size={14} /> Clear</button>
		{/if}
	</form>

	{#if error}
		<ErrorState message={error} onretry={() => refresh++} />
	{/if}
	{#if loading && !result}
		<Skeleton rows={8} class="pad" />
	{/if}

	{#if !error && result}
		{#if !result.items.length}
			<EmptyState icon="file" title="No SARs match" message="SARs are drafted from a case once suspicion is confirmed." />
		{/if}
		{#if result.items.length}
			<div class="table-wrap" class:is-loading={loading}>
				<table class="table table--clickable">
					<thead>
						<tr>
							<SortHeader key="id" state={sortState} onsortchange={update}>SAR</SortHeader>
							<SortHeader key="customerName" state={sortState} onsortchange={update}>Subject</SortHeader>
							<SortHeader key="status" state={sortState} onsortchange={update}>Status</SortHeader>
							<th class="hide-md">Jurisdiction</th>
							<SortHeader key="amount" state={sortState} onsortchange={update} class="num">Amount</SortHeader>
							<th class="hide-md">Prepared by</th>
							<SortHeader key="updatedAt" state={sortState} onsortchange={update} class="hide-sm">Updated</SortHeader>
						</tr>
					</thead>
					<tbody>
						{#each result.items as s (s.id)}
							<!-- The old row's (click)="open(s)", with no key binding, as the old template had; the id link is left to the router. -->
							<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
							<tr onclick={(e) => open(e, s)}>
								<td
									><a class="link-strong mono" href="/sar/{s.id}">{s.id}</a>
									<div class="muted small">{s.caseId}</div></td
								>
								<td><strong>{s.customerName}</strong><div class="muted small truncate">{s.typologies.join(', ') || 'No typology selected'}</div></td>
								<td
									><Badge value={s.status} kind="sar" />{#if s.referenceNo}<div class="muted small mono">{s.referenceNo}</div>{/if}</td
								>
								<td class="hide-md">{s.jurisdiction}</td>
								<td class="num">{money(s.amount)}</td>
								<td class="hide-md"
									>{s.preparedBy}{#if s.reviewer}<div class="muted small">Reviewed by {s.reviewer}</div>{/if}</td
								>
								<td class="hide-sm">{relativeTime(s.updatedAt)}</td>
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
			onpagesizechange={(n) => update({ pageSize: n })}
		/>
	{/if}
</section>
