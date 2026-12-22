<script lang="ts">
	// The old user management page (risc-lab cba2465, features/admin/user-management.component.ts), RISC-61: who has
	// which role and who may sign in, with the permission matrix. The texts are in user-management.ts.
	import { onMount } from 'svelte';
	import Avatar from '../../../lib/components/Avatar.svelte';
	import Badge from '../../../lib/components/Badge.svelte';
	import ErrorState from '../../../lib/components/ErrorState.svelte';
	import Icon from '../../../lib/components/Icon.svelte';
	import Skeleton from '../../../lib/components/Skeleton.svelte';
	import { errorMessage } from '../../../lib/core/http/api';
	import type { Role, User } from '../../../lib/core/models';
	import { admin } from '../../../lib/core/services/admin';
	import { auth } from '../../../lib/core/services/auth.svelte';
	import { confirm } from '../../../lib/core/services/confirm.svelte';
	import { toast } from '../../../lib/core/services/toast.svelte';
	import { ROLE_LABEL } from '../../../lib/core/reference';
	import { relativeTime } from '../../../lib/format';
	import { PERMISSIONS, READ_ONLY_BANNER, ROLES, ROLE_SHORT, activeMessage, deactivatePrompt, roleMessage } from './user-management';

	// Raw, and the rows are keyed by the object: a save brings a new object and rebuilds its row; a failed save changes
	// nothing, so the control keeps showing the value that was not saved. Both as the old page (RISC-Q125, item 2).
	let users = $state.raw<User[] | null>(null);
	let error = $state('');
	let busyId = $state('');

	const isAdmin = $derived(auth.hasRole('admin'));
	const me = $derived(auth.user?.id);

	onMount(load);

	function load(): void {
		error = '';
		admin.users().then(
			(list) => (users = list),
			(err: unknown) => (error = errorMessage(err))
		);
	}

	function changeRole(user: User, role: Role): void {
		apply(user, { role }, roleMessage(user, role));
	}

	async function toggleActive(user: User, input: HTMLInputElement): Promise<void> {
		const active = input.checked;
		if (!active && !(await confirm.ask(deactivatePrompt(user))).confirmed) {
			input.checked = true;
			return;
		}
		apply(user, { active }, activeMessage(user, active));
	}

	function apply(user: User, patch: Partial<Pick<User, 'role' | 'active'>>, message: string): void {
		busyId = user.id;
		admin.updateUser(user.id, patch).then(
			(saved) => {
				users = users!.map((u) => (u.id === saved.id ? saved : u));
				busyId = '';
				toast.success('User updated', message);
			},
			// The request layer has shown the error.
			() => (busyId = '')
		);
	}
</script>

<svelte:head>
	<title>Administration · RiskGuard</title>
</svelte:head>

{#if !isAdmin}
	<div class="banner banner--info"><Icon name="lock" size={16} /> {READ_ONLY_BANNER}</div>
{/if}
<div class="grid grid--2-1">
	<section class="card card--flush">
		{#if error}<ErrorState message={error} onretry={load} />{/if}
		{#if !users && !error}<Skeleton rows={8} class="pad" />{/if}
		{#if users}
			<div class="table-wrap">
				<table class="table">
					<thead><tr><th>User</th><th>Role</th><th class="hide-sm">Team</th><th class="hide-md">Last sign-in</th><th>Active</th></tr></thead>
					<tbody>
						{#each users as u (u)}
							<tr class:is-muted={!u.active}>
								<td>
									<div class="cell-entity">
										<Avatar name={u.name} size={32} />
										<div>
											<!-- No space before the chip: Angular dropped the old template's. -->
											<strong>{u.name}</strong>{#if u.id === me}<span class="chip chip--sm">You</span>{/if}
											<div class="muted small">{u.email}</div>
										</div>
									</div>
								</td>
								<td>
									{#if isAdmin}
										<select
											class="input input--sm"
											value={u.role}
											onchange={(e) => changeRole(u, e.currentTarget.value as Role)}
											disabled={u.id === me || busyId === u.id}
											aria-label="Role for {u.name}"
										>
											{#each ROLES as r (r)}<option value={r}>{ROLE_LABEL[r]}</option>{/each}
										</select>
									{:else}
										<Badge value={u.role} kind="role" dot={false} />
									{/if}
								</td>
								<td class="hide-sm">{u.team}</td>
								<td class="hide-md">{relativeTime(u.lastLogin)}</td>
								<td>
									<label class="switch" class:is-disabled={!isAdmin || u.id === me}>
										<input
											type="checkbox"
											checked={u.active}
											disabled={!isAdmin || u.id === me || busyId === u.id}
											onchange={(e) => toggleActive(u, e.currentTarget)}
											aria-label="Active {u.name}"
										/>
										<span class="switch__track"></span>
									</label>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>

	<section class="card">
		<h2 class="card__title">Permission matrix</h2>
		<div class="table-wrap">
			<table class="table table--compact matrix">
				<thead>
					<tr>
						<th>Capability</th>
						{#each ROLES as r (r)}<th class="center" title={ROLE_LABEL[r]}>{ROLE_SHORT[r]}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each PERMISSIONS as p (p.label)}
						<tr>
							<td>{p.label}</td>
							{#each ROLES as r (r)}
								<td class="center">{#if p.roles.includes(r)}<Icon name="check" size={14} class="text-success" />{/if}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="muted small">
			AN = Analyst · IN = Investigator · CO = Compliance officer · AD = Admin. Enforced by route guards, the <code>*appHasRole</code> directive and the API.
		</p>
	</section>
</div>
