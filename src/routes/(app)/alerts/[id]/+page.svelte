<script lang="ts">
	// The old alert investigation page (risc-lab cba2465, features/alerts/alert-detail.component.{ts,html}),
	// RISC-36. The rules live in alert-detail.ts; the markup is the old template's, on the shared components.
	// A change of id loads the alert again; "Try again" and each successful write reload it only when one has
	// loaded, as the old reload() did. A newer load wins over an older one, as the old switchMap did.
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import Badge from '../../../../lib/components/Badge.svelte';
	import ErrorState from '../../../../lib/components/ErrorState.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import Modal from '../../../../lib/components/Modal.svelte';
	import Notes from '../../../../lib/components/Notes.svelte';
	import PageHeader from '../../../../lib/components/PageHeader.svelte';
	import RiskScore from '../../../../lib/components/RiskScore.svelte';
	import Skeleton from '../../../../lib/components/Skeleton.svelte';
	import Tabs from '../../../../lib/components/Tabs.svelte';
	import Timeline from '../../../../lib/components/Timeline.svelte';
	import { errorMessage } from '../../../../lib/core/http/api';
	import { openPage } from '../../../../lib/layout/keep-place';
	import type { AlertDetail, Case, User } from '../../../../lib/core/models';
	import { referenceData } from '../../../../lib/core/reference';
	import { alerts } from '../../../../lib/core/services/alerts';
	import { auth } from '../../../../lib/core/services/auth.svelte';
	import { cases } from '../../../../lib/core/services/cases';
	import { toast } from '../../../../lib/core/services/toast.svelte';
	import { countryName, dateTime, flag, formatDate, isPast, money, statusLabel } from '../../../../lib/format';
	import {
		FP_REASONS,
		TP_REASONS,
		activityTotals,
		assigneeOptions,
		detailTabs,
		disposition,
		escalateDefaults,
		escalatePayload,
		investigatorOptions,
		isOpen,
		ruleNumber,
		screeningLink,
		type CloseKind,
		type EscalateState
	} from './alert-detail';

	let alert = $state<AlertDetail | null>(null);
	let loading = $state(true);
	let error = $state('');
	let tab = $state('overview');
	let busy = $state(false);
	let noteBusy = $state(false);
	let users = $state<User[]>([]);
	let customerCases = $state<Case[]>([]);

	let closeOpen = $state(false);
	let closeKind = $state<CloseKind>('closed_fp');
	let closeReason = $state('');
	let closeComment = $state('');

	let escalateOpen = $state(false);
	let esc = $state<EscalateState>({ mode: 'new', caseId: '', title: '', summary: '', assigneeId: '' });

	const open = $derived(isOpen(alert));
	const reasons = $derived(closeKind === 'closed_fp' ? FP_REASONS : TP_REASONS);
	const tabs = $derived(alert ? detailTabs(alert) : []);
	const totals = $derived(activityTotals(alert?.transactions ?? []));
	const assignees = $derived(assigneeOptions(users));
	const investigators = $derived(investigatorOptions(users));

	let current: AbortController | undefined;

	function fetchAlert(id: string): void {
		current?.abort();
		const controller = (current = new AbortController());
		loading = !alert || alert.id !== id;
		error = '';
		alerts.get(id).then(
			(a) => {
				if (controller.signal.aborted) return;
				alert = a;
				loading = false;
				busy = false;
				// The customer's active cases, for "Add to existing case"; a failure leaves the list as it was.
				cases.list({ customerId: a.customerId, status: 'active', pageSize: 50 }, controller.signal).then(
					(r) => {
						if (!controller.signal.aborted) customerCases = r.items;
					},
					() => undefined
				);
			},
			(err: unknown) => {
				if (controller.signal.aborted) return;
				error = errorMessage(err);
				loading = false;
			}
		);
	}

	// untrack: the request layer reads and writes the app-wide loading count, and this effect must depend on
	// the id only.
	$effect(() => {
		const id = page.params.id ?? '';
		untrack(() => fetchAlert(id));
	});

	onMount(() => {
		// The old users$; a failed read leaves the lists with their fixed options only.
		referenceData.users().then(
			(list) => (users = list),
			() => undefined
		);
		return () => current?.abort();
	});

	function reload(): void {
		if (alert) fetchAlert(alert.id);
	}

	async function assign(userId: string | null): Promise<void> {
		if (!alert) return;
		busy = true;
		try {
			await alerts.assign(alert.id, userId);
			toast.success('Assignment updated');
			reload();
		} catch {
			// The request layer has already toasted "Action failed"; the page stays as it was.
			busy = false;
		}
	}

	function openClose(kind: CloseKind): void {
		closeKind = kind;
		closeReason = (kind === 'closed_fp' ? FP_REASONS : TP_REASONS)[0];
		closeComment = '';
		closeOpen = true;
	}

	async function confirmClose(): Promise<void> {
		if (!alert) return;
		const text = disposition(closeReason, closeComment);
		busy = true;
		try {
			await alerts.setStatus(alert.id, closeKind, text);
			closeOpen = false;
			toast.success('Alert closed', text);
			reload();
		} catch {
			busy = false;
		}
	}

	function openEscalate(): void {
		if (!alert) return;
		esc = escalateDefaults(alert, customerCases);
		escalateOpen = true;
	}

	async function confirmEscalate(): Promise<void> {
		if (!alert) return;
		busy = true;
		try {
			const c = await alerts.escalate(alert.id, escalatePayload(esc));
			escalateOpen = false;
			toast.success('Alert escalated', `Linked to case ${c.id}`);
			void openPage(`/cases/${c.id}`);
		} catch {
			busy = false;
		}
	}

	async function addNote(text: string): Promise<void> {
		if (!alert) return;
		const target = alert;
		noteBusy = true;
		try {
			const n = await alerts.addNote(target.id, text);
			target.notes.push(n);
		} catch {
			// Nothing is added; the request layer has toasted.
		}
		noteBusy = false;
	}
</script>

<svelte:head>
	<title>Alerts · RiskGuard</title>
</svelte:head>

{#if loading}<Skeleton rows={6} height={60} />{/if}
{#if error}<ErrorState message={error} title="Could not load alert" onretry={reload} />{/if}

{#if alert && !loading}
	{@const a = alert}
	{@const c = a.customer}
	<PageHeader title={a.id} subtitle={`${a.ruleName} · ${a.customerName}`} crumbs={[{ label: 'Alerts', link: '/alerts' }, { label: a.id }]}>
		{#snippet badge()}<span><Badge value={a.status} kind="alert" /></span>{/snippet}
		{#if open}
			{#if a.assigneeId !== auth.user?.id}
				<button class="btn btn--secondary" onclick={() => assign(auth.user!.id)} disabled={busy}><Icon name="user" size={16} /> Assign to me</button>
			{/if}
			<button class="btn btn--secondary" onclick={() => openClose('closed_fp')} disabled={busy}><Icon name="check" size={16} /> Close as false positive</button>
			<button class="btn btn--secondary" onclick={() => openClose('closed_tp')} disabled={busy}>Close as true positive</button>
			<button class="btn btn--primary" onclick={openEscalate} disabled={busy}><Icon name="arrow-up-right" size={16} /> Escalate to case</button>
		{/if}
		{#if a.caseId}
			<a class="btn btn--secondary" href={`/cases/${a.caseId}`}><Icon name="folder" size={16} /> Open case {a.caseId}</a>
		{/if}
	</PageHeader>

	<div class="detail-grid">
		<div class="detail-grid__main">
			<Tabs {tabs} active={tab} onactivechange={(id) => (tab = id)} />

			{#if tab === 'overview'}
				<section class="card">
					<div class="kv-grid">
						<div><span>Alert score</span><strong>{a.score} / 100</strong></div>
						<div><span>Priority</span><Badge value={a.priority} /></div>
						<div><span>Scenario</span><strong>{statusLabel(a.scenario, 'scenario')}</strong></div>
						<div><span>Amount involved</span><strong>{money(a.amount)}</strong></div>
						<div><span>Generated</span><strong>{dateTime(a.createdAt)}</strong></div>
						<div><span>SLA due</span><strong class:text-danger={open && isPast(a.dueAt)}>{formatDate(a.dueAt, 'MMM d, y')}</strong></div>
					</div>

					<h3 class="section-title">Why this alert fired</h3>
					<div class="callout">
						<Icon name="sliders" size={18} />
						<div>
							<strong>{a.rule.code} · {a.rule.name}</strong>
							<p>{a.rule.description}</p>
							<div class="chips">
								{#each a.rule.params as p, i (i)}<span class="chip">{p.label}: <strong>{ruleNumber(p.value)} {p.unit}</strong></span>{/each}
							</div>
						</div>
					</div>

					<h3 class="section-title">Activity summary</h3>
					<div class="kv-grid kv-grid--3">
						<div><span>Inflow</span><strong class="text-success">{money(totals.inflow)}</strong></div>
						<div><span>Outflow</span><strong class="text-danger">{money(totals.outflow)}</strong></div>
						<div>
							<span>Counterparty countries</span><strong
								>{#each totals.countries as code (code)}<span class="flag" title={countryName(code)}>{flag(code)} {code}{' '}</span>{/each}</strong
							>
						</div>
					</div>

					{#if a.disposition}
						<div class="banner banner--info mt"><Icon name="info" size={16} /> Disposition: {a.disposition}</div>
					{/if}
				</section>
			{:else if tab === 'transactions'}
				<section class="card card--flush">
					<div class="table-wrap">
						<table class="table">
							<thead><tr><th>Date</th><th>Transaction</th><th>Channel</th><th>Counterparty</th><th class="num">Amount</th></tr></thead>
							<tbody>
								{#each a.transactions as t (t.id)}
									<tr>
										<td>{formatDate(t.date, 'MMM d, HH:mm')}</td>
										<td><span class="mono">{t.id}</span><div class="muted small">{t.description}</div></td>
										<td><span class="chip chip--sm">{t.channel.toUpperCase()}</span></td>
										<td>{t.counterparty} <span class="muted">{flag(t.counterpartyCountry)} {t.counterpartyCountry}</span></td>
										<td class="num" class:text-success={t.direction === 'in'} class:text-danger={t.direction === 'out'}
											>{t.direction === 'in' ? '+' : '−'}{money(t.amount)}</td
										>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</section>
			{:else if tab === 'notes'}
				<section class="card">
					<Notes notes={a.notes} busy={noteBusy} readonly={!open} onadd={addNote} />
				</section>
			{:else if tab === 'timeline'}
				<section class="card">
					<Timeline events={a.timeline} />
				</section>
			{/if}
		</div>

		<aside class="detail-grid__side">
			<section class="card">
				<header class="card__header"><h2>Customer</h2><a class="btn btn--link btn--sm" href={`/customers/${c.id}`}>Profile</a></header>
				<div class="profile-mini">
					<RiskScore score={c.riskScore} level={c.riskLevel} size={56} />
					<div>
						<strong>{c.name}</strong>
						<div class="muted small">{c.id} · {statusLabel(c.type)} · {statusLabel(c.segment)}</div>
						<div class="chips mt-sm">
							<Badge value={c.riskLevel} label={`${statusLabel(c.riskLevel)} risk`} />
							{#if c.pep}<Badge value="high" label="PEP" dot={false} />{/if}
							{#if c.sanctionsHit}<Badge value="critical" label="Sanctions hit" dot={false} />{/if}
						</div>
					</div>
				</div>
				<dl class="dl">
					<dt>Country</dt><dd>{flag(c.country)} {countryName(c.country)}</dd>
					<dt>Industry</dt><dd>{c.industry}</dd>
					<dt>Expected volume</dt><dd>{money(c.expectedMonthlyVolume)}/mo</dd>
					<dt>KYC status</dt><dd><Badge value={c.kycStatus} /></dd>
					<dt>Customer since</dt><dd>{formatDate(c.onboardedAt, 'MMM y')}</dd>
				</dl>
				<a class="btn btn--secondary btn--block btn--sm" href={screeningLink(c.name, c.country)}><Icon name="shield-check" size={14} /> Screen against watchlists</a>
			</section>

			<section class="card">
				<header class="card__header"><h2>Assignment</h2></header>
				<select
					class="input"
					value={a.assigneeId || ''}
					onchange={(e) => assign(e.currentTarget.value || null)}
					disabled={!open || busy}
					aria-label="Assignee"
				>
					<option value="">Unassigned</option>
					{#each assignees as u (u.id)}<option value={u.id}>{u.label}</option>{/each}
				</select>
			</section>
		</aside>
	</div>

	<Modal open={closeOpen} title={closeKind === 'closed_fp' ? 'Close as false positive' : 'Close as true positive'} onclose={() => (closeOpen = false)}>
		<label class="field">
			<span class="field__label">Disposition reason *</span>
			<select class="input" bind:value={closeReason}>{#each reasons as r (r)}<option value={r}>{r}</option>{/each}</select>
		</label>
		<label class="field">
			<span class="field__label">Rationale (recommended)</span>
			<textarea class="input" rows="3" bind:value={closeComment} placeholder="Explain what you reviewed and why the activity is or is not suspicious."></textarea>
		</label>
		{#snippet footer()}
			<button class="btn btn--ghost" onclick={() => (closeOpen = false)}>Cancel</button>
			<button class="btn btn--primary" onclick={confirmClose} disabled={busy || !closeReason}>{busy ? 'Closing…' : 'Close alert'}</button>
		{/snippet}
	</Modal>

	<Modal open={escalateOpen} title="Escalate to investigation" onclose={() => (escalateOpen = false)}>
		<div class="segmented">
			<button type="button" class:is-active={esc.mode === 'new'} onclick={() => (esc.mode = 'new')}>Create new case</button>
			<button type="button" class:is-active={esc.mode === 'existing'} onclick={() => (esc.mode = 'existing')} disabled={!customerCases.length}
				>Add to existing case ({customerCases.length})</button
			>
		</div>
		{#if esc.mode === 'new'}
			<label class="field"><span class="field__label">Case title *</span><input class="input" bind:value={esc.title} /></label>
			<label class="field"><span class="field__label">Summary</span><textarea class="input" rows="3" bind:value={esc.summary}></textarea></label>
			<label class="field">
				<span class="field__label">Assign investigator</span>
				<select class="input" bind:value={esc.assigneeId}>
					<option value="">Leave in team queue</option>
					{#each investigators as u (u.id)}<option value={u.id}>{u.label}</option>{/each}
				</select>
			</label>
		{:else}
			<label class="field">
				<span class="field__label">Active cases for this customer</span>
				<select class="input" bind:value={esc.caseId}>{#each customerCases as k (k.id)}<option value={k.id}>{k.id} · {k.title}</option>{/each}</select>
			</label>
		{/if}
		{#snippet footer()}
			<button class="btn btn--ghost" onclick={() => (escalateOpen = false)}>Cancel</button>
			<button class="btn btn--primary" onclick={confirmEscalate} disabled={busy || (esc.mode === 'new' ? !esc.title.trim() : !esc.caseId)}
				>{busy ? 'Escalating…' : 'Escalate'}</button
			>
		{/snippet}
	</Modal>
{/if}
