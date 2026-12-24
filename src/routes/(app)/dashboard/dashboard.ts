// The old DashboardComponent's rules (risc-lab cba2465, features/dashboard/dashboard.component.ts), kept pure so
// they test without a browser (RISC-55, Plan).

/** The old buildGreeting: the part of the day from the local hour, then the first word of the user's name. */
export function greeting(hour: number, name: string | undefined): string {
	const first = name?.split(' ')[0] ?? '';
	return `${hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, ${first}`;
}

/** The old riskColors: low, medium, high, critical. */
export const RISK_COLORS = ['#10b981', '#f59e0b', '#f97316', '#ef4444'];

/** The old "Active cases" tone: red while any case is past its due date. */
export const casesTone = (overdue: number): 'red' | 'violet' => (overdue ? 'red' : 'violet');
