// RISC-55 AC2: the greeting equals the old one (risc-lab cba2465, DashboardComponent.buildGreeting) at the hour
// edges and for a one-word, a two-word and no user's name. The old code reads only the hour of the local clock,
// so 11:59 is hour 11 and 12:00 hour 12; every hour of the day is compared too. Unit tests, in node.
import { beforeAll, describe, expect, it } from 'vitest';
import { RULES_PATH, load, oldGreeting, type RulesModule } from './modules';

let greeting: NonNullable<RulesModule['greeting']>;

beforeAll(async () => {
	const mod = await load<RulesModule>(RULES_PATH);
	if (typeof mod.greeting !== 'function') throw new Error('greeting is not exported yet (RISC-55 is not built yet)');
	greeting = mod.greeting;
});

describe('AC2 the greeting, as the old buildGreeting', () => {
	it('AC2 at the hour edges: 11:59 morning, 12:00 afternoon, 17:59 afternoon, 18:00 evening', () => {
		expect(greeting(11, 'Priya Sharma')).toBe('Good morning, Priya');
		expect(greeting(12, 'Priya Sharma')).toBe('Good afternoon, Priya');
		expect(greeting(17, 'Priya Sharma')).toBe('Good afternoon, Priya');
		expect(greeting(18, 'Priya Sharma')).toBe('Good evening, Priya');
	});

	it('AC2 at midnight and the last hour of the day', () => {
		expect(greeting(0, 'Priya Sharma')).toBe('Good morning, Priya');
		expect(greeting(23, 'Priya Sharma')).toBe('Good evening, Priya');
	});

	it('AC2 a one-word name is used whole, a two-word name gives its first word, no user gives an empty name', () => {
		expect(greeting(9, 'Arjun')).toBe('Good morning, Arjun');
		expect(greeting(9, 'Sarah Whitfield')).toBe('Good morning, Sarah');
		expect(greeting(9, undefined)).toBe('Good morning, ');
	});

	it.each(['Priya Sharma', 'Arjun', 'Mei Lin Wong', undefined])('AC2 every hour of the day matches the old code for the name %s', (name) => {
		for (let hour = 0; hour < 24; hour++) expect(greeting(hour, name), `hour ${hour}`).toBe(oldGreeting(hour, name));
	});
});
