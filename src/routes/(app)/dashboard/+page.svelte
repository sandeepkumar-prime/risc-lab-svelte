<script lang="ts">
	// The old DashboardComponent and its template (risc-lab cba2465, features/dashboard/dashboard.component.{ts,html}).
	// The greeting is made once, when the page is made, as the old constructor did. The old refresh$ with switchMap
	// becomes load(): each call cancels the request before it and only the latest load's state is shown (RISC-55).
	import { untrack } from 'svelte';
	import PageHeader from '../../../lib/components/PageHeader.svelte';
	import Icon from '../../../lib/components/Icon.svelte';
	import StatCard from '../../../lib/components/StatCard.svelte';
	import LineChart from '../../../lib/components/LineChart.svelte';
	import DonutChart from '../../../lib/components/DonutChart.svelte';
	import BarList from '../../../lib/components/BarList.svelte';
	import EmptyState from '../../../lib/components/EmptyState.svelte';
	import ErrorState from '../../../lib/components/ErrorState.svelte';
	import Badge from '../../../lib/components/Badge.svelte';
	import Avatar from '../../../lib/components/Avatar.svelte';
	import HasRole from '../../../lib/components/HasRole.svelte';
	import { auth } from '../../../lib/core/services/auth.svelte';
	import { dashboard } from '../../../lib/core/services/dashboard';
	import type { DashboardSummary } from '../../../lib/core/models';
	import { withLoadState } from '../../../lib/load-state.svelte';
	import { isPast, relativeTime } from '../../../lib/format';
	import { RISK_COLORS, casesTone, greeting } from './dashboard';

	const title = untrack(() => greeting(new Date().getHours(), auth.user?.name));

	let controller: AbortController | undefined;
	let state = $state<{ readonly current: { loading: boolean; data?: DashboardSummary; error?: string } }>();

	function load(): void {
		controller?.abort();
		controller = new AbortController();
		state = withLoadState(dashboard.summary(controller.signal));
	}

	load();

	$effect(() => () => controller?.abort());
</script>

<svelte:head>
	<title>Dashboard · RiskGuard</title>
</svelte:head>

<PageHeader {title} subtitle="Here is the current state of your financial crime programme.">
	<button class="btn btn--secondary" onclick={load}><Icon name="refresh" size={16} /> Refresh</button>
	<a class="btn btn--primary" href="/alerts?status=open&assignee=me"><Icon name="bell" size={16} /> My queue</a>
</PageHeader>

{#if state}
	{@const s = state.current}
	{#if s.loading}
		<div class="grid grid--stats">
			{#each [1, 2, 3, 4] as i (i)}<div class="skeleton skeleton--card"></div>{/each}
		</div>
		<div class="grid grid--2-1 mt"><div class="skeleton skeleton--panel"></div><div class="skeleton skeleton--panel"></div></div>
	{/if}

	{#if s.error}
		<ErrorState message={s.error} onretry={load} />
	{/if}

	{#if s.data}
		{@const d = s.data}
		<div class="grid grid--stats">
			<StatCard label="Open alerts" value={d.openAlerts} hint={d.newAlertsToday + ' generated in last 24h'} icon="bell" tone="blue" link="/alerts" queryParams={{ status: 'open' }} />
			<StatCard label="Active cases" value={d.openCases} hint={d.overdueCases + ' past due date'} icon="folder" tone={casesTone(d.overdueCases)} link="/cases" queryParams={{ status: 'active' }} />
			<StatCard label="High-risk customers" value={d.highRiskCustomers} hint="High + critical rating" icon="users" tone="amber" link="/customers" queryParams={{ riskLevel: 'high,critical' }} />
			<StatCard label="SARs filed (12 mo)" value={d.sarsFiledYtd} hint={'False-positive rate ' + d.falsePositiveRate + '%'} icon="file" tone="green" link="/sar" />
		</div>

		<div class="grid grid--2-1 mt">
			<section class="card">
				<header class="card__header">
					<div>
						<h2>Alert volume</h2>
						<p class="muted">Alerts generated per day, last 30 days</p>
					</div>
					<span class="chip"><Icon name="clock" size={14} /> Avg. handling {d.avgHandlingHours}h</span>
				</header>
				<LineChart data={d.alertTrend} unit="alerts" />
			</section>

			<section class="card">
				<header class="card__header"><div><h2>Customer risk</h2><p class="muted">Distribution by risk rating</p></div></header>
				<DonutChart data={d.riskDistribution} colors={RISK_COLORS} caption="customers" />
			</section>
		</div>

		<div class="grid grid--3 mt">
			<section class="card">
				<header class="card__header"><div><h2>Alerts by scenario</h2><p class="muted">All-time volume per typology</p></div></header>
				<BarList data={d.alertsByScenario} />
			</section>
			<section class="card">
				<header class="card__header"><div><h2>Case pipeline</h2><p class="muted">Cases by workflow stage</p></div></header>
				<BarList data={d.casesByStatus} />
			</section>
			<section class="card">
				<header class="card__header"><div><h2>Top rules (30 days)</h2><p class="muted">Alert volume and false-positive rate</p></div></header>
				<table class="table table--compact">
					<thead><tr><th>Rule</th><th class="num">Alerts</th><th class="num">FP rate</th></tr></thead>
					<tbody>
						{#each d.topRules as r (r.id)}
							<tr>
								<td
									><HasRole roles={['compliance_officer', 'admin']}
										><a href="/rules/{r.id}">{r.code}</a>{#snippet fallback()}{r.code}{/snippet}</HasRole
									><div class="muted small">{r.name}</div></td
								>
								<td class="num">{r.alerts}</td>
								<td class="num"><span class:text-danger={r.fpRate > 70}>{r.fpRate}%</span></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</section>
		</div>

		<div class="grid grid--2 mt">
			<section class="card">
				<header class="card__header">
					<div><h2>SLA at risk</h2><p class="muted">Open alerts due within 24 hours or overdue</p></div>
					<a class="btn btn--link btn--sm" href="/alerts?status=open&sort=dueAt&dir=asc">View all</a>
				</header>
				{#if !d.slaBreaches.length}
					<EmptyState icon="check" title="No SLA risks" message="Every open alert is within its service level." />
				{/if}
				<ul class="list">
					{#each d.slaBreaches as a (a.id)}
						<li>
							<a class="list__item" href="/alerts/{a.id}">
								<Badge value={a.priority} />
								<span class="list__main"><strong>{a.customerName}</strong><span class="muted">{a.id} · {a.ruleName}</span></span>
								<span class="list__meta" class:text-danger={isPast(a.dueAt)}>{isPast(a.dueAt) ? 'Overdue ' : 'Due '}{relativeTime(a.dueAt)}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>

			<section class="card">
				<header class="card__header">
					<div><h2>Recent activity</h2><p class="muted">Latest events across the platform</p></div>
					<HasRole roles={['compliance_officer', 'admin']}><a class="btn btn--link btn--sm" href="/admin/audit">Audit trail</a></HasRole>
				</header>
				<ul class="activity">
					{#each d.recentActivity as e, i (i)}
						<li>
							<Avatar name={e.actor} size={28} />
							<div>
								<p><strong>{e.actor}</strong> {e.details}</p>
								<span class="muted small">{e.action} · {e.entityId} · {relativeTime(e.at)}</span>
							</div>
						</li>
					{/each}
				</ul>
			</section>
		</div>
	{/if}
{/if}
