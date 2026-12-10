// RISC-19 AC3: the fixture the component tests are written from is the old ui.components.ts, byte for byte, and
// the defaults the tests expect are the old inputs' defaults, read from it.
import { describe, expect, it } from 'vitest';
import { gitBlobHash, UI_BLOB, uiSource } from '../../test-helpers/ui';

// [old class, old input, its default as written in the old source]
const DEFAULTS: [string, string, string][] = [
	['PageHeaderComponent', 'title', "''"],
	['PageHeaderComponent', 'subtitle', "''"],
	['PageHeaderComponent', 'crumbs', '[]'],
	['StatCardComponent', 'label', "''"],
	['StatCardComponent', 'value', "''"],
	['StatCardComponent', 'hint', "''"],
	['StatCardComponent', 'icon', "'activity'"],
	['StatCardComponent', 'tone', "'blue'"],
	['StatCardComponent', 'link', 'null'],
	['StatCardComponent', 'queryParams', 'null'],
	['RiskScoreComponent', 'score', '0'],
	['RiskScoreComponent', 'level', "'low'"],
	['RiskScoreComponent', 'size', '44'],
	['AvatarComponent', 'name', "''"],
	['AvatarComponent', 'size', '28'],
	['PaginationComponent', 'page', '1'],
	['PaginationComponent', 'pageSize', '20'],
	['PaginationComponent', 'total', '0'],
	['PaginationComponent', 'sizes', '[10, 20, 50, 100]'],
	['SortHeaderComponent', 'key', "''"],
	['SortHeaderComponent', 'state', "{ sort: '', dir: 'desc' }"],
	['EmptyStateComponent', 'title', "'Nothing here yet'"],
	['EmptyStateComponent', 'message', "''"],
	['EmptyStateComponent', 'icon', "'search'"],
	['ErrorStateComponent', 'title', "'Could not load data'"],
	['ErrorStateComponent', 'message', "''"],
	['SkeletonComponent', 'rows', '5'],
	['SkeletonComponent', 'height', '38'],
	['TabsComponent', 'tabs', '[]'],
	['TabsComponent', 'active', "''"],
	['ModalComponent', 'open', 'false'],
	['ModalComponent', 'title', "''"],
	['ModalComponent', 'size', "'md'"]
];

function classBody(name: string): string {
	const start = uiSource.indexOf(`export class ${name} `);
	const next = uiSource.indexOf('\n@Component', start);
	return start < 0 ? '' : uiSource.slice(start, next < 0 ? undefined : next);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('the old ui.components.ts', () => {
	it('AC3 the fixture is the old ui.components.ts, byte for byte', async () => {
		expect(await gitBlobHash(uiSource)).toBe(UI_BLOB);
	});

	it('AC3 the defaults the component tests expect are the old inputs\' defaults', () => {
		const missing = DEFAULTS.filter(([cls, input, value]) => {
			const re = new RegExp(`@Input\\([^)]*\\) ${input}(: [^=]+)? = ${escape(value)};`);
			return !re.test(classBody(cls));
		});
		expect(missing).toEqual([]);
	});
});
