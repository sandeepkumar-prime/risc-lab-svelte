// Side-by-side record of the reference's four chart components (risc-lab src/app/shared/components/charts.components.ts).
// Usage: node docs/cards/RISC-27-sbs/build-ref.mjs <risc-lab>; node docs/cards/RISC-27-sbs/characterise-ref.mjs
// Writes golden-ref.json: for each input set, what the old template draws, attribute by attribute, as strings
// (the way Angular writes a bound number into an attribute). A new component, rendered with the same inputs,
// must give the same strings when read back from its DOM (Build's comparison).
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { scenarios } from './scenarios.mjs';

const root = dirname(new URL(import.meta.url).pathname);
const c = await import(join(root, 'out/shared/components/charts.components.mjs'));
const p = await import(join(root, 'out/shared/pipes/pipes.mjs'));
const statusLabel = (v) => new p.StatusLabelPipe().transform(v);
const money = (v) => new p.MoneyPipe().transform(v, 'USD', true);
const s = (v) => String(v);

function make(C, inputs) {
  const o = new C();
  Object.assign(o, inputs);
  o.ngOnChanges();
  return o;
}

function line(inputs) {
  const o = make(c.LineChartComponent, inputs);
  const at = (i) => ({ cursorX: s(o.x(i)), dotCx: s(o.x(i)), dotCy: s(o.y(o.data[i].value)), tooltipLeft: `${(o.x(i) / o.W) * 100}%`, tooltipValue: s(o.data[i].value), tooltipLabel: o.data[i].label,
    // The tooltip's whole text: Angular keeps ' {{ unit }}' (one leading space) and there is no text around <br>.
    tooltipText: `${o.data[i].value} ${o.unit}${o.data[i].label}` });
  const hover = {};
  for (const clientX of [0, 28, 100, 300, 599, 600]) {
    if (!o.data.length) break;
    o.onMove({ clientX, currentTarget: { getBoundingClientRect: () => ({ left: 0, width: 600 }) } });
    hover[clientX] = { index: o.hover, ...(o.data[o.hover] ? at(o.hover) : { note: 'no datum' }) };
  }
  return {
    viewBox: `0 0 ${o.W} ${o.H}`, height: `${o.height}px`, color: o.color, unit: o.unit,
    grid: o.ticks.map((t) => ({ x1: s(o.P), x2: s(o.W - 4), y1: s(o.y(t)), y2: s(o.y(t)) })),
    area: o.area, line: o.line,
    ticks: o.ticks.map((t) => ({ y: s(o.y(t) + 4), text: s(t) })),
    labels: o.data.flatMap((d, i) => (i % o.labelEvery === 0 ? [{ x: s(o.x(i)), y: s(o.H - 4), text: d.label }] : [])),
    hover,
  };
}

function bar(inputs) {
  const o = make(c.BarChartComponent, inputs);
  return {
    viewBox: `0 0 ${o.W} ${o.H}`, height: `${o.height}px`,
    legend: o.series.length > 1 ? o.series.map((x) => ({ color: x.color, name: x.name, text: x.name })) : null,
    grid: [0, 0.5, 1].map((t) => ({ x1: '0', x2: s(o.W), y1: s(8 + (1 - t) * (o.H - 30)), y2: s(8 + (1 - t) * (o.H - 30)) })),
    groups: o.labels.map((label, i) => ({
      bars: o.series.map((x, j) => ({ x: s(o.barX(i, j)), y: s(o.barY(x.values[i])), width: s(o.barW), height: s(o.H - 22 - o.barY(x.values[i])), fill: x.color, title: `${x.name} · ${label}: ${o.format(x.values[i])}` })),
      label: { x: s(o.groupX(i) + o.groupW / 2), y: s(o.H - 4), text: label },
    })),
  };
}

function donut(inputs) {
  const o = make(c.DonutChartComponent, inputs);
  return {
    size: `${o.size}px`, total: s(o.total), caption: o.caption,
    segments: o.segments.map((x) => ({ stroke: x.color, dasharray: `${x.pct} ${100 - x.pct}`, dashoffset: s(x.offset), title: `${x.label}: ${x.value}` })),
    // The li's whole text: Angular drops whitespace-only text between the elements.
    legend: o.segments.map((x) => ({ color: x.color, label: statusLabel(x.label), value: s(x.value), text: statusLabel(x.label) + s(x.value) })),
  };
}

function barList(inputs) {
  const o = make(c.BarListComponent, inputs);
  return {
    // rowText: the .bar-list__row's whole text, with no space between label and value (Angular drops whitespace-only text).
    rows: o.data.map((d, i) => ({ label: statusLabel(d.label), value: o.money ? money(d.value) : s(d.value), rowText: statusLabel(d.label) + (o.money ? money(d.value) : s(d.value)), width: `${o.max ? (d.value / o.max) * 100 : 0}%`, background: o.colors[i % o.colors.length] })),
  };
}

const run = { line, bar, donut, barList };
const out = { CHART_COLORS: c.CHART_COLORS, defaults: {
  line: (({ height, color, unit }) => ({ height, color, unit }))(new c.LineChartComponent()),
  bar: (({ height, money: m }) => ({ height, money: m }))(new c.BarChartComponent()),
  donut: (({ size, caption, colors }) => ({ size, caption, colors }))(new c.DonutChartComponent()),
  barList: (({ money: m, colors }) => ({ money: m, colors }))(new c.BarListComponent()),
} };
let n = 0;
for (const [kind, sets] of Object.entries(scenarios)) {
  out[kind] = {};
  for (const [name, inputs] of Object.entries(sets)) {
    n++;
    try { out[kind][name] = run[kind](inputs); } catch (e) { out[kind][name] = `THROWS ${e?.constructor?.name}: ${e?.message}`; }
  }
}
writeFileSync(join(root, 'golden-ref.json'), JSON.stringify(out, null, 1));
console.log(`input sets: ${n}, written golden-ref.json`);
