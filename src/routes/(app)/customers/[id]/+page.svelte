<script lang="ts">
	// The old customer profile (risc-lab cba2465, features/customers/customer-detail.component.{ts,html}), RISC-30.
	// The profile comes from the load (+page.ts, the old resolver) and is replaced after each successful action,
	// as the old page did; a new load (another id) replaces it again. The active tab is kept across ids, as the
	// reused old component kept it. The markup is the old template's, on the shared components; the logic is in
	// profile.ts.
	import { openPage } from '../../../../lib/layout/keep-place';
	import Badge from '../../../../lib/components/Badge.svelte';
	import BarChart from '../../../../lib/components/BarChart.svelte';
	import BarList from '../../../../lib/components/BarList.svelte';
	import EmptyState from '../../../../lib/components/EmptyState.svelte';
	import HasRole from '../../../../lib/components/HasRole.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import Modal from '../../../../lib/components/Modal.svelte';
	import PageHeader from '../../../../lib/components/PageHeader.svelte';
	import RiskScore from '../../../../lib/components/RiskScore.svelte';
	import Tabs from '../../../../lib/components/Tabs.svelte';
	import type { Account, CustomerProfile, RiskLevel, Role } from '../../../../lib/core/models';
	import { referenceData, type FxRates } from '../../../../lib/core/reference';
	import { confirm } from '../../../../lib/core/services/confirm.svelte';
	import { customers } from '../../../../lib/core/services/customer';
	import { toast } from '../../../../lib/core/services/toast.svelte';
	import { countryName, flag, formatDate, money, statusLabel } from '../../../../lib/format';
	import {
		DOC_LABEL,
		activityLabels,
		activitySeries,
		factorColor,
		factorScore,
		lastMonthVolume,
		nextReviewMonth,
		openAlerts,
		profileTabs,
		reviewCycle,
		reviewOverdue,
		toUsd,
		totalUsd,
		volumeRatio,
		wholeNumber
	} from './profile';

	let { data }: { data: { profile: CustomerProfile } } = $props();

	const CASE_ROLES: Role[] = ['investigator', 'compliance_officer', 'admin'];
	const OVERRIDE_ROLES: Role[] = ['compliance_officer', 'admin'];

	let profile = $derived(data.profile);
	const c = $derived(profile.customer);
	const overdue = $derived(reviewOverdue(c));
	const ratio = $derived(volumeRatio(profile));

	let fx = $state<FxRates | null>(null);
	let tab = $state('overview');
	let overrideOpen = $state(false);
	let overrideLevel = $state<RiskLevel>('high');
	let overrideReason = $state('');
	let busy = $state(false);

	$effect(() => {
		let live = true;
		void referenceData.fx().then((rates) => {
			if (live) fx = rates;
		});
		return () => {
			live = false;
		};
	});

	const screenHref = $derived(`/screening?name=${encodeURIComponent(c.name)}&country=${encodeURIComponent(c.country)}`);
	const transactionsHref = $derived(`/transactions?customerId=${encodeURIComponent(c.id)}`);

	async function completeReview(): Promise<void> {
		const r = await confirm.ask({
			title: 'Complete periodic KYC review',
			message: `Confirm that ${c.name}'s identity, ownership and source of funds have been re-verified. The next review date will be reset based on the risk rating.`,
			confirmLabel: 'Complete review'
		});
		if (!r.confirmed) return;
		const customer = await customers.completeReview(c.id);
		profile = { ...profile, customer };
		toast.success('KYC review completed', `Next review ${nextReviewMonth(customer.nextReviewAt)}`);
	}

	function openOverride(): void {
		overrideLevel = c.riskLevel;
		overrideReason = '';
		overrideOpen = true;
	}

	async function saveOverride(): Promise<void> {
		busy = true;
		try {
			const customer = await customers.overrideRisk(c.id, overrideLevel, overrideReason);
			profile = { ...profile, customer };
			overrideOpen = false;
			busy = false;
			toast.success('Risk rating overridden', `${customer.name} is now ${customer.riskLevel} risk.`);
		} catch {
			busy = false;
		}
	}

	async function toggleFreeze(a: Account): Promise<void> {
		const freeze = a.status !== 'frozen';
		const r = await confirm.ask({
			title: freeze ? 'Freeze account?' : 'Unfreeze account?',
			message: freeze ? `All debits on ${a.number} will be blocked until the account is unfrozen.` : `${a.number} will return to active status.`,
			confirmLabel: freeze ? 'Freeze account' : 'Unfreeze',
			danger: freeze,
			commentLabel: 'Reason',
			commentRequired: freeze
		});
		if (!r.confirmed) return;
		const customer = await customers.setAccountStatus(c.id, a.id, freeze ? 'frozen' : 'active');
		profile = { ...profile, customer };
		toast.success(freeze ? 'Account frozen' : 'Account unfrozen', a.number);
	}

	function openCase(): void {
		void openPage(`/cases/new?customerId=${encodeURIComponent(c.id)}`);
	}
</script>

<svelte:head>
	<title>Customers · RiskGuard</title>
</svelte:head>

<PageHeader
	title={c.name}
	subtitle={`${c.id} · ${statusLabel(c.type)} · ${statusLabel(c.segment)} · Customer since ${formatDate(c.onboardedAt, 'MMM y')}`}
	crumbs={[{ label: 'Customers', link: '/customers' }, { label: c.name }]}
>
	{#snippet badge()}
		<span><Badge value={c.riskLevel} label={`${statusLabel(c.riskLevel)} risk`} /></span>
	{/snippet}
	<a class="btn btn--secondary" href={screenHref}><Icon name="shield-check" size={16} /> Screen</a>
	<a class="btn btn--secondary" href={transactionsHref}><Icon name="transactions" size={16} /> Transactions</a>
	<button class="btn btn--secondary" onclick={completeReview}><Icon name="check" size={16} /> Complete KYC review</button>
	<HasRole roles={CASE_ROLES}>
		<button class="btn btn--primary" onclick={openCase}><Icon name="folder" size={16} /> Open case</button>
	</HasRole>
</PageHeader>

{#if c.sanctionsHit}
	<div class="banner banner--danger">
		<Icon name="alert" size={16} /> Potential sanctions match on file. Outbound payments require compliance approval.
	</div>
{/if}
{#if overdue}
	<div class="banner banner--warning">
		<Icon name="clock" size={16} /> Periodic KYC review was due {formatDate(c.nextReviewAt, 'MMM d, y')}. Refresh due diligence to restore verified
		status.
	</div>
{/if}

<div class="detail-grid">
	<div class="detail-grid__main">
		<Tabs tabs={profileTabs(profile)} active={tab} onactivechange={(id) => (tab = id)} />

		{#if tab === 'overview'}
			<section class="card">
				<div class="kv-grid">
					<div><span>Risk score</span><strong>{c.riskScore} / 100</strong></div>
					<div><span>KYC status</span><Badge value={c.kycStatus} /></div>
					<div><span>Next review</span><strong class:text-danger={overdue}>{formatDate(c.nextReviewAt, 'MMM d, y')}</strong></div>
					<div><span>Expected volume</span><strong>{money(c.expectedMonthlyVolume)}/mo</strong></div>
					<div>
						<span>Last month activity</span><strong class:text-danger={ratio > 150}>{money(lastMonthVolume(profile))} ({ratio}%)</strong>
					</div>
					<div><span>Open alerts</span><strong>{openAlerts(profile)}</strong></div>
				</div>
				<header class="card__header">
					<div>
						<h2>Monthly activity</h2>
						<p class="muted">Inflow vs outflow, last 4 months (USD)</p>
					</div>
				</header>
				<BarChart labels={activityLabels(profile)} series={activitySeries(profile)} money={true} />
			</section>
			<section class="card mt">
				<header class="card__header">
					<div>
						<h2>Channel mix</h2>
						<p class="muted">Share of transaction value by channel</p>
					</div>
				</header>
				{#if !profile.channelMix.length}
					<EmptyState icon="transactions" title="No transactions in the last 90 days" />
				{/if}
				<BarList data={profile.channelMix} money={true} />
			</section>
		{:else if tab === 'risk'}
			<section class="card">
				<header class="card__header">
					<div>
						<h2>Customer risk assessment</h2>
						<p class="muted">Weighted model across seven factors. Sanctions and PEP signals set a minimum score.</p>
					</div>
					<HasRole roles={OVERRIDE_ROLES}>
						<button class="btn btn--secondary btn--sm" onclick={openOverride}><Icon name="edit" size={14} /> Override rating</button>
					</HasRole>
				</header>
				<div class="risk-summary">
					<RiskScore score={c.riskScore} level={c.riskLevel} size={96} />
					<div>
						<strong class="risk-summary__level">{statusLabel(c.riskLevel)} risk</strong>
						<p class="muted">Review cycle: {reviewCycle(c.riskLevel)}</p>
					</div>
				</div>
				<table class="table table--compact">
					<thead><tr><th>Factor</th><th class="hide-sm">Detail</th><th class="num">Weight</th><th style="width: 30%">Factor score</th></tr></thead>
					<tbody>
						{#each c.riskFactors as f, i (i)}
							<tr>
								<td><strong>{f.label}</strong></td>
								<td class="hide-sm muted">{f.detail}</td>
								<td class="num">{wholeNumber(f.weight * 100)}%</td>
								<td>
									<div class="factor-bar">
										<div class="bar-list__track">
											<div class="bar-list__fill" style:width="{factorScore(f.score)}%" style:background={factorColor(f.score)}></div>
										</div>
										<span>{factorScore(f.score)}</span>
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</section>
		{:else if tab === 'accounts'}
			<section class="card card--flush">
				<div class="card__header pad-x">
					<div>
						<h2>Accounts</h2>
						{#if fx}
							<p class="muted">
								Converted at {fx.source === 'live' ? 'live' : 'fallback'} FX rates ({formatDate(fx.updatedAt, 'MMM d')}) · total ≈ {money(totalUsd(c, fx))}
							</p>
						{/if}
					</div>
				</div>
				{#if !c.accounts.length}
					<EmptyState icon="briefcase" title="No accounts" message="Onboarding was blocked, so no accounts were opened." />
				{/if}
				{#if c.accounts.length}
					<div class="table-wrap">
						<table class="table">
							<thead>
								<tr>
									<th>Account</th><th>Type</th><th class="num">Balance</th><th class="num hide-sm">≈ USD</th><th>Status</th><th class="hide-sm">Opened</th><th></th>
								</tr>
							</thead>
							<tbody>
								{#each c.accounts as a (a.id)}
									<tr>
										<td class="mono">{a.number}</td>
										<td>{statusLabel(a.type)}</td>
										<td class="num">{money(a.balance, a.currency)}</td>
										<td class="num hide-sm muted">{a.currency === 'USD' ? '—' : money(toUsd(a, fx))}</td>
										<td><Badge value={a.status} /></td>
										<td class="hide-sm">{formatDate(a.openedAt, 'MMM y')}</td>
										<td>
											<HasRole roles={CASE_ROLES}>
												<button class="btn btn--ghost btn--sm" disabled={a.status === 'closed'} onclick={() => toggleFreeze(a)}
													>{a.status === 'frozen' ? 'Unfreeze' : 'Freeze'}</button
												>
											</HasRole>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			</section>
		{:else if tab === 'kyc'}
			<section class="card">
				<ul class="files">
					{#each c.documents as d, i (i)}
						<li>
							<Icon name="file" size={20} />
							<div>
								<strong>{DOC_LABEL[d.type] || d.type}</strong><span class="muted small"
									>Uploaded {formatDate(d.uploadedAt, 'MMM d, y')}{#if d.expiresAt}<span>{` · expires ${formatDate(d.expiresAt, 'MMM y')}`}</span>{/if}</span
								>
							</div>
							<Badge value={d.status} />
						</li>
					{/each}
				</ul>
			</section>
		{:else if tab === 'alerts'}
			<section class="card">
				{#if !profile.alerts.length}
					<EmptyState icon="bell" title="No alerts" message="Transaction monitoring has not raised any alerts for this customer." />
				{/if}
				<ul class="list">
					{#each profile.alerts as a (a.id)}
						<li>
							<a class="list__item" href="/alerts/{a.id}">
								<Badge value={a.priority} />
								<span class="list__main"
									><strong>{a.id} · {a.ruleName}</strong><span class="muted">{formatDate(a.createdAt, 'MMM d, y')} · {money(a.amount)}</span></span
								>
								<Badge value={a.status} kind="alert" />
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{:else if tab === 'cases'}
			<section class="card">
				{#if !profile.cases.length}
					<EmptyState icon="folder" title="No cases" message="No investigations have been opened for this customer." />
				{/if}
				<ul class="list">
					{#each profile.cases as cs (cs.id)}
						<li>
							<a class="list__item" href="/cases/{cs.id}">
								<Badge value={cs.priority} />
								<span class="list__main"><strong>{cs.id}</strong><span class="muted truncate">{cs.title}</span></span>
								<Badge value={cs.status} kind="case" />
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>

	<aside class="detail-grid__side">
		<section class="card">
			<div class="profile-mini">
				<RiskScore score={c.riskScore} level={c.riskLevel} size={64} />
				<div>
					<strong>{c.name}</strong>
					<div class="chips mt-sm">
						{#if c.pep}<span class="chip chip--sm chip--pep">PEP</span>{/if}
						{#if c.sanctionsHit}<span class="chip chip--sm chip--sanction">Sanctions</span>{/if}
						{#if c.adverseMedia}<span class="chip chip--sm">Adverse media</span>{/if}
						{#if !c.pep && !c.sanctionsHit && !c.adverseMedia}<span class="chip chip--sm">No risk flags</span>{/if}
					</div>
				</div>
			</div>
			<dl class="dl">
				<dt>Country</dt>
				<dd>{flag(c.country)} {countryName(c.country)}</dd>
				<dt>Industry</dt>
				<dd>{c.industry}</dd>
				{#if c.occupation}<dt>Occupation</dt>{/if}
				{#if c.occupation}<dd>{c.occupation}</dd>{/if}
				{#if c.dob}<dt>Date of birth</dt>{/if}
				{#if c.dob}<dd>{formatDate(c.dob, 'MMM d, y')}</dd>{/if}
				<dt>Email</dt>
				<dd class="truncate">{c.email}</dd>
				<dt>Phone</dt>
				<dd>{c.phone}</dd>
				<dt>Address</dt>
				<dd>{c.address}</dd>
				<dt>Relationship mgr.</dt>
				<dd>{c.relationshipManager}</dd>
			</dl>
		</section>
	</aside>
</div>

<Modal open={overrideOpen} title="Override risk rating" size="sm" onclose={() => (overrideOpen = false)}>
	<p>The calculated rating is <strong>{c.riskScore}</strong>. Overrides are audited and reviewed quarterly.</p>
	<label class="field">
		<span class="field__label">New rating</span>
		<select class="input" bind:value={overrideLevel}>
			<option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
		</select>
	</label>
	<label class="field">
		<span class="field__label">Justification *</span>
		<textarea class="input" rows="3" bind:value={overrideReason} placeholder="Why does the model rating not reflect this customer's true risk?"></textarea>
	</label>
	{#snippet footer()}
		<button class="btn btn--ghost" onclick={() => (overrideOpen = false)}>Cancel</button>
		<button class="btn btn--primary" disabled={overrideReason.trim().length < 10 || busy} onclick={saveOverride}>Save override</button>
	{/snippet}
</Modal>
