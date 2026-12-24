<script lang="ts">
	// The old alert queue (risc-lab cba2465, features/alerts/alert-list.component.{ts,html}), RISC-16 slice 1.
	// The filters live in the query string (alert-list.ts holds the old component's logic); every change of the
	// query string, a refresh or a retry loads the list again, and a newer load cancels the older one, as the old
	// combineLatest + switchMap did. The markup is the old template's, on the shared components.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import Avatar from '../../../lib/components/Avatar.svelte';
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
	import type { Alert, Paged, User } from '../../../lib/core/models';
	import { alerts } from '../../../lib/core/services/alerts';
	import { toast } from '../../../lib/core/services/toast.svelte';
	import { SCENARIO_LABEL, referenceData } from '../../../lib/core/reference';
	import { formatDate, money, relativeTime, statusLabel } from '../../../lib/format';
	import { sameSearch } from '../../../lib/same-search';
	import {
		STATUS_OPTIONS,
		activeFilterCount,
		filtersToSearch,
		isOverdue,
		isSelectable,
		parseFilters,
		selectableIds,
		toListQuery,
		type AlertFilters
	} from './alert-list';

	const scenarios = Object.entries(SCENARIO_LABEL).map(([value, label]) => ({ value, label }));

	// The query string: the one a shallow navigation wrote (page.state), else the address the page was opened at.
	const filters = $derived(parseFilters(new URLSearchParams(page.state.alertSearch ?? page.url.search)));
	const sortState: SortState = $derived({ sort: filters.sort, dir: filters.dir });
	const filterCount = $derived(activeFilterCount(filters));

	let users = $state<User[]>([]);
	let result = $state<Paged<Alert> | null>(null);
	let loading = $state(true);
	let error = $state('');
	let refresh = $state(0);
	let box: HTMLInputElement | undefined = $state();

	const selected = new SvelteSet<string>();
	let bulkOpen = $state(false);
	let bulkAssignee = $state('');
	let bulkBusy = $state(false);

	const selectable = $derived(selectableIds(result?.items ?? []));
	const allSelected = $derived(selectable.length > 0 && selectable.every((id) => selected.has(id)));

	onMount(() => {
		// The old users$: the active users who are not admins, in the API's order. A failed read leaves the
		// lists with their fixed options only, as the old async pipe did.
		referenceData.users().then(
			(list) => (users = list.filter((u) => u.active && u.role !== 'admin')),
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
		// must depend on the filters and the refresh count only, or each answer would start another load.
		untrack(() => alerts.list(toListQuery(f), controller.signal)).then(
			(res) => {
				// A load cancelled by a newer one never shows, even if its answer was already on the way.
				if (controller.signal.aborted) return;
				result = res;
				loading = false;
				for (const id of [...selected]) if (!res.items.some((a) => a.id === id)) selected.delete(id);
			},
			(err: unknown) => {
				if (controller.signal.aborted) return;
				error = errorMessage(err);
				loading = false;
			}
		);
		return () => controller.abort();
	});

	// The address asked for and not yet reached, so a second change made meanwhile (a filter, then Next page)
	// builds on the first one instead of on the address it is leaving.
	let pending: string | null = null;

	function navigate(search: string): void {
		// The old Router ignored a navigation to the address it was at, or on its way to.
		if (sameSearch(search, pending ?? page.state.alertSearch ?? page.url.search)) return;
		pending = search;
		// A change of query string is a shallow navigation, as the old router.navigate([], { queryParams }) ran
		// no guard again and left the focus where it was (the shell's rule takes the scroll to the top). A full goto
		// writes the address only after loading the route again (about 20 ms), so a reload just after a click could
		// miss the change.
		void goto(`${page.url.pathname}${search}`, { reset: false, shallow: true, state: { alertSearch: search } }).finally(() => {
			if (pending === search) pending = null;
		});
	}

	function update(patch: Partial<AlertFilters>): void {
		const base = pending === null ? filters : parseFilters(new URLSearchParams(pending));
		navigate(filtersToSearch(base, patch));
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

	function toggle(id: string): void {
		if (selected.has(id)) selected.delete(id);
		else selected.add(id);
	}

	function toggleAll(): void {
		const ids = selectable;
		if (allSelected) ids.forEach((id) => selected.delete(id));
		else ids.forEach((id) => selected.add(id));
	}

	async function bulkAssign(): Promise<void> {
		bulkBusy = true;
		try {
			const r = await alerts.bulkAssign([...selected], bulkAssignee || null);
			toast.success('Alerts reassigned', `${r.updated} alert(s) updated.`);
			selected.clear();
			bulkOpen = false;
			bulkBusy = false;
			refresh++;
		} catch {
			// The request layer has already toasted "Action failed"; the dialog and the selection stay.
			bulkBusy = false;
		}
	}
</script>

<svelte:head>
	<title>Alerts · RiskGuard</title>
</svelte:head>

<PageHeader title="Alerts" subtitle="Transaction monitoring alerts awaiting triage and disposition.">
	<button class="btn btn--secondary" onclick={retry}><Icon name="refresh" size={16} /> Refresh</button>
</PageHeader>

<section class="card card--flush">
	<form class="toolbar" onsubmit={search}>
		<div class="input-icon">
			<Icon name="search" size={16} />
			<input
				bind:this={box}
				class="input"
				type="search"
				placeholder="Search by alert ID, customer or rule…"
				value={filters.q}
				aria-label="Search alerts"
			/>
		</div>
		<select class="input" value={filters.status} name="status" onchange={(e) => update({ status: e.currentTarget.value })} aria-label="Status">
			{#each STATUS_OPTIONS as s (s.value)}
				<option value={s.value}>{s.label}</option>
			{/each}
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
			value={filters.scenario}
			name="scenario"
			onchange={(e) => update({ scenario: e.currentTarget.value })}
			aria-label="Scenario"
		>
			<option value="">Any scenario</option>
			{#each scenarios as s (s.value)}
				<option value={s.value}>{s.label}</option>
			{/each}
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
		{#if filterCount}
			<button type="button" class="btn btn--ghost" onclick={clearFilters}><Icon name="x" size={14} /> Clear ({filterCount})</button>
		{/if}
	</form>

	{#if selected.size}
		<div class="bulkbar">
			<strong>{selected.size} selected</strong>
			<button class="btn btn--primary btn--sm" onclick={() => (bulkOpen = true)}><Icon name="user" size={14} /> Assign…</button>
			<button class="btn btn--ghost btn--sm" onclick={() => selected.clear()}>Clear selection</button>
		</div>
	{/if}

	{#if error}
		<ErrorState message={error} onretry={retry} />
	{/if}
	{#if loading && !result}
		<Skeleton rows={8} class="pad" />
	{/if}

	{#if !error && result}
		{#if !result.items.length}
			<EmptyState icon="check" title="No alerts match these filters" message="Try widening the status or clearing filters.">
				<button class="btn btn--secondary" onclick={clearFilters}>Clear filters</button>
			</EmptyState>
		{/if}
		{#if result.items.length}
			<div class="table-wrap" class:is-loading={loading}>
				<table class="table">
					<thead>
						<tr>
							<th class="col-check"
								><input
									type="checkbox"
									checked={allSelected}
									onchange={toggleAll}
									aria-label="Select all open alerts"
									disabled={!selectable.length}
								/></th
							>
							<SortHeader key="id" state={sortState} onsortchange={update}>Alert</SortHeader>
							<SortHeader key="customerName" state={sortState} onsortchange={update}>Customer</SortHeader>
							<th class="hide-md">Rule</th>
							<SortHeader key="priority" state={sortState} onsortchange={update}>Priority</SortHeader>
							<SortHeader key="amount" state={sortState} onsortchange={update} class="num hide-sm">Amount</SortHeader>
							<SortHeader key="status" state={sortState} onsortchange={update}>Status</SortHeader>
							<th class="hide-md">Assignee</th>
							<SortHeader key="createdAt" state={sortState} onsortchange={update} class="hide-sm">Created</SortHeader>
							<SortHeader key="dueAt" state={sortState} onsortchange={update} class="hide-sm">Due</SortHeader>
						</tr>
					</thead>
					<tbody>
						{#each result.items as a (a.id)}
							<tr class:is-selected={selected.has(a.id)}>
								<td class="col-check">
									<input
										type="checkbox"
										checked={selected.has(a.id)}
										onchange={() => toggle(a.id)}
										disabled={!isSelectable(a)}
										aria-label="Select {a.id}"
									/>
								</td>
								<td><a class="link-strong" href="/alerts/{a.id}">{a.id}</a><div class="muted small">Score {a.score}</div></td>
								<td>
									<a href="/customers/{a.customerId}">{a.customerName}</a>
									<div class="small"><Badge value={a.customerRisk} dot={false} label="{statusLabel(a.customerRisk)} risk" /></div>
								</td>
								<td class="hide-md"><span class="mono">{a.ruleCode}</span><div class="muted small">{statusLabel(a.scenario, 'scenario')}</div></td>
								<td><Badge value={a.priority} /></td>
								<td class="num hide-sm">{money(a.amount)}</td>
								<td><Badge value={a.status} kind="alert" /></td>
								<td class="hide-md">
									{#if a.assigneeName}
										<span class="assignee"><Avatar name={a.assigneeName} size={22} />{a.assigneeName}</span>
									{:else}
										<span class="muted">Unassigned</span>
									{/if}
								</td>
								<td class="hide-sm" title={formatDate(a.createdAt, 'medium')}>{relativeTime(a.createdAt)}</td>
								<td class="hide-sm" class:text-danger={isOverdue(a)}>{isOverdue(a) ? 'Overdue' : formatDate(a.dueAt, 'MMM d')}</td>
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

<Modal open={bulkOpen} title="Assign selected alerts" size="sm" onclose={() => (bulkOpen = false)}>
	<p>Assign <strong>{selected.size}</strong> alert(s) to:</p>
	<select class="input" bind:value={bulkAssignee} aria-label="Assignee">
		<option value="">— Unassign —</option>
		{#each users as u (u.id)}
			<option value={u.id}>{u.name} · {u.team}</option>
		{/each}
	</select>
	{#snippet footer()}
		<button class="btn btn--ghost" onclick={() => (bulkOpen = false)}>Cancel</button>
		<button class="btn btn--primary" onclick={bulkAssign} disabled={bulkBusy}>{bulkBusy ? 'Assigning…' : 'Assign'}</button>
	{/snippet}
</Modal>
