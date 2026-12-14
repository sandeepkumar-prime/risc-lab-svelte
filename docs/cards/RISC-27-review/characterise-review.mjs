// RISC-27, the blind review's two findings: inputs the first record (RISC-14-sbs, RISC-27-sbs) did not hold.
// 1. statusLabel: every entry of every label table of the old app (workflow.ts), under each kind and the default,
//    so each table is exercised where its label differs from the fallback (closed_fp, sar_filed, high_risk_geo...).
// 2. The bar list: input sets whose largest value lies between 0 and 1, so Math.max(0, ...) is told from Math.max(1, ...).
// Usage, from the repository root after npm ci:
//   node docs/cards/RISC-27-sbs/build-ref.mjs <path to risc-lab>; node docs/cards/RISC-27-review/characterise-review.mjs
// It runs the old pipe and the old BarListComponent (Angular stubbed) and writes golden-review.json beside it.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = dirname(new URL(import.meta.url).pathname);
const out = join(root, '../RISC-27-sbs/out');
const w = await import(join(out, 'core/utils/workflow.mjs'));
const p = await import(join(out, 'shared/pipes/pipes.mjs'));
const c = await import(join(out, 'shared/components/charts.components.mjs'));
const pipe = new p.StatusLabelPipe();
const money = (v) => new p.MoneyPipe().transform(v, 'USD', true);

const tables = { alert: w.ALERT_STATUS_LABEL, case: w.CASE_STATUS_LABEL, sar: w.SAR_STATUS_LABEL, role: w.ROLE_LABEL, scenario: w.SCENARIO_LABEL };
const keys = [...new Set(Object.values(tables).flatMap((t) => Object.keys(t)))].sort();
const statusLabel = [];
for (const key of keys) {
	statusLabel.push({ args: [key], out: pipe.transform(key) });
	for (const kind of ['alert', 'case', 'sar', 'role', 'scenario', 'plain']) statusLabel.push({ args: [key, kind], out: pipe.transform(key, kind) });
}

const barListSets = {
	'largest value under one': { data: [{ label: 'structuring', value: 0.5 }, { label: 'velocity', value: 0.25 }, { label: 'large_cash', value: 0 }] },
	'largest value under one, money': { money: true, data: [{ label: 'wire', value: 0.8 }, { label: 'cash', value: 0.2 }] },
	'one value under one': { data: [{ label: 'only', value: 0.04 }] }
};
const barList = {};
for (const [name, inputs] of Object.entries(barListSets)) {
	const o = new c.BarListComponent();
	Object.assign(o, inputs);
	o.ngOnChanges();
	barList[name] = {
		inputs,
		rows: o.data.map((d, i) => {
			const label = pipe.transform(d.label);
			const value = o.money ? money(d.value) : String(d.value);
			return { label, value, rowText: label + value, width: `${o.max ? (d.value / o.max) * 100 : 0}%`, background: o.colors[i % o.colors.length] };
		})
	};
}

writeFileSync(join(root, 'golden-review.json'), JSON.stringify({ statusLabel, barList }, null, 1) + '\n');
console.log(`statusLabel ${statusLabel.length} inputs over ${keys.length} table keys; barList ${Object.keys(barList).length} sets`);
