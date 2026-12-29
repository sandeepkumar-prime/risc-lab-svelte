<script lang="ts">
	// The reference's "Open a new case" page (risc-lab cba2465, features/cases/case-create.component.{ts,html}), RISC-52.
	// The rules are case-create.ts beside this file; this is the old markup over them. As in the old reactive form, a
	// field shows its message once it lost focus (touched) or the person changed it (dirty); "Create case" touches
	// every field. The leave guard asks while the person has edited anything and the case is not created yet: the
	// page's own patches (a chosen customer, "Change", the ?customerId= preset, the title prefill) are not edits.
	import { page } from '$app/state';
	import { onDestroy } from 'svelte';
	import { openPage } from '../../../../lib/layout/keep-place';
	import Badge from '../../../../lib/components/Badge.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import PageHeader from '../../../../lib/components/PageHeader.svelte';
	import RiskScore from '../../../../lib/components/RiskScore.svelte';
	import { autofocus, clickOutside } from '../../../../lib/actions';
	import { confirmLeave } from '../../../../lib/core/guards/confirm-leave';
	import type { Alert, Customer, User } from '../../../../lib/core/models';
	import { referenceData } from '../../../../lib/core/reference';
	import { alerts } from '../../../../lib/core/services/alerts';
	import { cases } from '../../../../lib/core/services/cases';
	import { customers } from '../../../../lib/core/services/customer';
	import { toast } from '../../../../lib/core/services/toast.svelte';
	import { countryName, money } from '../../../../lib/format';
	import {
		DEFAULTS,
		SEARCH_DEBOUNCE_MS,
		cleared,
		errors,
		fromCustomer,
		investigators,
		linkedAmount,
		searchFor,
		toRequest,
		toggle,
		type CaseForm
	} from './case-create';

	let form = $state<CaseForm>({ ...DEFAULTS, alertIds: [] });
	let search = $state('');
	let customer = $state<Customer | null>(null);
	let suggestions = $state<Customer[]>([]);
	let openAlerts = $state<Alert[]>([]);
	let users = $state<User[]>([]);
	let submitting = $state(false);

	/** The old form.dirty: set by any edit the person makes, never unset. */
	let dirty = $state(false);
	/** The old `saved` flag: the case was created, so leaving asks nothing. */
	let saved = false;
	let touched = $state({ customerId: false, title: false, summary: false });
	let changed = $state({ title: false, summary: false });

	const invalid = $derived(errors(form));
	const show = $derived({
		// The old `invalid('customerId') || (customerId.touched && !customer)`: the control has no input, so only
		// "Create case" touches it.
		customerId: touched.customerId && (invalid.customerId || !customer),
		title: invalid.title && (touched.title || changed.title),
		summary: invalid.summary && (touched.summary || changed.summary)
	});
	const choices = $derived(investigators(users));

	confirmLeave(() => dirty && !saved);

	referenceData.users().then(
		(list) => (users = list),
		() => {}
	);

	// The old search: debounceTime(250), distinctUntilChanged, switchMap (a newer value drops the older request),
	// a failure shows no suggestions. Every value of the search control counts, the page's own patches included.
	let timer: ReturnType<typeof setTimeout> | undefined;
	let lastSearched: string | undefined;
	let searchRun = 0;
	let searchAbort: AbortController | undefined;

	function searchChanged(value: string) {
		clearTimeout(timer);
		timer = setTimeout(() => runSearch(value), SEARCH_DEBOUNCE_MS);
	}

	function runSearch(q: string) {
		if (q === lastSearched) return;
		lastSearched = q;
		searchAbort?.abort();
		searchAbort = undefined;
		const run = ++searchRun;
		const query = searchFor(q, customer?.name);
		if (!query) {
			suggestions = [];
			return;
		}
		const abort = (searchAbort = new AbortController());
		customers.list(query, abort.signal).then(
			(r) => {
				if (run === searchRun) suggestions = r.items;
			},
			() => {
				if (run === searchRun) suggestions = [];
			}
		);
	}

	// The open alerts of the chosen customer: only the newest choice's answer shows (Known difference 1).
	let alertRun = 0;
	let alertAbort: AbortController | undefined;

	function loadAlerts(customerId: string) {
		alertAbort?.abort();
		const run = ++alertRun;
		const abort = (alertAbort = new AbortController());
		alerts.list({ customerId, status: 'open', pageSize: 50 }, abort.signal).then(
			(r) => {
				if (run === alertRun) openAlerts = r.items;
			},
			() => {
				if (run === alertRun) openAlerts = [];
			}
		);
	}

	function selectCustomer(c: Customer) {
		customer = c;
		suggestions = [];
		form = fromCustomer(form, c);
		search = c.name;
		searchChanged(c.name);
		loadAlerts(c.id);
	}

	function clearCustomer() {
		customer = null;
		openAlerts = [];
		alertRun++;
		alertAbort?.abort();
		form = cleared(form);
		search = '';
		searchChanged('');
	}

	function toggleAlert(id: string) {
		form.alertIds = toggle(form.alertIds, id);
		dirty = true;
	}

	const preset = page.url.searchParams.get('customerId');
	if (preset) {
		customers.profile(preset).then(
			(p) => selectCustomer(p.customer),
			() => {}
		);
	}

	onDestroy(() => {
		clearTimeout(timer);
		searchAbort?.abort();
		alertAbort?.abort();
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (invalid.customerId || invalid.title || invalid.summary) {
			touched = { customerId: true, title: true, summary: true };
			return;
		}
		submitting = true;
		try {
			const created = await cases.create(toRequest(form));
			saved = true;
			toast.success('Case created', `${created.id} has been opened.`);
			void openPage(`/cases/${created.id}`);
		} catch {
			submitting = false;
		}
	}

	const edited = () => (dirty = true);
</script>

<svelte:head>
	<title>New case · RiskGuard</title>
</svelte:head>

<PageHeader
	title="Open a new case"
	subtitle="Start an investigation for a customer, optionally linking open alerts."
	crumbs={[{ label: 'Cases', link: '/cases' }, { label: 'New case' }]}
/>

<form class="form-layout" novalidate onsubmit={submit} oninput={edited} onchange={edited}>
	<section class="card">
		<h2 class="card__title">Subject</h2>
		{#if !customer}
			<div class="field typeahead" use:clickOutside={() => (suggestions = [])}>
				<span class="field__label">Customer *</span>
				<div class="input-icon">
					<Icon name="search" size={16} />
					<input
						class="input"
						name="customerSearch"
						value={search}
						oninput={(e) => {
							search = e.currentTarget.value;
							searchChanged(search);
						}}
						placeholder="Search by name or customer ID…"
						autocomplete="off"
						use:autofocus
					/>
				</div>
				{#if suggestions.length}
					<div class="dropdown dropdown--inline">
						{#each suggestions as c (c.id)}
							<button type="button" class="dropdown__item" onclick={() => selectCustomer(c)}>
								<Badge value={c.riskLevel} dot={false} /><span>{c.name}</span><small>{c.id} · {c.country}</small>
							</button>
						{/each}
					</div>
				{/if}
				{#if show.customerId}<span class="field__error">Select the customer under investigation.</span>{/if}
			</div>
		{:else}
			<div class="selected-entity">
				<RiskScore score={customer.riskScore} level={customer.riskLevel} />
				<div>
					<strong>{customer.name}</strong>
					<div class="muted small">{customer.id} · {customer.industry} · {countryName(customer.country)}</div>
				</div>
				<button type="button" class="btn btn--ghost btn--sm" onclick={clearCustomer}>Change</button>
			</div>

			<div class="field">
				<span class="field__label">Link open alerts ({form.alertIds.length} selected · {money(linkedAmount(openAlerts, form.alertIds))})</span>
				{#if !openAlerts.length}<p class="muted small">This customer has no open alerts.</p>{/if}
				{#each openAlerts as a (a.id)}
					<label class="check-row">
						<input type="checkbox" name="alertIds" checked={form.alertIds.includes(a.id)} onchange={() => toggleAlert(a.id)} />
						<span class="mono">{a.id}</span>
						<span>{a.ruleName}</span>
						<Badge value={a.priority} dot={false} />
						<span class="muted">{money(a.amount)}</span>
					</label>
				{/each}
			</div>
		{/if}
	</section>

	<section class="card">
		<h2 class="card__title">Case details</h2>
		<label class="field">
			<span class="field__label">Title *</span>
			<input
				class="input"
				name="title"
				maxlength="120"
				bind:value={form.title}
				oninput={() => (changed.title = true)}
				onfocusout={() => (touched.title = true)}
			/>
			{#if show.title}<span class="field__error">Title must be 8–120 characters.</span>{/if}
		</label>
		<div class="form-row">
			<label class="field">
				<span class="field__label">Case type</span>
				<select class="input" name="type" bind:value={form.type}>
					<option value="aml">AML – money laundering</option>
					<option value="fraud">Fraud</option>
					<option value="sanctions">Sanctions</option>
					<option value="kyc">KYC / CDD</option>
				</select>
			</label>
			<label class="field">
				<span class="field__label">Priority</span>
				<select class="input" name="priority" bind:value={form.priority}>
					<option value="critical">Critical (10-day SLA)</option>
					<option value="high">High (20-day SLA)</option>
					<option value="medium">Medium (30-day SLA)</option>
					<option value="low">Low (45-day SLA)</option>
				</select>
			</label>
			<label class="field">
				<span class="field__label">Investigator</span>
				<select class="input" name="assigneeId" bind:value={form.assigneeId}>
					<option value="">Team queue</option>
					{#each choices as u (u.id)}
						<option value={u.id}>{u.name}</option>
					{/each}
				</select>
			</label>
		</div>
		<label class="field">
			<span class="field__label">Summary of concern *</span>
			<textarea
				class="input"
				rows="5"
				name="summary"
				bind:value={form.summary}
				oninput={() => (changed.summary = true)}
				onfocusout={() => (touched.summary = true)}
				placeholder="What activity prompted this investigation, and what do you need to establish?"
			></textarea>
			<span class="field__hint">{form.summary.length} characters (min 20)</span>
			{#if show.summary}<span class="field__error">Provide at least 20 characters describing the concern.</span>{/if}
		</label>
	</section>

	<div class="form-actions">
		<a class="btn btn--ghost" href="/cases">Cancel</a>
		<button class="btn btn--primary" type="submit" disabled={submitting}
			><Icon name="folder" size={16} /> {submitting ? 'Creating…' : 'Create case'}</button
		>
	</div>
</form>
