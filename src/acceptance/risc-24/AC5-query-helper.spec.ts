// RISC-24 AC5: the query helper keeps the old rules (core/services/http-params.ts, toParams): it leaves
// out empty, null and missing values, joins lists with commas, and writes other values as text. The new
// helper returns the query as a string ('' or '?k=v&...'), read back here with URLSearchParams.
import { beforeAll, describe, expect, it } from 'vitest';
import { HTTP_PARAMS_PATH, load, need, type HttpParamsModule } from './modules';

describe('AC5 the query helper keeps the old rules', () => {
	let toQuery: HttpParamsModule['toQuery'];

	beforeAll(async () => {
		const mod = await load<HttpParamsModule>(HTTP_PARAMS_PATH);
		toQuery = need(mod.toQuery, 'toQuery');
	});

	function read(query: string): [string, string][] {
		expect(query === '' || query.startsWith('?')).toBe(true);
		return [...new URLSearchParams(query.slice(1)).entries()];
	}

	it('AC5 no values give no query at all', () => {
		expect(toQuery({})).toBe('');
	});

	it('AC5 empty, null and missing values are left out', () => {
		expect(toQuery({ a: '', b: null, c: undefined })).toBe('');
		expect(read(toQuery({ a: '', b: null, c: undefined, d: 'x' }))).toEqual([['d', 'x']]);
	});

	it('AC5 lists are joined with commas', () => {
		expect(read(toQuery({ status: ['new', 'in_review', 'escalated'] }))).toEqual([['status', 'new,in_review,escalated']]);
		expect(read(toQuery({ one: ['only'] }))).toEqual([['one', 'only']]);
	});

	it('AC5 other values are written as text, zero and false included', () => {
		expect(read(toQuery({ page: 2, size: 0, mine: true, archived: false }))).toEqual([
			['page', '2'],
			['size', '0'],
			['mine', 'true'],
			['archived', 'false']
		]);
	});

	it('AC5 values keep their order and come back exactly, signs and spaces included', () => {
		expect(read(toQuery({ q: 'a b&c=d?e/f', sort: 'name', dir: 'asc' }))).toEqual([
			['q', 'a b&c=d?e/f'],
			['sort', 'name'],
			['dir', 'asc']
		]);
	});
});
