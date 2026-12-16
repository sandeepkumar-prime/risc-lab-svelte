// Input sets for the chart side-by-side: the shapes the old pages pass (dashboard, customer detail) and edge cases.
const days = (n, f) => Array.from({ length: n }, (_, i) => ({ label: `Dec ${i + 1}`, value: f(i) }));

export const scenarios = {
  line: {
    'dashboard 30 days, unit alerts': { data: days(30, (i) => (i * 7) % 13 + (i % 5)), unit: 'alerts' },
    '14 days': { data: days(14, (i) => [3, 8, 2, 0, 11, 5, 7, 9, 4, 6, 12, 1, 0, 10][i]) },
    '7 days, label every point': { data: days(7, (i) => i * 10) },
    '8 days, label every second': { data: days(8, (i) => 100 - i) },
    'one point': { data: days(1, () => 5) },
    'empty': { data: [] },
    'all zeros': { data: days(5, () => 0) },
    'large values (nice max 2000)': { data: days(10, (i) => 1234 + i * 37) },
    'fractional and negative': { data: [{ label: 'a', value: 0.4 }, { label: 'b', value: -3 }, { label: 'c', value: 2.6 }] },
    'nice max exact power of ten': { data: days(3, (i) => [10, 100, 1000][i]) },
    'height, colour and unit set': { data: days(6, (i) => i + 1), height: 160, color: '#10b981', unit: 'cases' },
  },
  bar: {
    'customer activity, two series, money': { labels: ['Sep', 'Oct', 'Nov', 'Dec'], money: true, series: [
      { name: 'Inflow', color: '#10b981', values: [125400, 98012, 0, 240333] },
      { name: 'Outflow', color: '#6366f1', values: [88000, 132500, 5400, 199999] }] },
    'one series, no legend': { labels: ['A', 'B', 'C'], series: [{ name: 'Only', color: '#4f46e5', values: [3, 7, 5] }] },
    'three series': { labels: ['Q1', 'Q2'], series: [
      { name: 'x', color: '#111111', values: [1, 2] }, { name: 'y', color: '#222222', values: [3, 4] }, { name: 'z', color: '#333333', values: [5, 6] }] },
    'many labels (narrow groups)': { labels: Array.from({ length: 24 }, (_, i) => `h${i}`), series: [{ name: 'n', color: '#4f46e5', values: Array.from({ length: 24 }, (_, i) => i * i) }] },
    'missing values in a series': { labels: ['a', 'b', 'c'], series: [{ name: 's', color: '#4f46e5', values: [4] }] },
    'all zeros': { labels: ['a', 'b'], series: [{ name: 's', color: '#4f46e5', values: [0, 0] }] },
    'empty': { labels: [], series: [] },
    'money rounding': { labels: ['a'], money: true, series: [{ name: 's', color: '#4f46e5', values: [1234.5] }] },
    'height set': { labels: ['a', 'b'], height: 120, series: [{ name: 's', color: '#4f46e5', values: [9, 18] }] },
  },
  donut: {
    'dashboard risk distribution': { data: [{ label: 'low', value: 99 }, { label: 'medium', value: 28 }, { label: 'high', value: 6 }, { label: 'critical', value: 7 }],
      colors: ['#10b981', '#f59e0b', '#f97316', '#ef4444'], caption: 'customers' },
    'default colours, ten parts (colours wrap)': { data: Array.from({ length: 10 }, (_, i) => ({ label: `part_${i}`, value: i + 1 })) },
    'zero total': { data: [{ label: 'a', value: 0 }, { label: 'b', value: 0 }] },
    'empty': { data: [] },
    'one part': { data: [{ label: 'sar', value: 3 }] },
    'labels the status pipe rewrites': { data: [{ label: 'pending_review', value: 12 }, { label: 'kyc', value: 1 }, { label: 'Investigating', value: 6 }] },
    'size and caption set': { data: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }], size: 90, caption: 'alerts' },
  },
  barList: {
    'dashboard alerts by scenario': { data: [{ label: 'Structuring', value: 31 }, { label: 'Velocity spike', value: 22 }, { label: 'High-risk country', value: 17 }, { label: 'Large cash', value: 9 }] },
    'dashboard cases by status': { data: [{ label: 'Pending review', value: 12 }, { label: 'Investigating', value: 6 }, { label: 'Escalated', value: 7 }, { label: 'Closed', value: 12 }] },
    'customer channel mix, money': { money: true, data: [{ label: 'wire', value: 1534000 }, { label: 'ach', value: 220400 }, { label: 'card', value: 999 }, { label: 'cash', value: 0 }] },
    'nine rows (colours wrap)': { data: Array.from({ length: 9 }, (_, i) => ({ label: `row_${i}`, value: 9 - i })) },
    'all zeros': { data: [{ label: 'a', value: 0 }, { label: 'b', value: 0 }] },
    'negative values': { data: [{ label: 'a', value: -5 }, { label: 'b', value: 10 }] },
    'empty': { data: [] },
    'colours set': { colors: ['#000000', '#ffffff'], data: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }, { label: 'c', value: 3 }] },
  },
};
