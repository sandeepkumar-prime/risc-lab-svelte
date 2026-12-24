<script lang="ts">
	// The old onboarding wizard (risc-lab cba2465, features/customers/onboarding-wizard.component.{ts,html}),
	// RISC-13. The reactive form is one $state object; its rules are in src/lib/customers/onboarding.ts. As in
	// the old forms, a field shows its error once it lost focus (touched) or the user changed it (dirty);
	// Continue marks the step's fields touched. The leave guard asks while the form is dirty and not submitted.
	import { onDestroy, untrack } from 'svelte';
	import { openPage } from '../../../../lib/layout/keep-place';
	import Badge from '../../../../lib/components/Badge.svelte';
	import Icon from '../../../../lib/components/Icon.svelte';
	import PageHeader from '../../../../lib/components/PageHeader.svelte';
	import RiskScore from '../../../../lib/components/RiskScore.svelte';
	import { confirmLeave } from '../../../../lib/core/guards/confirm-leave';
	import type { Country, CustomerType, ListQuery, OnboardingResult } from '../../../../lib/core/models';
	import { INDUSTRIES, OCCUPATIONS, calculateRisk, referenceData } from '../../../../lib/core/reference';
	import { customers } from '../../../../lib/core/services/customer';
	import {
		CURRENCIES,
		DOC_LABEL,
		GROUPS,
		REQUIRED_DOCS,
		STEPS,
		applyType,
		buildRequest,
		canGoTo,
		createEmailCheck,
		declarations,
		emailCheckable,
		fieldErrors,
		groupFields,
		groupValid,
		initialState,
		missingDocs,
		riskInput,
		type FieldPath,
		type Group
	} from '../../../../lib/customers/onboarding';
	import { countryName, flag, formatDate, money, statusLabel } from '../../../../lib/format';

	let form = $state(initialState());
	let step = $state(0);
	let submitting = $state(false);
	let result = $state<OnboardingResult | null>(null);
	/** The whole form's dirty flag (the guard reads it) and each field's touched and dirty flags. */
	let dirty = $state(false);
	let touched = $state<Partial<Record<FieldPath, boolean>>>({});
	let changed = $state<Partial<Record<FieldPath, boolean>>>({});
	let emailPending = $state(false);
	let emailTaken = $state(false);
	let countries = $state<Country[]>([]);
	let alive = true;

	const type = $derived(form.identity.type);
	const errors = $derived(fieldErrors(form));
	const risk = $derived(calculateRisk(riskInput(form)));
	const requiredDocs = $derived(REQUIRED_DOCS[type]);

	confirmLeave(() => dirty && !result);
	onDestroy(() => (alive = false));

	void referenceData.countries().then((list) => {
		if (alive) countries = list;
	});

	// The old async e-mail validator: run on each new value that passes the sync rules, latest wins.
	const checkEmail = createEmailCheck((query) => customers.list(query as unknown as ListQuery));
	$effect(() => {
		const value = form.identity.email;
		// untrack: the request layer reads and writes the app-wide loading count; this effect must depend on
		// the e-mail value only.
		untrack(() => {
			emailTaken = false;
			emailPending = emailCheckable(value);
			void checkEmail(value).then((res) => {
				if (res === undefined || !alive) return;
				emailTaken = res !== null && 'emailTaken' in res;
				emailPending = false;
			});
		});
	});

	/** The old err(): an error shows only once the field is touched or dirty; `code` names one rule. */
	function err(path: FieldPath, code?: string): boolean {
		if (!touched[path] && !changed[path]) return false;
		const e: Record<string, unknown> = { ...(errors[path] ?? {}) };
		if (path === 'identity.email' && emailTaken) e['emailTaken'] = true;
		return code ? code in e : Object.keys(e).length > 0;
	}

	function pathOf(target: EventTarget | null): FieldPath | null {
		const name = target instanceof HTMLElement ? target.getAttribute('name') : null;
		return name ? (name as FieldPath) : null;
	}

	function onEdit(event: Event): void {
		const path = pathOf(event.target);
		if (!path) return;
		dirty = true;
		changed[path] = true;
	}

	function onBlur(event: FocusEvent): void {
		const path = pathOf(event.target);
		if (path) touched[path] = true;
	}

	function markTouched(groups: readonly Group[]): void {
		for (const g of groups) for (const p of groupFields(g)) touched[p] = true;
	}

	function setType(value: CustomerType): void {
		if (form.identity.type === value) return;
		form.identity.type = value;
		applyType(form, value);
	}

	function next(): void {
		if (!alive) return;
		const group = GROUPS[Math.min(step, 2)];
		if (group === 'identity' && emailPending) {
			// The e-mail lookup is still running: try again shortly, as the old next() did.
			setTimeout(next, 50);
			return;
		}
		if (!groupValid(form, group, emailTaken)) {
			markTouched([group]);
			return;
		}
		step = Math.min(step + 1, STEPS.length - 1);
		window.scrollTo({ top: 0 });
	}

	function back(): void {
		step = Math.max(0, step - 1);
	}

	function goTo(i: number): void {
		// Only allow jumping back, or forward over steps that are already valid and not waiting on the e-mail lookup.
		if (canGoTo(form, step, i, emailTaken, emailPending)) step = i;
	}

	function submit(): void {
		if (!GROUPS.every((g) => groupValid(form, g, emailTaken))) {
			markTouched(GROUPS);
			return;
		}
		submitting = true;
		customers.onboard(buildRequest(form)).then(
			(res) => {
				result = res;
				submitting = false;
				dirty = false;
				changed = {};
			},
			() => (submitting = false)
		);
	}

	function onSubmit(event: SubmitEvent): void {
		event.preventDefault();
		if (step === 3) submit();
		else next();
	}

	function startOver(): void {
		result = null;
		step = 0;
		form = initialState();
		dirty = false;
		touched = {};
		changed = {};
	}

	function view(): void {
		if (result) void openPage(`/customers/${result.customer.id}`);
	}

	const barColor = (score: number) => (score >= 80 ? '#ef4444' : score >= 50 ? '#f97316' : score >= 25 ? '#f59e0b' : '#10b981');
	const hitClass = (score: number) =>
		score >= 95 ? 'hit__score--strong' : score >= 90 ? 'hit__score--possible' : 'hit__score--weak';
</script>

<svelte:head>
	<title>Onboard customer · RiskGuard</title>
</svelte:head>

<PageHeader
	title="Onboard a new customer"
	subtitle="Collect due-diligence information, screen the customer and assign an initial risk rating."
	crumbs={[{ label: 'Customers', link: '/customers' }, { label: 'Onboard' }]}
/>

{#if !result}
	<ol class="wizard-steps">
		{#each STEPS as s, i (s)}
			<li class:is-done={i < step} class:is-current={i === step}>
				<button type="button" onclick={() => goTo(i)}><span class="stepper__dot">{i + 1}</span> {s}</button>
			</li>
		{/each}
	</ol>

	<div class="detail-grid">
		<form class="detail-grid__main" novalidate onsubmit={onSubmit} oninput={onEdit} onchange={onEdit} onfocusout={onBlur}>
			{#if step === 0}
				<section class="card">
					<h2 class="card__title">Who is the customer?</h2>
					<div class="segmented">
						<label class="segmented__option" class:is-active={type === 'individual'}
							><input type="radio" name="identity.type" value="individual" checked={type === 'individual'} onchange={() => setType('individual')} hidden />
							<Icon name="user" size={14} /> Individual</label
						>
						<label class="segmented__option" class:is-active={type === 'business'}
							><input type="radio" name="identity.type" value="business" checked={type === 'business'} onchange={() => setType('business')} hidden />
							<Icon name="briefcase" size={14} /> Business / legal entity</label
						>
					</div>
					<div class="form-row">
						<label class="field">
							<span class="field__label">{type === 'individual' ? 'Full legal name' : 'Registered company name'} *</span>
							<input class="input" name="identity.name" bind:value={form.identity.name} autocomplete="off" />
							{#if err('identity.name')}<span class="field__error">Enter 3–120 characters.</span>{/if}
						</label>
						{#if type === 'individual'}
							<label class="field">
								<span class="field__label">Date of birth *</span>
								<input class="input" type="date" name="identity.dob" bind:value={form.identity.dob} />
								{#if err('identity.dob', 'required')}<span class="field__error">Date of birth is required.</span>{/if}
								{#if err('identity.dob', 'minAge')}<span class="field__error">Customer must be at least 18 years old.</span>{/if}
								{#if err('identity.dob', 'future')}<span class="field__error">Date cannot be in the future.</span>{/if}
							</label>
						{/if}
					</div>
					<div class="form-row">
						<label class="field">
							<span class="field__label">{type === 'individual' ? 'Country of residence' : 'Country of incorporation'} *</span>
							<select class="input" name="identity.country" bind:value={form.identity.country}>
								<option value="" disabled>Select a country…</option>
								{#each countries as c (c.code)}
									<option value={c.code}>{flag(c.code)} {c.name}</option>
								{/each}
							</select>
							{#if err('identity.country')}<span class="field__error">Select a country.</span>{/if}
						</label>
						<label class="field">
							<span class="field__label">Email *</span>
							<input class="input" type="email" name="identity.email" bind:value={form.identity.email} autocomplete="off" />
							{#if emailPending}<span class="field__hint">Checking for existing customers…</span>{/if}
							{#if err('identity.email', 'email') || err('identity.email', 'required')}<span class="field__error">Enter a valid email address.</span>{/if}
							{#if err('identity.email', 'emailTaken')}<span class="field__error">A customer with this email already exists.</span>{/if}
						</label>
						<label class="field">
							<span class="field__label">Phone *</span>
							<input class="input" type="tel" name="identity.phone" bind:value={form.identity.phone} placeholder="+1 415 555 0100" />
							{#if err('identity.phone')}<span class="field__error">Enter a valid phone number (7–20 digits).</span>{/if}
						</label>
					</div>
					<label class="field">
						<span class="field__label">{type === 'individual' ? 'Residential address' : 'Registered address'} *</span>
						<input class="input" name="identity.address" bind:value={form.identity.address} />
						{#if err('identity.address')}<span class="field__error">Enter a full address.</span>{/if}
					</label>
				</section>
			{/if}

			{#if step === 1}
				<section class="card">
					<h2 class="card__title">Expected relationship</h2>
					<div class="form-row">
						<label class="field">
							<span class="field__label">Segment *</span>
							<select class="input" name="profile.segment" bind:value={form.profile.segment}>
								{#if type === 'individual'}<option value="retail">Retail banking</option><option value="private">Private banking / wealth</option>{/if}
								{#if type === 'business'}<option value="sme">SME</option><option value="corporate">Corporate / commercial</option>{/if}
							</select>
						</label>
						<label class="field">
							<span class="field__label">{type === 'individual' ? 'Employer industry' : 'Industry'} *</span>
							<select class="input" name="profile.industry" bind:value={form.profile.industry}>
								<option value="" disabled>Select an industry…</option>
								{#each INDUSTRIES as i (i)}<option value={i}>{i}</option>{/each}
							</select>
							{#if err('profile.industry')}<span class="field__error">Select an industry.</span>{/if}
						</label>
						{#if type === 'individual'}
							<label class="field">
								<span class="field__label">Occupation *</span>
								<select class="input" name="profile.occupation" bind:value={form.profile.occupation}>
									<option value="" disabled>Select an occupation…</option>
									{#each OCCUPATIONS as o (o)}<option value={o}>{o}</option>{/each}
								</select>
								{#if err('profile.occupation')}<span class="field__error">Select an occupation.</span>{/if}
							</label>
						{/if}
					</div>
					<label class="field">
						<span class="field__label">Expected monthly transaction volume (USD) *</span>
						<input class="input" type="number" min="0" step="1000" name="profile.expectedMonthlyVolume" bind:value={form.profile.expectedMonthlyVolume} />
						<span class="field__hint">Used as the baseline for activity monitoring. {money(form.profile.expectedMonthlyVolume)} per month.</span>
						{#if err('profile.expectedMonthlyVolume')}<span class="field__error">Enter an amount between 0 and 100,000,000.</span>{/if}
					</label>
					<div class="toggle-list">
						<label class="toggle-row"
							><input type="checkbox" name="profile.cashIntensive" bind:checked={form.profile.cashIntensive} /><span
								><strong>Cash-intensive activity</strong><small>Regular cash deposits or withdrawals expected</small></span
							></label
						>
						<label class="toggle-row"
							><input type="checkbox" name="profile.pep" bind:checked={form.profile.pep} /><span
								><strong>Politically exposed person</strong><small>Customer, a family member or close associate holds a prominent public function</small></span
							></label
						>
						<label class="toggle-row"
							><input type="checkbox" name="profile.adverseMedia" bind:checked={form.profile.adverseMedia} /><span
								><strong>Adverse media found</strong><small>Negative news identified during open-source checks</small></span
							></label
						>
					</div>
				</section>
			{/if}

			{#if step === 2}
				<section class="card">
					<h2 class="card__title">Documents &amp; account</h2>
					<div class="field">
						<span class="field__label">Required documents received *</span>
						{#each requiredDocs as d (d)}
							<label class="check-row"><input type="checkbox" name="documents.received" bind:checked={form.documents.received[d]} /> {DOC_LABEL[d]}</label>
						{/each}
						{#if err('documents.received')}<span class="field__error">All required documents must be collected: {missingDocs(form).join(', ')}.</span>{/if}
					</div>
					<div class="form-row">
						<label class="field">
							<span class="field__label">Account type</span>
							<select class="input" name="documents.accountType" bind:value={form.documents.accountType}>
								{#if type === 'individual'}<option value="checking">Checking</option><option value="savings">Savings</option><option value="brokerage">Brokerage</option>{/if}
								{#if type === 'business'}<option value="business">Business current</option><option value="loan">Credit facility</option>{/if}
							</select>
						</label>
						<label class="field">
							<span class="field__label">Currency</span>
							<select class="input" name="documents.currency" bind:value={form.documents.currency}>
								{#each CURRENCIES as c (c)}<option value={c}>{c}</option>{/each}
							</select>
						</label>
					</div>
					<label class="toggle-row">
						<input type="checkbox" name="documents.consent" bind:checked={form.documents.consent} />
						<span><strong>Customer consents to screening and data processing *</strong><small>Required to run sanctions/PEP screening and store KYC data.</small></span>
					</label>
					{#if err('documents.consent')}<span class="field__error">Consent is required to proceed.</span>{/if}
				</section>
			{/if}

			{#if step === 3}
				<section class="card">
					<h2 class="card__title">Review &amp; submit</h2>
					<p class="muted">On submit, the customer is screened against all watchlists and the final rating is calculated server-side.</p>
					<div class="review-grid">
						<div>
							<h3 class="section-title">Identity</h3>
							<dl class="dl dl--wide">
								<dt>Type</dt><dd>{statusLabel(type)}</dd>
								<dt>Name</dt><dd>{form.identity.name}</dd>
								{#if type === 'individual'}<dt>Date of birth</dt><dd>{formatDate(form.identity.dob, 'MMM d, y')}</dd>{/if}
								<dt>Country</dt><dd>{flag(form.identity.country)} {countryName(form.identity.country)}</dd>
								<dt>Email</dt><dd>{form.identity.email}</dd>
								<dt>Phone</dt><dd>{form.identity.phone}</dd>
							</dl>
						</div>
						<div>
							<h3 class="section-title">Profile</h3>
							<dl class="dl dl--wide">
								<dt>Segment</dt><dd>{statusLabel(form.profile.segment)}</dd>
								<dt>Industry</dt><dd>{form.profile.industry}</dd>
								<dt>Expected volume</dt><dd>{money(form.profile.expectedMonthlyVolume)}/mo</dd>
								<dt>Declarations</dt><dd>{declarations(form).join(' · ') || 'None'}</dd>
								<dt>Account</dt><dd>{statusLabel(form.documents.accountType)} ({form.documents.currency})</dd>
							</dl>
						</div>
					</div>
				</section>
			{/if}

			<div class="form-actions">
				{#if step > 0}<button type="button" class="btn btn--ghost" onclick={back}><Icon name="chevron-left" size={16} /> Back</button>{/if}
				{#if step === 0}<a class="btn btn--ghost" href="/customers">Cancel</a>{/if}
				<button type="submit" class="btn btn--primary" disabled={submitting}>
					{#if step < 3}Continue <Icon name="chevron-right" size={16} />{/if}
					{#if step === 3}<Icon name="shield-check" size={16} /> {submitting ? 'Screening & onboarding…' : 'Screen & onboard'}{/if}
				</button>
			</div>
		</form>

		<aside class="detail-grid__side">
			<section class="card card--sticky">
				<header class="card__header"><div><h2>Preliminary risk</h2><p class="muted">Updates as you fill the form</p></div></header>
				<div class="risk-summary">
					<RiskScore score={risk.score} level={risk.level} size={72} />
					<div>
						<strong class="risk-summary__level">{statusLabel(risk.level)}</strong>
						<p class="muted small">{risk.level === 'high' || risk.level === 'critical' ? 'Enhanced due diligence will be required.' : 'Standard due diligence.'}</p>
					</div>
				</div>
				<ul class="factor-list">
					{#each risk.factors as f (f.key)}
						<li>
							<span>{f.label}</span>
							<div class="factor-bar">
								<div class="bar-list__track"><div class="bar-list__fill" style:width="{f.score > 100 ? 100 : f.score}%" style:background={barColor(f.score)}></div></div>
							</div>
						</li>
					{/each}
				</ul>
			</section>
		</aside>
	</div>
{:else}
	<section class="card result-card">
		<div class="result-card__icon result-card__icon--{result.decision}">
			<Icon name={result.decision === 'approved' ? 'check' : result.decision === 'blocked' ? 'lock' : 'alert'} size={30} />
		</div>
		<h2>{result.decision === 'approved' ? 'Customer onboarded' : result.decision === 'blocked' ? 'Onboarding blocked' : 'Enhanced due diligence required'}</h2>
		<p class="muted">
			{#if result.decision === 'approved'}{result.customer.name} ({result.customer.id}) passed screening and an account has been opened.{/if}
			{#if result.decision === 'edd_required'}{result.customer.name} is rated {result.customer.riskLevel} risk. The account is open but KYC remains pending until EDD is approved.{/if}
			{#if result.decision === 'blocked'}{result.customer.name} returned a strong sanctions match. No account was opened; refer to the sanctions team.{/if}
		</p>
		<div class="kv-grid kv-grid--3">
			<div><span>Risk score</span><strong>{result.customer.riskScore}</strong></div>
			<div><span>Rating</span><Badge value={result.customer.riskLevel} /></div>
			<div><span>Watchlist matches</span><strong>{result.screening.length}</strong></div>
		</div>
		{#if result.screening.length}
			<ul class="list mt">
				{#each result.screening.slice(0, 5) as h, i (i)}
					<li>
						<div class="list__item">
							<span class="hit__score {hitClass(h.score)}">{h.score}</span>
							<span class="list__main"><strong>{h.entry.name}</strong><span class="muted">{h.entry.source} · {h.entry.program}</span></span>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
		<div class="form-actions mt">
			<button class="btn btn--secondary" onclick={startOver}><Icon name="user-plus" size={16} /> Onboard another</button>
			<button class="btn btn--primary" onclick={view}>View customer profile <Icon name="chevron-right" size={16} /></button>
		</div>
	</section>
{/if}
