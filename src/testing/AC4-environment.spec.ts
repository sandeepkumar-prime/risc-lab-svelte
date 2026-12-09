// RISC-8 AC4: runs only in the reference-utc14 project, and proves that project's browser
// really has the time zone Pacific/Kiritimati (UTC+14) and the locale ar-EG, so the core
// specs that pass beside it passed under that environment.
describe('AC4 environment of the reference-utc14 run', () => {
	it('AC4 the time zone is Pacific/Kiritimati, UTC+14', () => {
		expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('Pacific/Kiritimati');
		expect(new Date(Date.UTC(2026, 0, 1)).getTimezoneOffset()).toBe(-14 * 60);
	});

	it('AC4 the locale is ar-EG, with non-Latin digits by default', () => {
		expect(navigator.language).toBe('ar-EG');
		expect((1234).toLocaleString()).not.toBe('1,234');
	});
});
