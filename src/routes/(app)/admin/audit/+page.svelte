<script lang="ts">
	// The old audit trail (risc-lab cba2465, features/admin/audit-trail.component.ts). The filters live in the query
	// string (audit-trail.ts holds the logic); every change of it, or Try again, loads the list again, and a newer load
	// cancels an older one, as the old switchMap did. The load, address and search parts follow screening/history.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import EmptyState from '../../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../../lib/components/ErrorState.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import Pagination from '../../../../lib/components/Pagination.svelte';
	import Skeleton from '../../../../lib/components/Skeleton.svelte';
	import { errorMessage } from '../../../../lib/core/http/api';
	import type { AuditEntry, ListQuery, Paged, User } from '../../../../lib/core/models';
	import { referenceData } from '../../../../lib/core/reference';
	import { admin } from '../../../../lib/core/services/admin';
	import { formatDate, statusLabel } from '../../../../lib/format';
	import { auditCsv, csvName, ENTITY_TYPES, parse, recordHref, sameSearch, updateSearch, type AuditFilters } from './audit-trail';

	// By the query string's text, so a navigation to the same address does not load again.
	const query = $derived(page.url.search);
	const filters = $derived(parse(new URLSearchParams(query)));

	let result = $state<Paged<AuditEntry> | null>(null);
	let loading = $state(true);
	let error = $state('');
	let refresh = $state(0);
	let users = $state<User[]>([]);
	let box: HTMLInputElement | undefined = $state();

	// The old users$: the session's shared list, asked for once; a failure leaves only "All users" and "System".
	referenceData.users().then(
		(list) => (users = list),
		() => {}
	);

	$effect(() => {
		const f = filters;
		void refresh;
		const request = new AbortController();
		loading = true;
		error = '';
		// untrack: the request layer reads and writes the app-wide loading count as it starts.
		untrack(() => admin.audit(f as unknown as ListQuery, request.signal)).then(
			(res) => {
				if (request.signal.aborted) return;
				result = res;
				loading = false;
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

	function navigate(search: string): void {
		const current = pendingSearch ?? page.url.search;
		if (sameSearch(search, current)) return;
		pendingSearch = search;
		// The old router.navigate([], { queryParams }) left the focus and, with `reset: false`, the scroll where they
		// were; the effect below puts the scroll back to the top.
		void goto(`${page.url.pathname}${search}`, { reset: false }).finally(() => {
			if (pendingSearch === search) pendingSearch = null;
		});
	}

	function update(patch: Partial<AuditFilters>): void {
		navigate(updateSearch(parse(new URLSearchParams(pendingSearch ?? page.url.search)), patch));
	}

	// The old clear(): queryParams {}, so the page size goes too.
	const clear = () => navigate('');

	// The old router's scrollPositionRestoration 'top'.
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

	function exportCsv(): void {
		if (!result) return;
		const url = URL.createObjectURL(new Blob([auditCsv(result.items)], { type: 'text/csv' }));
		const a = document.createElement('a');
		a.href = url;
		a.download = csvName(filters.page);
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<svelte:head>
	<title>Audit trail · RiskGuard</title>
</svelte:head>

<section class="card card--flush">
	<form class="toolbar" onsubmit={search}>
		<div class="input-icon">
			<Icon name="search" size={16} />
			<input
				bind:this={box}
				class="input"
				type="search"
				placeholder="Search action, record ID or details…"
				value={filters.q}
				aria-label="Search audit trail"
			/>
		</div>
		<select class="input" value={filters.entityType} name="entityType" onchange={(e) => update({ entityType: e.currentTarget.value })} aria-label="Record type">
			<option value="">All record types</option>
			{#each ENTITY_TYPES as t (t)}<option value={t}>{statusLabel(t)}</option>{/each}
		</select>
		<select class="input" value={filters.actor} name="actor" onchange={(e) => update({ actor: e.currentTarget.value })} aria-label="User">
			<option value="">All users</option>
			{#each users as u, i (i)}<option value={u.name}>{u.name}</option>{/each}
			<option value="System">System</option>
		</select>
		{#if filters.q || filters.entityType || filters.actor}
			<button type="button" class="btn btn--ghost" onclick={clear}><Icon name="x" size={14} /> Clear</button>
		{/if}
		<span class="toolbar__spacer"></span>
		<button type="button" class="btn btn--secondary" disabled={!result?.items?.length} onclick={exportCsv}><Icon name="download" size={16} /> Export page</button>
	</form>

	{#if error}
		<ErrorState message={error} onretry={() => refresh++} />
	{/if}
	{#if loading && !result}
		<Skeleton rows={10} class="pad" />
	{/if}

	{#if !error && result}
		{#if !result.items.length}
			<EmptyState icon="list" title="No audit entries match" />
		{:else}
			<div class="table-wrap" class:is-loading={loading}>
				<table class="table table--compact">
					<thead><tr><th>When</th><th>User</th><th>Action</th><th>Record</th><th class="hide-sm">Details</th></tr></thead>
					<tbody>
						{#each result.items as e (e)}
							{@const href = recordHref(e)}
							<tr>
								<td class="nowrap" title={formatDate(e.at, 'medium')}>{formatDate(e.at, 'MMM d, HH:mm')}</td>
								<td class="nowrap">{e.actor}</td>
								<td><code class="code-tag">{e.action}</code></td>
								<td class="nowrap">
									{#if href}<a class="link-strong mono" {href}>{e.entityId}</a>{:else}<span class="mono">{e.entityId}</span>{/if}
									<div class="muted small">{statusLabel(e.entityType)}</div>
								</td>
								<td class="hide-sm muted">{e.details}</td>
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
