<script lang="ts">
	// The old transaction explorer (risc-lab cba2465, features/transactions/transaction-explorer.component.{ts,html}),
	// slice A of RISC-53: the list. The filters live in the query string (transaction-list.ts holds the old
	// component's logic); every change of the query string, or a retry, loads the list again, and an answer a newer
	// load has overtaken is dropped, as the old switchMap did. No row details and no More filters panel until RISC-54
	// (known differences 1 and 2, agreed in RISC-Q104); a bookmark with those filters still filters the list.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import Badge from '../../../lib/components/Badge.svelte';
	import EmptyState from '../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../lib/components/ErrorState.svelte';
	import Icon from '../../../lib/components/Icon.svelte';
	import Modal from '../../../lib/components/Modal.svelte';
	import PageHeader from '../../../lib/components/PageHeader.svelte';
	import Pagination from '../../../lib/components/Pagination.svelte';
	import Skeleton from '../../../lib/components/Skeleton.svelte';
	import SortHeader, { type SortState } from '../../../lib/components/SortHeader.svelte';
	import { errorMessage } from '../../../lib/core/http/api';
	import type { Country, ListQuery, Transaction } from '../../../lib/core/models';
	import { customers, type TransactionPage } from '../../../lib/core/services/customer';
	import { toast } from '../../../lib/core/services/toast.svelte';
	import { HIGH_RISK_COUNTRIES, referenceData } from '../../../lib/core/reference';
	import { countryName, flag, formatDate, money } from '../../../lib/format';
	import { sameSearch } from '../../../lib/same-search';
	import {
		CHANNELS,
		EXPORT_LIMIT,
		QUICK_RANGES,
		activeFilterCount,
		detailLinks,
		exportFileName,
		exportToast,
		hasChannel,
		net,
		opensAdvanced,
		parse,
		quickRange,
		toCsv,
		toggleChannel,
		updateSearch,
		type TransactionFilters
	} from './transaction-list';

	const filters = $derived(parse(page.url.searchParams));
	const sortState: SortState = $derived({ sort: filters.sort, dir: filters.dir });
	const filterCount = $derived(activeFilterCount(filters));

	let result = $state<TransactionPage | null>(null);
	let loading = $state(true);
	let error = $state('');
	let exporting = $state(false);
	let refresh = $state(0);
	let box: HTMLInputElement | undefined = $state();
	let showAdvanced = $state(false);
	let selected = $state<Transaction | null>(null);
	let countries = $state<Country[]>([]);

	void referenceData.countries().then((list) => (countries = list));

	// The old queryParamMap subscription: an advanced filter in the URL opens the panel, which then stays open.
	$effect(() => {
		const f = filters;
		showAdvanced = opensAdvanced(untrack(() => showAdvanced), f);
	});

	// Angular's number pipe in en-US: digits grouped by thousands.
	const count = (n: number) => n.toLocaleString('en-US');
	const isHighRisk = (code: string) => HIGH_RISK_COUNTRIES.includes(code);
	// The old (keydown.enter): Enter with no modifier held, as Angular's key-event plugin matched it.
	const isPlainEnter = (e: KeyboardEvent) => e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;

	$effect(() => {
		const f = filters;
		void refresh;
		let stale = false;
		loading = true;
		error = '';
		// untrack: the request layer reads and writes the app-wide loading count as it starts, and this effect
		// must depend on the filters and the retry count only.
		untrack(() => customers.transactions(f as unknown as ListQuery)).then(
			(res) => {
				if (stale) return;
				result = res;
				loading = false;
			},
			(err: unknown) => {
				if (stale) return;
				error = errorMessage(err);
				loading = false;
			}
		);
		return () => {
			stale = true;
		};
	});

	// The search of a navigation still in flight: a change made before the URL catches up (Clear, then a
	// filter at once) builds on it, not on the URL it replaces.
	let pendingSearch: string | null = null;

	function navigate(search: string): void {
		// The old Router ignored a navigation to the address it was at, or on its way to.
		if (sameSearch(search, pendingSearch ?? page.url.search)) return;
		pendingSearch = search;
		// The old router.navigate([], { queryParams }) left the focus where it was: `reset: false` keeps it. The scroll
		// goes to the top by the shell's rule (src/lib/layout/scroll-to-top.ts).
		void goto(`${page.url.pathname}${search}`, { reset: false }).finally(() => {
			if (pendingSearch === search) pendingSearch = null;
		});
	}

	function update(patch: Partial<TransactionFilters>): void {
		const current = pendingSearch === null ? filters : parse(new URLSearchParams(pendingSearch));
		navigate(updateSearch(current, patch));
	}

	/** The old row click: a click on the row's link is the link's own. */
	function open(event: MouseEvent, t: Transaction): void {
		if ((event.target as Element | null)?.closest('a')) return;
		selected = t;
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

	/** Every row matching the current filters (not just the visible page), up to 200, as CSV. */
	async function exportCsv(): Promise<void> {
		if (!result) return;
		exporting = true;
		try {
			const res = await customers.transactions({ ...filters, page: 1, pageSize: EXPORT_LIMIT } as unknown as ListQuery);
			const blob = new Blob([toCsv(res.items)], { type: 'text/csv;charset=utf-8' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = exportFileName();
			a.click();
			URL.revokeObjectURL(url);
			exporting = false;
			toast.success('Export ready', exportToast(res.items.length, res.total));
		} catch {
			exporting = false;
		}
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
	<title>Transactions · RiskGuard</title>
</svelte:head>

<PageHeader title="Transactions" subtitle="Explore customer activity across all channels and drill into anything that looks unusual.">
	<button class="btn btn--secondary" onclick={exportCsv} disabled={!result?.total || exporting}
		><Icon name="download" size={16} /> {exporting ? 'Exporting…' : 'Export CSV'}</button
	>
</PageHeader>

{#if result}
	<div class="grid grid--stats">
		<div class="stat-card stat-card--slate">
			<div class="stat-card__icon"><Icon name="list" size={20} /></div>
			<div class="stat-card__body">
				<span class="stat-card__label">Matching transactions</span><strong class="stat-card__value">{count(result.total)}</strong>
			</div>
		</div>
		<div class="stat-card stat-card--green">
			<div class="stat-card__icon"><Icon name="arrow-down-left" size={20} /></div>
			<div class="stat-card__body">
				<span class="stat-card__label">Total inflow</span><strong class="stat-card__value">{money(result.totals.inflow, 'USD', true)}</strong>
			</div>
		</div>
		<div class="stat-card stat-card--red">
			<div class="stat-card__icon"><Icon name="arrow-up-right" size={20} /></div>
			<div class="stat-card__body">
				<span class="stat-card__label">Total outflow</span><strong class="stat-card__value">{money(result.totals.outflow, 'USD', true)}</strong>
				<span class="stat-card__hint">Net {money(net(result.totals), 'USD', true)}</span>
			</div>
		</div>
		<button
			type="button"
			class="stat-card stat-card--amber stat-card--button"
			onclick={() => update({ flagged: filters.flagged === 'true' ? '' : 'true' })}
		>
			<div class="stat-card__icon"><Icon name="flag" size={20} /></div>
			<div class="stat-card__body">
				<span class="stat-card__label">Flagged by monitoring</span><strong class="stat-card__value">{count(result.totals.flagged)}</strong>
				<span class="stat-card__hint">{filters.flagged === 'true' ? 'Showing flagged only · click to clear' : 'Click to show only flagged'}</span>
			</div>
		</button>
	</div>
{/if}

<section class="card card--flush mt">
	<form class="toolbar" onsubmit={search}>
		<div class="input-icon">
			<Icon name="search" size={16} />
			<input
				bind:this={box}
				class="input"
				type="search"
				placeholder="Search ID, customer, counterparty or description…"
				value={filters.q}
				aria-label="Search transactions"
			/>
		</div>
		<select
			class="input"
			value={filters.direction}
			name="direction"
			onchange={(e) => update({ direction: e.currentTarget.value })}
			aria-label="Direction"
		>
			<option value="">In &amp; out</option>
			<option value="in">Inbound only</option>
			<option value="out">Outbound only</option>
		</select>
		<select
			class="input"
			value={filters.flagged}
			name="flagged"
			onchange={(e) => update({ flagged: e.currentTarget.value })}
			aria-label="Monitoring flag"
		>
			<option value="">Flagged &amp; unflagged</option>
			<option value="true">Flagged only</option>
			<option value="false">Not flagged</option>
		</select>
		<button type="button" class="btn btn--ghost" onclick={() => (showAdvanced = !showAdvanced)} aria-expanded={showAdvanced}>
			<Icon name="filter" size={14} /> More filters <Icon name={showAdvanced ? 'chevron-up' : 'chevron-down'} size={14} />
		</button>
		{#if filterCount}
			<button type="button" class="btn btn--ghost" onclick={clearFilters}><Icon name="x" size={14} /> Clear ({filterCount})</button>
		{/if}
	</form>

	<div class="filter-panel">
		<div class="chip-toggle-group" role="group" aria-label="Channels">
			<span class="filter-panel__label">Channel</span>
			{#each CHANNELS as c (c)}
				<button
					type="button"
					class="chip-toggle"
					class:is-active={hasChannel(filters.channel, c)}
					aria-pressed={hasChannel(filters.channel, c)}
					onclick={() => update({ channel: toggleChannel(filters.channel, c) })}>{c.toUpperCase()}</button
				>
			{/each}
		</div>
		<div class="chip-toggle-group" role="group" aria-label="Quick date ranges">
			<span class="filter-panel__label">Period</span>
			{#each QUICK_RANGES as r (r.days)}
				<button type="button" class="chip-toggle" onclick={() => update(quickRange(r.days))}>{r.label}</button>
			{/each}
		</div>
	</div>

	{#if showAdvanced}
		<div class="filter-panel filter-panel--grid">
			<label class="field"
				><span class="field__label">From</span><input class="input" type="date" value={filters.from} onchange={(e) => update({ from: e.currentTarget.value })} /></label
			>
			<label class="field"
				><span class="field__label">To</span><input class="input" type="date" value={filters.to} onchange={(e) => update({ to: e.currentTarget.value })} /></label
			>
			<label class="field"
				><span class="field__label">Min amount (USD)</span><input
					class="input"
					type="number"
					min="0"
					step="100"
					value={filters.minAmount}
					onchange={(e) => update({ minAmount: e.currentTarget.value })}
					placeholder="0"
				/></label
			>
			<label class="field"
				><span class="field__label">Max amount (USD)</span><input
					class="input"
					type="number"
					min="0"
					step="100"
					value={filters.maxAmount}
					onchange={(e) => update({ maxAmount: e.currentTarget.value })}
					placeholder="No limit"
				/></label
			>
			<label class="field">
				<span class="field__label">Counterparty country</span>
				<select class="input" value={filters.country} onchange={(e) => update({ country: e.currentTarget.value })}>
					<option value="">Any country</option>
					{#each countries as c (c.code)}
						<option value={c.code}>{flag(c.code)} {c.name}</option>
					{/each}
				</select>
			</label>
		</div>
	{/if}

	{#if filters.customerId}
		<div class="banner banner--info banner--flush">
			<Icon name="user" size={16} /> Showing transactions for customer
			<a href="/customers/{filters.customerId}">{filters.customerId}</a>
			<button class="btn btn--link btn--sm" onclick={() => update({ customerId: '' })}>Show all customers</button>
		</div>
	{/if}

	{#if error}
		<ErrorState message={error} onretry={retry} />
	{/if}
	{#if loading && !result}
		<Skeleton rows={10} class="pad" />
	{/if}

	{#if !error && result}
		{#if !result.items.length}
			<EmptyState icon="transactions" title="No transactions match" message="Adjust the filters or widen the date range.">
				<button class="btn btn--secondary" onclick={clearFilters}>Clear filters</button>
			</EmptyState>
		{/if}
		{#if result.items.length}
			<div class="table-wrap" class:is-loading={loading}>
				<table class="table">
					<thead>
						<tr>
							<SortHeader key="date" state={sortState} onsortchange={update}>Date</SortHeader>
							<SortHeader key="id" state={sortState} onsortchange={update} class="hide-sm">ID</SortHeader>
							<SortHeader key="customerName" state={sortState} onsortchange={update}>Customer</SortHeader>
							<SortHeader key="channel" state={sortState} onsortchange={update} class="hide-sm">Channel</SortHeader>
							<SortHeader key="counterparty" state={sortState} onsortchange={update} class="hide-md">Counterparty</SortHeader>
							<SortHeader key="amount" state={sortState} onsortchange={update} class="num">Amount</SortHeader>
							<th class="hide-sm"></th>
						</tr>
					</thead>
					<tbody>
						{#each result.items as t (t.id)}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
							<tr onclick={(e) => open(e, t)} tabindex="0" onkeydown={(e) => isPlainEnter(e) && (selected = t)}>
								<td><strong>{formatDate(t.date, 'MMM d')}</strong><div class="muted small">{formatDate(t.date, 'HH:mm')}</div></td>
								<td class="mono hide-sm">{t.id}</td>
								<td><a href="/customers/{t.customerId}">{t.customerName}</a><div class="muted small">{t.customerId}</div></td>
								<td class="hide-sm"><span class="chip chip--sm">{t.channel.toUpperCase()}</span></td>
								<td class="hide-md">
									{t.counterparty}
									<div class="small" class:text-danger={isHighRisk(t.counterpartyCountry)} class:muted={!isHighRisk(t.counterpartyCountry)}>
										{flag(t.counterpartyCountry)}
										{countryName(t.counterpartyCountry)}{#if isHighRisk(t.counterpartyCountry)}<span>{' · high-risk'}</span>{/if}
									</div>
								</td>
								<td class="num"
									><strong class:text-success={t.direction === 'in'}>{t.direction === 'in' ? '+' : '−'}{money(t.amount)}</strong></td
								>
								<td class="hide-sm">{#if t.flagged}<Badge value="high" label="Flagged" dot={false} />{/if}</td>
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
			sizes={[25, 50, 100]}
			onpagechange={(p) => update({ page: p })}
			onpagesizechange={(s) => update({ pageSize: s })}
		/>
	{/if}
</section>

<Modal open={!!selected} title={selected ? 'Transaction ' + selected.id : ''} onclose={() => (selected = null)}>
	{#if selected}
		{@const t = selected}
		<div class="tx-hero" class:tx-hero--in={t.direction === 'in'}>
			<Icon name={t.direction === 'in' ? 'arrow-down-left' : 'arrow-up-right'} size={22} />
			<div>
				<strong>{t.direction === 'in' ? '+' : '−'}{money(t.amount)}</strong>
				<span class="muted">{t.direction === 'in' ? 'Received from' : 'Sent to'} {t.counterparty}</span>
			</div>
			{#if t.flagged}<Badge value="high" label="Flagged by monitoring" dot={false} />{/if}
		</div>
		<dl class="dl dl--wide">
			<dt>Date &amp; time</dt><dd>{formatDate(t.date, 'EEEE, MMM d, y, HH:mm')}</dd>
			<dt>Channel</dt><dd>{t.channel.toUpperCase()}</dd>
			<dt>Description</dt><dd>{t.description}</dd>
			<dt>Customer</dt><dd><a href="/customers/{t.customerId}" onclick={() => (selected = null)}>{t.customerName}</a> ({t.customerId})</dd>
			<dt>Account</dt><dd class="mono">{t.accountId}</dd>
			<dt>Counterparty</dt><dd>{t.counterparty}</dd>
			<dt>Counterparty country</dt><dd class:text-danger={isHighRisk(t.counterpartyCountry)}
				>{flag(t.counterpartyCountry)} {countryName(t.counterpartyCountry)}{isHighRisk(t.counterpartyCountry) ? ' (FATF high-risk / sanctioned)' : ''}</dd
			>
		</dl>
	{/if}
	{#snippet footer()}
		{#if selected}
			{#each detailLinks(selected) as link (link.label)}
				<a class="btn {link.label === 'Related alerts' ? 'btn--primary' : 'btn--secondary'}" href={link.href} onclick={() => (selected = null)}
					>{#if link.label === 'Screen counterparty'}<Icon name="shield-check" size={14} />{' '}{/if}{link.label}</a
				>
			{/each}
		{/if}
	{/snippet}
</Modal>
