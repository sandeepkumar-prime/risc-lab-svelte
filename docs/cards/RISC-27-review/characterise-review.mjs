// RISC-27, the blind review's two findings: inputs the first record (RISC-14-sbs, RISC-27-sbs) did not hold.
// 1. statusLabel: every entry of every label table of the old app (workflow.ts), under each kind and the default,
//    so each table is exercised where its label differs from the fallback (closed_fp, sar_filed, high_risk_geo...).
// 2. The bar list: input sets whose largest value lies between 0 and 1, so Math.max(0, ...) is told from Math.max(1, ...).
// 3. The line and bar charts (the second blind review): input sets whose every value lies between 0 and 1, so the
//    axis floor of 1 in Math.max(..., 1) and Math.max(1, ...) is told from a floor of 0. Recorded as characterise-ref.mjs
//    records line and bar (the same attributes, as strings), hover positions included for the line chart.
// Usage, from the repository root after npm ci:
//   node docs/cards/RISC-27-sbs/build-ref.mjs <path to risc-lab>; node docs/cards/RISC-27-review/characterise-review.mjs
// It runs the old pipe, the old BarListComponent, LineChartComponent and BarChartComponent (Angular stubbed) and writes golden-review.json beside it.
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

// The line and bar charts, recorded as characterise-ref.mjs records them.
const s = (v) => String(v);
function make(C, inputs) {
	const o = new C();
	Object.assign(o, inputs);
	o.ngOnChanges();
	return o;
}
function lineRecord(inputs) {
	const o = make(c.LineChartComponent, inputs);
	const at = (i) => ({ cursorX: s(o.x(i)), dotCx: s(o.x(i)), dotCy: s(o.y(o.data[i].value)), tooltipLeft: `${(o.x(i) / o.W) * 100}%`, tooltipValue: s(o.data[i].value), tooltipLabel: o.data[i].label, tooltipText: `${o.data[i].value} ${o.unit}${o.data[i].label}` });
	const hover = {};
	for (const clientX of [0, 28, 100, 300, 599, 600]) {
		if (!o.data.length) break;
		o.onMove({ clientX, currentTarget: { getBoundingClientRect: () => ({ left: 0, width: 600 }) } });
		hover[clientX] = { index: o.hover, ...at(o.hover) };
	}
	return {
		inputs,
		viewBox: `0 0 ${o.W} ${o.H}`, height: `${o.height}px`, color: o.color, unit: o.unit,
		grid: o.ticks.map((t) => ({ x1: s(o.P), x2: s(o.W - 4), y1: s(o.y(t)), y2: s(o.y(t)) })),
		area: o.area, line: o.line,
		ticks: o.ticks.map((t) => ({ y: s(o.y(t) + 4), text: s(t) })),
		labels: o.data.flatMap((d, i) => (i % o.labelEvery === 0 ? [{ x: s(o.x(i)), y: s(o.H - 4), text: d.label }] : [])),
		hover
	};
}
function barRecord(inputs) {
	const o = make(c.BarChartComponent, inputs);
	return {
		inputs,
		viewBox: `0 0 ${o.W} ${o.H}`, height: `${o.height}px`,
		legend: o.series.length > 1 ? o.series.map((x) => ({ color: x.color, name: x.name, text: x.name })) : null,
		grid: [0, 0.5, 1].map((t) => ({ x1: '0', x2: s(o.W), y1: s(8 + (1 - t) * (o.H - 30)), y2: s(8 + (1 - t) * (o.H - 30)) })),
		groups: o.labels.map((label, i) => ({
			bars: o.series.map((x, j) => ({ x: s(o.barX(i, j)), y: s(o.barY(x.values[i])), width: s(o.barW), height: s(o.H - 22 - o.barY(x.values[i])), fill: x.color, title: `${x.name} · ${label}: ${o.format(x.values[i])}` })),
			label: { x: s(o.groupX(i) + o.groupW / 2), y: s(o.H - 4), text: label }
		}))
	};
}
const lineSets = {
	'every value under one': { data: [{ label: 'Dec 1', value: 0.2 }, { label: 'Dec 2', value: 0.5 }, { label: 'Dec 3', value: 0.9 }, { label: 'Dec 4', value: 0.35 }], unit: 'ratio' },
	'one value under one': { data: [{ label: 'Dec 1', value: 0.04 }] }
};
const barSets = {
	'every value under one': { labels: ['a', 'b', 'c'], series: [{ name: 's', color: '#4f46e5', values: [0.3, 0.6, 0.15] }] },
	'two series under one': { labels: ['Q1', 'Q2'], series: [{ name: 'x', color: '#10b981', values: [0.4, 0.8] }, { name: 'y', color: '#6366f1', values: [0.25, 0.5] }] }
};
const line = Object.fromEntries(Object.entries(lineSets).map(([n, i]) => [n, lineRecord(i)]));
const bar = Object.fromEntries(Object.entries(barSets).map(([n, i]) => [n, barRecord(i)]));

writeFileSync(join(root, 'golden-review.json'), JSON.stringify({ statusLabel, barList, line, bar }, null, 1) + '\n');
console.log(`statusLabel ${statusLabel.length} inputs over ${keys.length} table keys; barList ${Object.keys(barList).length} sets; line ${Object.keys(line).length}; bar ${Object.keys(bar).length}`);
