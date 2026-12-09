import { describe, expect, it } from 'vitest';
import * as layout from './+layout';

describe('root layout', () => {
	it('AC4 turns server rendering off, so the app is a single-page app', () => {
		expect(layout.ssr).toBe(false);
	});
});
