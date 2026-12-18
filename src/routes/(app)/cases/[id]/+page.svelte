<script lang="ts">
	// The old case detail page (risc-lab cba2465, features/cases/case-detail.component.{ts,html}), RISC-47 slice A:
	// reading only. The case loads on the route's id and again when it changes; its SAR is read after it. The
	// markup and class names are the old template's, on the shared components. Every control that writes is drawn
	// but inactive until RISC-48 wires it (known difference 1, agreed in RISC-Q85): every case reads as the old
	// page shows a closed one.
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import Badge from '../../../../lib/components/Badge.svelte';
	import EmptyState from '../../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../../lib/components/ErrorState.svelte';
	import HasRole from '../../../../lib/components/HasRole.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import Notes from '../../../../lib/components/Notes.svelte';
	import PageHeader from '../../../../lib/components/PageHeader.svelte';
	import RiskScore from '../../../../lib/components/RiskScore.svelte';
	import Skeleton from '../../../../lib/components/Skeleton.svelte';
	import Tabs from '../../../../lib/components/Tabs.svelte';
	import Timeline from '../../../../lib/components/Timeline.svelte';
	import WorkflowStepper from '../../../../lib/components/WorkflowStepper.svelte';
	import { errorMessage } from '../../../../lib/core/http/api';
	import type { CaseDetail, Role, Sar, User } from '../../../../lib/core/models';
	import { referenceData } from '../../../../lib/core/reference';
	import { auth } from '../../../../lib/core/services/auth.svelte';
	import { cases } from '../../../../lib/core/services/cases';
	import { sars } from '../../../../lib/core/services/sars';
	import { countryName, fileSize, flag, formatDate, isPast, money, relativeTime } from '../../../../lib/format';
	import {
		counterparties as groupCounterparties,
		detailTabs,
		investigatorOptions,
		isActive as caseIsActive,
		lockTitle,
		reached as furthestReached,
		transitionsFor
	} from './case-detail';

	const FILING_ROLES: Role[] = ['investigator', 'compliance_officer', 'admin'];

	let data = $state<CaseDetail | null>(null);
	let sar = $state<Sar | null>(null);
	let loading = $state(true);
	let error = $state('');
	let tab = $state('overview');
	let investigators = $state<User[]>([]);

	const id = $derived(page.params.id ?? '');
	const transitions = $derived(data ? transitionsFor(data.status, auth.user?.role) : []);
	const isActive = $derived(caseIsActive(data));
	const reached = $derived(furthestReached(data?.timeline));
	const tabs = $derived(data ? detailTabs(data) : []);
	const topCounterparties = $derived(groupCounterparties(data?.transactions ?? []));

	// The old investigators$: a failed read leaves the list with "Team queue" only, as the old async pipe did.
	onMount(() => {
		referenceData.users().then(
			(list) => (investigators = investigatorOptions(list)),
			() => undefined
		);
	});

	// The load in flight; a newer one (another id, or a retry) makes the older one's answers go unseen, as the
	// old switchMap did.
	let generation = 0;

	async function fetchCase(caseId: string): Promise<void> {
		const mine = ++generation;
		loading = !data || data.id !== caseId;
		error = '';
		try {
			const d = await cases.get(caseId);
			if (mine !== generation) return;
			data = d;
			loading = false;
			let s: Sar | null = null;
			if (d.sarId) s = await sars.get(d.sarId).catch(() => null);
			if (mine !== generation) return;
			sar = s;
		} catch (err) {
			if (mine !== generation) return;
			error = errorMessage(err);
			loading = false;
		}
	}

	$effect(() => {
		const caseId = id;
		// untrack: the request layer reads and writes the app-wide loading count; this effect follows the id only.
		untrack(() => void fetchCase(caseId));
	});

	/** The old reload(): loads the shown case again, and does nothing when no case was ever shown. */
	function reload(): void {
		if (data) void fetchCase(data.id);
	}
</script>

<svelte:head>
	<title>Cases · RiskGuard</title>
</svelte:head>

{#if loading}
	<Skeleton rows={6} height={60} />
{/if}
{#if error}
	<ErrorState message={error} title="Could not load case" onretry={reload} />
{/if}

{#if data && !loading}
	<PageHeader title={data.id} subtitle={data.title} crumbs={[{ label: 'Cases', link: '/cases' }, { label: data.id }]}>
		{#snippet badge()}<Badge value={data?.status} kind="case" />{/snippet}
		{#each transitions as t (t.to + t.label)}
			<!-- Inactive until RISC-48 wires the transition (known difference 1). -->
			<button class="btn {t.to === 'closed' ? 'btn--secondary' : 'btn--primary'}" disabled title={lockTitle(t)}>
				{#if !t.allowed}<Icon name="lock" size={14} />{/if}
				{t.label}
			</button>
		{/each}
	</PageHeader>

	<section class="card card--stepper">
		<WorkflowStepper status={data.status} {reached} />
	</section>

	<div class="detail-grid">
		<div class="detail-grid__main">
			<Tabs {tabs} active={tab} onactivechange={(t) => (tab = t)} />

			{#if tab === 'overview'}
				<section class="card">
					<div class="kv-grid">
						<div><span>Type</span><strong>{data.type.toUpperCase()}</strong></div>
						<div><span>Exposure</span><strong>{money(data.totalAmount)}</strong></div>
						<div><span>Opened</span><strong>{formatDate(data.createdAt, 'MMM d, y')}</strong></div>
						<div><span>Due</span><strong class:text-danger={isActive && isPast(data.dueAt)}>{formatDate(data.dueAt, 'MMM d, y')}</strong></div>
						<div><span>Linked alerts</span><strong>{data.alerts.length}</strong></div>
						<div><span>Last activity</span><strong>{relativeTime(data.updatedAt)}</strong></div>
					</div>

					<div class="section-head">
						<h3 class="section-title">Summary of concern</h3>
					</div>
					<p class="prose">{data.summary || 'No summary recorded.'}</p>

					{#if data.resolution}
						<div class="banner banner--info"><Icon name="info" size={16} /> Resolution: {data.resolution}</div>
					{/if}

					<h3 class="section-title">Linked alerts</h3>
					{#if !data.alerts.length}
						<EmptyState icon="bell" title="No linked alerts" message="This case was opened from a referral rather than transaction monitoring." />
					{/if}
					<ul class="list">
						{#each data.alerts as a (a.id)}
							<li>
								<a class="list__item" href="/alerts/{a.id}">
									<Badge value={a.priority} />
									<span class="list__main"
										><strong>{a.id} · {a.ruleName}</strong><span class="muted"
											>{formatDate(a.createdAt, 'MMM d, y')} · {a.transactionIds.length} transactions</span
										></span
									>
									<span class="list__meta">{money(a.amount)}</span>
								</a>
							</li>
						{/each}
					</ul>

					{#if topCounterparties.length}
						<h3 class="section-title">Top counterparties</h3>
						<table class="table table--compact">
							<thead><tr><th>Counterparty</th><th>Country</th><th class="num">Txns</th><th class="num">Amount</th></tr></thead>
							<tbody>
								{#each topCounterparties.slice(0, 6) as c (c.name + '|' + c.country)}
									<tr>
										<td>{c.name}</td><td>{flag(c.country)} {countryName(c.country)}</td><td class="num">{c.count}</td><td class="num"
											>{money(c.amount)}</td
										>
									</tr>
								{/each}
							</tbody>
						</table>
					{/if}
				</section>
			{:else if tab === 'transactions'}
				<section class="card card--flush">
					{#if !data.transactions.length}
						<EmptyState icon="transactions" title="No transactions linked" />
					{:else}
						<div class="table-wrap">
							<table class="table">
								<thead><tr><th>Date</th><th>ID</th><th>Channel</th><th>Counterparty</th><th class="num">Amount</th></tr></thead>
								<tbody>
									{#each data.transactions as t (t.id)}
										<tr>
											<td>{formatDate(t.date, 'MMM d, y HH:mm')}</td>
											<td class="mono">{t.id}</td>
											<td><span class="chip chip--sm">{t.channel.toUpperCase()}</span></td>
											<td>{t.counterparty} <span class="muted">{flag(t.counterpartyCountry)}</span></td>
											<td class="num" class:text-success={t.direction === 'in'} class:text-danger={t.direction === 'out'}
												>{t.direction === 'in' ? '+' : '−'}{money(t.amount)}</td
											>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{/if}
				</section>
			{:else if tab === 'notes'}
				<section class="card">
					<!-- Read only until RISC-48 wires adding a note (known difference 1). -->
					<Notes notes={data.notes} readonly />
				</section>
			{:else if tab === 'documents'}
				<section class="card">
					<!-- No drop zone and no Remove buttons until RISC-48 wires them (known difference 1). -->
					{#if !data.documents.length}
						<EmptyState icon="paperclip" title="No evidence attached" />
					{/if}
					<ul class="files">
						{#each data.documents as d (d.id)}
							<li>
								<Icon name="file" size={20} />
								<div>
									<strong>{d.name}</strong><span class="muted small"
										>{fileSize(d.size)} · {d.uploadedBy} · {formatDate(d.uploadedAt, 'MMM d, y')}</span
									>
								</div>
							</li>
						{/each}
					</ul>
				</section>
			{:else if tab === 'timeline'}
				<section class="card">
					<Timeline events={data.timeline} />
				</section>
			{/if}
		</div>

		<aside class="detail-grid__side">
			<section class="card">
				<header class="card__header"><h2>Subject</h2><a class="btn btn--link btn--sm" href="/customers/{data.customer.id}">Profile</a></header>
				<div class="profile-mini">
					<RiskScore score={data.customer.riskScore} level={data.customer.riskLevel} size={56} />
					<div>
						<strong>{data.customer.name}</strong>
						<div class="muted small">{data.customer.id} · {countryName(data.customer.country)}</div>
						<div class="chips mt-sm">
							{#if data.customer.pep}<Badge value="high" label="PEP" dot={false} />{/if}
							{#if data.customer.sanctionsHit}<Badge value="critical" label="Sanctions" dot={false} />{/if}
							{#if data.customer.adverseMedia}<Badge value="medium" label="Adverse media" dot={false} />{/if}
						</div>
					</div>
				</div>
			</section>

			<section class="card">
				<header class="card__header"><h2>Ownership</h2></header>
				<!-- Both selects inactive until RISC-48 wires reassigning and priority (known difference 1). -->
				<label class="field">
					<span class="field__label">Investigator</span>
					<select class="input" value={data.assigneeId || ''} disabled>
						<option value="">Team queue</option>
						{#each investigators as u (u.id)}
							<option value={u.id}>{u.name}</option>
						{/each}
					</select>
				</label>
				<label class="field">
					<span class="field__label">Priority</span>
					<select class="input" value={data.priority} disabled>
						<option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low"
							>Low</option
						>
					</select>
				</label>
			</section>

			<section class="card">
				<header class="card__header"><h2>Regulatory filing</h2></header>
				{#if sar}
					<div class="sar-mini">
						<Icon name="file" size={22} />
						<div>
							<HasRole roles={FILING_ROLES}>
								<a class="link-strong" href="/sar/{sar.id}">{sar.id}</a>
								{#snippet fallback()}<strong>{sar?.id}</strong>{/snippet}
							</HasRole>
							<div class="muted small">{sar.jurisdiction}{sar.referenceNo ? ' · ' + sar.referenceNo : ''}</div>
						</div>
						<Badge value={sar.status} kind="sar" />
					</div>
				{:else}
					<p class="muted small">No suspicious activity report has been drafted for this case.</p>
					<HasRole roles={FILING_ROLES}>
						<!-- Inactive until RISC-48 wires drafting a SAR (known difference 1). -->
						<button class="btn btn--secondary btn--block btn--sm" disabled><Icon name="file" size={14} /> Draft SAR</button>
					</HasRole>
				{/if}
			</section>
		</aside>
	</div>
{/if}
