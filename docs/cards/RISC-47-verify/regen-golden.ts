// Tess's own regeneration of the case-detail rules from the reference (risc-lab cba2465), written from the old
// component's getters, compared field by field with the committed golden file.
import { buildSeed } from '../ref/src/app/core/mock/seed';
import { CASE_TRANSITIONS, canTransition } from '../ref/src/app/core/utils/workflow';
import { readFileSync, writeFileSync } from 'node:fs';

const NOW = Date.UTC(2026, 11, 9, 12, 0, 0);
const s = buildSeed(NOW);
const FLOW = ['open', 'investigating', 'pending_review', 'escalated', 'sar_filed'];
const roles = ['analyst', 'investigator', 'compliance_officer', 'admin'];

const cases = s.cases.map((c: any) => {
  // GET /api/cases/:id: transactions in state order filtered by the case's ids
  const transactions = s.transactions.filter((t: any) => c.transactionIds.includes(t.id));
  const msgs = c.timeline.map((e: any) => e.message.toLowerCase());
  let best = 0;
  FLOW.forEach((st, i) => msgs.some((m: string) => m.includes(st.replace('_', ' '))) && (best = Math.max(best, i)));
  const reached = FLOW[best];
  const stepIndex = c.status === 'closed' ? FLOW.indexOf(reached) + 1 : FLOW.indexOf(c.status);
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'transactions', label: 'Transactions', count: transactions.length },
    { id: 'notes', label: 'Notes', count: c.notes.length },
    { id: 'documents', label: 'Evidence', count: c.documents.length },
    { id: 'timeline', label: 'Timeline', count: c.timeline.length }
  ];
  const m = new Map<string, any>();
  for (const t of transactions) {
    const k = `${t.counterparty}|${t.counterpartyCountry}`;
    const e = m.get(k) ?? { name: t.counterparty, country: t.counterpartyCountry, count: 0, amount: 0 };
    e.count++; e.amount += t.amount; m.set(k, e);
  }
  const counterparties = [...m.values()].sort((a, b) => b.amount - a.amount);
  const transitions: any = { none: [] };
  for (const r of roles) transitions[r] = (CASE_TRANSITIONS as any)[c.status].map((t: any) => ({ ...t, allowed: canTransition(t, r as any) }));
  return { id: c.id, status: c.status, reached, stepIndex, tabs, counterparties, isActive: c.status !== 'closed', transitions };
});
const investigators = s.users.filter((x: any) => x.active && x.role !== 'analyst' && x.role !== 'admin').map((u: any) => u.id);

const golden = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const diffs: string[] = [];
const eq = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);
if (!eq(golden.cases.map((c: any) => c.id), cases.map((c: any) => c.id))) diffs.push('case ids or order differ');
for (const mine of cases) {
  const g = golden.cases.find((x: any) => x.id === mine.id);
  if (!g) { diffs.push(mine.id + ' missing'); continue; }
  if (g.input.status !== mine.status) diffs.push(mine.id + ' status');
  for (const k of ['reached', 'stepIndex', 'tabs', 'counterparties', 'isActive'])
    if (!eq(JSON.parse(JSON.stringify((mine as any)[k])), g[k])) diffs.push(`${mine.id} ${k}`);
  if (!eq(Object.keys(g.transitions).sort(), Object.keys(mine.transitions).sort())) diffs.push(`${mine.id} transition roles`);
  for (const r of [...roles, 'none'])
    if (!eq(JSON.parse(JSON.stringify(mine.transitions[r])), g.transitions[r])) diffs.push(`${mine.id} transitions ${r}`);
}
if (!eq(golden.investigators, investigators)) diffs.push('investigators');
if (!eq(golden.roles, roles)) diffs.push('roles');
writeFileSync(process.argv[3], JSON.stringify({ cases, investigators }, null, 1));
console.log(JSON.stringify({ cases: cases.length, diffs, statuses: [...new Set(cases.map((c: any) => c.status))], closedCases: cases.filter((c: any) => c.status === 'closed').length }));
