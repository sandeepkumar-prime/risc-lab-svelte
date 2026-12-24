<script lang="ts">
	// The old customer list (risc-lab cba2465, features/customers/customer-list.component.{ts,html}), RISC-29.
	// The filters live in the query string (customer-list.ts holds the old component's logic); every change of
	// the query string, or a retry, loads the list again, and a newer load cancels the older one, as the old
	// combineLatest + switchMap did. The markup is the old template's, on the shared components.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import Avatar from '../../../lib/components/Avatar.svelte';
	import Badge from '../../../lib/components/Badge.svelte';
	import EmptyState from '../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../lib/components/ErrorState.svelte';
	import Icon from '../../../lib/components/Icon.svelte';
	import PageHeader from '../../../lib/components/PageHeader.svelte';
	import Pagination from '../../../lib/components/Pagination.svelte';
	import RiskScore from '../../../lib/components/RiskScore.svelte';
	import Skeleton from '../../../lib/components/Skeleton.svelte';
	import SortHeader, { type SortState } from '../../../lib/components/SortHeader.svelte';
	import { errorMessage } from '../../../lib/core/http/api';
	import type { Customer, ListQuery, Paged } from '../../../lib/core/models';
	import { customers } from '../../../lib/core/services/customer';
	import { countryName, flag, formatDate, statusLabel } from '../../../lib/format';
	import { sameSearch } from '../../../lib/same-search';
	import {
		FLAG_OPTIONS,
		RISK_LEVELS,
		activeFilterCount,
		hasInList,
		isReviewDue,
		parse,
		toggleList,
		updateSearch,
		type CustomerFilters
	} from './customer-list';

	const filters = $derived(parse(page.url.searchParams));
	const sortState: SortState = $derived({ sort: filters.sort, dir: filters.dir });
	const filterCount = $derived(activeFilterCount(filters));

	let result = $state<Paged<Customer> | null>(null);
	let loading = $state(true);
	let error = $state('');
	let refresh = $state(0);
	let box: HTMLInputElement | undefined = $state();

	$effect(() => {
		const f = filters;
		void refresh;
		const controller = new AbortController();
		loading = true;
		error = '';
		// untrack: the request layer reads and writes the app-wide loading count as it starts, and this effect
		// must depend on the filters and the retry count only, or each answer would start another load.
		untrack(() => customers.list(f as unknown as ListQuery, controller.signal)).then(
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

	// The address asked for and not yet reached.
	let pending: string | null = null;

	function navigate(search: string): void {
		// The old Router ignored a navigation to the address it was at, or on its way to.
		if (sameSearch(search, pending ?? page.url.search)) return;
		pending = search;
		// The old router.navigate([], { queryParams }) left the focus where it was: `reset: false` keeps it. The scroll
		// goes to the top by the shell's rule (src/lib/layout/scroll-to-top.ts).
		void goto(`${page.url.pathname}${search}`, { reset: false }).finally(() => {
			if (pending === search) pending = null;
		});
	}

	function update(patch: Partial<CustomerFilters>): void {
		navigate(updateSearch(filters, patch));
	}

	function clearFilters(): void {
		navigate('');
	}

	function retry(): void {
		refresh++;
	}

	function search(event?: Event): void {
		event?.preventDefault();
		update({ q: box?.value ?? '' });
	}

	// The old (search) binding: the search box's own "search" event (Enter, or its clear button). Svelte's
	// element types have no onsearch attribute, so it is added here.
	$effect(() => {
		const input = box;
		if (!input) return;
		const onSearch = () => search();
		input.addEventListener('search', onSearch);
		return () => input.removeEventListener('search', onSearch);
	});
</script>

<svelte:head>
	<title>Customers · RiskGuard</title>
</svelte:head>

<PageHeader title="Customers" subtitle="Customer due diligence: risk ratings, KYC status and periodic reviews.">
	<a class="btn btn--primary" href="/customers/onboard"><Icon name="user-plus" size={16} /> Onboard customer</a>
</PageHeader>

<section class="card card--flush">
	<form class="toolbar" onsubmit={search}>
		<div class="input-icon">
			<Icon name="search" size={16} />
			<input
				bind:this={box}
				class="input"
				type="search"
				placeholder="Search name, ID, email or industry…"
				value={filters.q}
				aria-label="Search customers"
			/>
		</div>
		<select
			class="input"
			value={filters.kycStatus}
			name="kyc"
			onchange={(e) => update({ kycStatus: e.currentTarget.value })}
			aria-label="KYC status"
		>
			<option value="">Any KYC status</option>
			<option value="verified">Verified</option>
			<option value="pending">Pending</option>
			<option value="expired">Expired</option>
			<option value="rejected">Rejected</option>
		</select>
		<select
			class="input"
			value={filters.type}
			name="type"
			onchange={(e) => update({ type: e.currentTarget.value })}
			aria-label="Customer type"
		>
			<option value="">Individuals &amp; businesses</option>
			<option value="individual">Individuals</option>
			<option value="business">Businesses</option>
		</select>
		<select
			class="input"
			value={filters.segment}
			name="segment"
			onchange={(e) => update({ segment: e.currentTarget.value })}
			aria-label="Segment"
		>
			<option value="">All segments</option>
			<option value="retail">Retail</option>
			<option value="private">Private banking</option>
			<option value="sme">SME</option>
			<option value="corporate">Corporate</option>
		</select>
		{#if filterCount}
			<button type="button" class="btn btn--ghost" onclick={clearFilters}><Icon name="x" size={14} /> Clear ({filterCount})</button>
		{/if}
	</form>
	<div class="filter-panel">
		<div class="chip-toggle-group">
			<span class="filter-panel__label">Risk</span>
			{#each RISK_LEVELS as r (r)}
				<button
					type="button"
					class="chip-toggle"
					class:is-active={hasInList(filters.riskLevel, r)}
					aria-pressed={hasInList(filters.riskLevel, r)}
					onclick={() => update({ riskLevel: toggleList(filters.riskLevel, r) })}>{statusLabel(r)}</button
				>
			{/each}
		</div>
		<div class="chip-toggle-group">
			<span class="filter-panel__label">Flags</span>
			{#each FLAG_OPTIONS as f (f.value)}
				<button
					type="button"
					class="chip-toggle"
					class:is-active={hasInList(filters.flags, f.value)}
					aria-pressed={hasInList(filters.flags, f.value)}
					onclick={() => update({ flags: toggleList(filters.flags, f.value) })}>{f.label}</button
				>
			{/each}
			<button
				type="button"
				class="chip-toggle"
				class:is-active={filters.reviewDue === 'true'}
				aria-pressed={filters.reviewDue === 'true'}
				onclick={() => update({ reviewDue: filters.reviewDue === 'true' ? '' : 'true' })}>Review due ≤ 30 days</button
			>
		</div>
	</div>

	{#if error}
		<ErrorState message={error} onretry={retry} />
	{/if}
	{#if loading && !result}
		<Skeleton rows={8} class="pad" />
	{/if}

	{#if !error && result}
		{#if !result.items.length}
			<EmptyState icon="users" title="No customers match" message="Try removing some filters.">
				<button class="btn btn--secondary" onclick={clearFilters}>Clear filters</button>
			</EmptyState>
		{/if}
		{#if result.items.length}
			<div class="table-wrap" class:is-loading={loading}>
				<table class="table">
					<thead>
						<tr>
							<SortHeader key="name" state={sortState} onsortchange={update}>Customer</SortHeader>
							<SortHeader key="riskScore" state={sortState} onsortchange={update}>Risk</SortHeader>
							<SortHeader key="segment" state={sortState} onsortchange={update} class="hide-sm">Segment</SortHeader>
							<SortHeader key="country" state={sortState} onsortchange={update} class="hide-md">Country</SortHeader>
							<SortHeader key="kycStatus" state={sortState} onsortchange={update}>KYC</SortHeader>
							<th class="hide-md">Flags</th>
							<SortHeader key="nextReviewAt" state={sortState} onsortchange={update} class="hide-sm">Next review</SortHeader>
						</tr>
					</thead>
					<tbody>
						{#each result.items as c (c.id)}
							<tr>
								<td>
									<div class="cell-entity">
										<Avatar name={c.name} size={32} />
										<div>
											<a class="link-strong" href="/customers/{c.id}">{c.name}</a>
											<div class="muted small">{c.id} · {c.industry}</div>
										</div>
									</div>
								</td>
								<td>
									<div class="cell-entity">
										<RiskScore score={c.riskScore} level={c.riskLevel} size={36} /><Badge value={c.riskLevel} dot={false} />
									</div>
								</td>
								<td class="hide-sm">{statusLabel(c.segment)}<div class="muted small">{statusLabel(c.type)}</div></td>
								<td class="hide-md">{flag(c.country)} {countryName(c.country)}</td>
								<td><Badge value={c.kycStatus} /></td>
								<td class="hide-md">
									<div class="chips">
										{#if c.pep}<span class="chip chip--sm chip--pep">PEP</span>{/if}
										{#if c.sanctionsHit}<span class="chip chip--sm chip--sanction">Sanctions</span>{/if}
										{#if c.adverseMedia}<span class="chip chip--sm">Media</span>{/if}
										{#if !c.pep && !c.sanctionsHit && !c.adverseMedia}<span class="muted">—</span>{/if}
									</div>
								</td>
								<td class="hide-sm" class:text-danger={isReviewDue(c)}>{formatDate(c.nextReviewAt, 'MMM d, y')}</td>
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
