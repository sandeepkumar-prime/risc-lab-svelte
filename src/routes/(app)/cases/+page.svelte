<script lang="ts">
	// The old case list (risc-lab cba2465, features/cases/case-list.component.{ts,html}), RISC-51. The filters live
	// in the query string (case-list.ts holds the old component's logic); every change of the query string or a
	// retry loads the list again, and a newer load cancels the older one, as the old combineLatest + switchMap did.
	// The markup is the old template's, on the shared components. A change of filters is a shallow navigation with
	// the query string in page.state, as the alert queue does (RISC-16).
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import Avatar from '../../../lib/components/Avatar.svelte';
	import Badge from '../../../lib/components/Badge.svelte';
	import EmptyState from '../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../lib/components/ErrorState.svelte';
	import HasRole from '../../../lib/components/HasRole.svelte';
	import Icon from '../../../lib/components/Icon.svelte';
	import PageHeader from '../../../lib/components/PageHeader.svelte';
	import Pagination from '../../../lib/components/Pagination.svelte';
	import Skeleton from '../../../lib/components/Skeleton.svelte';
	import SortHeader, { type SortState } from '../../../lib/components/SortHeader.svelte';
	import { errorMessage } from '../../../lib/core/http/api';
	import type { Case, Paged, User } from '../../../lib/core/models';
	import { CASE_STATUS_LABEL, referenceData } from '../../../lib/core/reference';
	import { cases } from '../../../lib/core/services/cases';
	import { formatDate, money, relativeTime } from '../../../lib/format';
	import { sameSearch } from '../../../lib/same-search';
	import {
		BOARD_COLUMNS,
		CASE_STATUS_ORDER,
		NEW_CASE_ROLES,
		assigneeOptions,
		clearSearch,
		column,
		filtersToSearch,
		isOverdue,
		listQuery,
		parseFilters,
		type CaseFilters
	} from './case-list';

	const newCaseRoles = [...NEW_CASE_ROLES];

	// The query string: the one a shallow navigation wrote (page.state), else the address the page was opened at.
	const filters = $derived(parseFilters(new URLSearchParams(page.state.caseSearch ?? page.url.search)));
	const sortState: SortState = $derived({ sort: filters.sort, dir: filters.dir as SortState['dir'] });

	let users = $state<User[]>([]);
	let result = $state<Paged<Case> | null>(null);
	let loading = $state(true);
	let error = $state('');
	let refresh = $state(0);
	let box: HTMLInputElement | undefined = $state();

	const items = $derived(result?.items ?? []);

	onMount(() => {
		// The old users$: every user but analysts and admins, in the API's order. A failed read leaves the select
		// with its fixed options only, as the old async pipe did.
		referenceData.users().then(
			(list) => (users = assigneeOptions(list)),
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
		untrack(() => cases.list(listQuery(f), controller.signal)).then(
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

	function navigate(search: string): void {
		// The old Router ignored a navigation to the address it was at, or on its way to.
		if (sameSearch(search, pending ?? page.state.caseSearch ?? page.url.search)) return;
		pending = search;
		void goto(`${page.url.pathname}${search}`, { reset: false, shallow: true, state: { caseSearch: search } }).finally(() => {
			if (pending === search) pending = null;
		});
	}

	function current(): CaseFilters {
		return pending === null ? filters : parseFilters(new URLSearchParams(pending));
	}

	function update(patch: Partial<CaseFilters>): void {
		navigate(filtersToSearch(current(), patch));
	}

	function clearFilters(): void {
		navigate(clearSearch(current()));
	}

	function retry(): void {
		refresh++;
	}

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
</script>

<svelte:head>
	<title>Cases · RiskGuard</title>
</svelte:head>

<PageHeader title="Cases" subtitle="Investigations opened from alerts, screening hits and KYC referrals.">
	<div class="segmented segmented--inline" role="group" aria-label="View">
		<button type="button" class:is-active={filters.view === 'table'} onclick={() => update({ view: 'table' })}
			><Icon name="list" size={14} /> Table</button
		>
		<button type="button" class:is-active={filters.view === 'board'} onclick={() => update({ view: 'board' })}
			><Icon name="dashboard" size={14} /> Board</button
		>
	</div>
	<HasRole roles={newCaseRoles}>
		<a class="btn btn--primary" href="/cases/new"><Icon name="plus" size={16} /> New case</a>
	</HasRole>
</PageHeader>

<section class="card card--flush">
	<form class="toolbar" onsubmit={search}>
		<div class="input-icon">
			<Icon name="search" size={16} />
			<input
				bind:this={box}
				class="input"
				type="search"
				placeholder="Search case ID, title or customer…"
				value={filters.q}
				aria-label="Search cases"
			/>
		</div>
		{#if filters.view === 'table'}
			<select class="input" value={filters.status} name="status" onchange={(e) => update({ status: e.currentTarget.value })} aria-label="Status">
				<option value="active">Active (not closed)</option>
				{#each CASE_STATUS_ORDER as s (s)}
					<option value={s}>{CASE_STATUS_LABEL[s]}</option>
				{/each}
				<option value="all">All statuses</option>
			</select>
		{/if}
		<select class="input" value={filters.type} name="type" onchange={(e) => update({ type: e.currentTarget.value })} aria-label="Case type">
			<option value="">All types</option>
			<option value="aml">AML</option>
			<option value="fraud">Fraud</option>
			<option value="sanctions">Sanctions</option>
			<option value="kyc">KYC</option>
		</select>
		<select
			class="input"
			value={filters.priority}
			name="priority"
			onchange={(e) => update({ priority: e.currentTarget.value })}
			aria-label="Priority"
		>
			<option value="">Any priority</option>
			<option value="critical">Critical</option>
			<option value="high">High</option>
			<option value="medium">Medium</option>
			<option value="low">Low</option>
		</select>
		<select
			class="input"
			value={filters.assignee}
			name="assignee"
			onchange={(e) => update({ assignee: e.currentTarget.value })}
			aria-label="Assignee"
		>
			<option value="">Anyone</option>
			<option value="me">Assigned to me</option>
			<option value="unassigned">Unassigned</option>
			{#each users as u (u.id)}
				<option value={u.id}>{u.name}</option>
			{/each}
		</select>
		<label class="checkbox"
			><input
				type="checkbox"
				checked={filters.overdue === 'true'}
				onchange={() => update({ overdue: filters.overdue === 'true' ? '' : 'true' })}
			/> Overdue only</label
		>
	</form>

	{#if error}
		<ErrorState message={error} onretry={retry} />
	{/if}
	{#if loading && !result}
		<Skeleton rows={8} class="pad" />
	{/if}

	{#if !error && result}
		{#if !result.items.length}
			<EmptyState icon="folder" title="No cases found" message="No investigations match the current filters.">
				<button class="btn btn--secondary" onclick={clearFilters}>Clear filters</button>
			</EmptyState>
		{/if}

		{#if result.items.length && filters.view === 'table'}
			<div class="table-wrap" class:is-loading={loading}>
				<table class="table">
					<thead>
						<tr>
							<SortHeader key="id" state={sortState} onsortchange={update}>Case</SortHeader>
							<SortHeader key="customerName" state={sortState} onsortchange={update}>Subject</SortHeader>
							<th class="hide-sm">Type</th>
							<SortHeader key="priority" state={sortState} onsortchange={update}>Priority</SortHeader>
							<SortHeader key="status" state={sortState} onsortchange={update}>Status</SortHeader>
							<th class="hide-md">Investigator</th>
							<SortHeader key="totalAmount" state={sortState} onsortchange={update} class="num hide-md">Exposure</SortHeader>
							<SortHeader key="updatedAt" state={sortState} onsortchange={update} class="hide-sm">Updated</SortHeader>
							<SortHeader key="dueAt" state={sortState} onsortchange={update} class="hide-sm">Due</SortHeader>
						</tr>
					</thead>
					<tbody>
						{#each result.items as c (c.id)}
							<tr>
								<td><a class="link-strong" href="/cases/{c.id}">{c.id}</a><div class="muted small truncate">{c.title}</div></td>
								<td><a href="/customers/{c.customerId}">{c.customerName}</a></td>
								<td class="hide-sm"><span class="chip chip--sm">{c.type.toUpperCase()}</span></td>
								<td><Badge value={c.priority} /></td>
								<td><Badge value={c.status} kind="case" /></td>
								<td class="hide-md">
									{#if c.assigneeName}
										<span class="assignee"><Avatar name={c.assigneeName} size={22} />{c.assigneeName}</span>
									{:else}
										<span class="muted">Unassigned</span>
									{/if}
								</td>
								<td class="num hide-md">{money(c.totalAmount, 'USD', true)}</td>
								<td class="hide-sm">{relativeTime(c.updatedAt)}</td>
								<td class="hide-sm" class:text-danger={isOverdue(c)}>{isOverdue(c) ? 'Overdue' : formatDate(c.dueAt, 'MMM d')}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<Pagination
				page={filters.page}
				pageSize={filters.pageSize}
				total={result.total}
				onpagechange={(p) => update({ page: p })}
				onpagesizechange={(s) => update({ pageSize: s })}
			/>
		{/if}

		{#if result.items.length && filters.view === 'board'}
			<div class="board">
				{#each BOARD_COLUMNS as s (s)}
					{@const col = column(items, s)}
					<div class="board__col">
						<header class="board__header"><Badge value={s} kind="case" /><span class="muted">{col.length}</span></header>
						{#each col as c (c.id)}
							<a class="board__card" href="/cases/{c.id}">
								<div class="board__card-top"><span class="mono small">{c.id}</span><Badge value={c.priority} dot={false} /></div>
								<strong>{c.customerName}</strong>
								<p class="muted small truncate-2">{c.title}</p>
								<div class="board__card-foot">
									<Avatar name={c.assigneeName || 'Unassigned'} size={20} />
									<span class="small" class:text-danger={isOverdue(c)}>{isOverdue(c) ? 'Overdue' : 'Due ' + formatDate(c.dueAt, 'MMM d')}</span>
								</div>
							</a>
						{/each}
						{#if !col.length}
							<p class="board__empty">No cases</p>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</section>
