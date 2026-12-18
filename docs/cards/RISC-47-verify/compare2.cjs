// node compare2.cjs ref.json new.json [strip]
// Normalises whitespace out of names and text (Angular and Svelte lay text nodes out differently).
// With "strip": drops the disabled flag of write controls and the write-only buttons, to separate Known difference 1.
const fs = require('fs');
const [fa, fb, mode] = process.argv.slice(2);
const [a, b] = [fa, fb].map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const W = (s) => (s ?? '').replace(/\s+/g, '');
const WRITE = /^(Startinvestigation|Close\(noaction\)|SubmitforQAreview|Returntoinvestigator|EscalateforSAR|Approveclosure|MarkSARfiled|ClosewithoutSAR|Closecase|Reopencase|Edit|Save|Cancel|Addnote|DraftSAR|Remove.*|Upload.*|Choosefile.*|Browse.*)$/;
const norm = (s) => {
  if (!s) return s;
  const o = { ...s };
  o.text = W(s.text);
  o.headings = s.headings.map(W);
  o.h1 = s.h1.map(W);
  o.tabs = s.tabs.map((t) => ({ ...t, name: W(t.name) }));
  o.links = s.links.map((l) => ({ ...l, name: W(l.name) }));
  o.buttons = s.buttons.map((x) => ({ ...x, name: W(x.name) }));
  o.selects = s.selects.map((x) => ({ ...x, label: W(x.label) }));
  if (mode === 'strip') {
    o.buttons = o.buttons.filter((x) => !WRITE.test(x.name)).map(({ disabled, ...r }) => r);
    o.selects = o.selects.map(({ disabled, ...r }) => r);
  }
  return o;
};
const groups = {};
const add = (k, ex) => { (groups[k] ??= { n: 0, ex: [] }).n++; if (groups[k].ex.length < 4) groups[k].ex.push(ex); };
let same = 0;
for (const key of Object.keys(a)) {
  const x = a[key], y = b[key];
  let diff = false;
  const cmp = (where, p, q) => {
    p = norm(p); q = norm(q);
    for (const f of ['title', 'h1', 'headings', 'tabs', 'buttons', 'links', 'selects', 'text', 'hscroll']) {
      if (JSON.stringify(p?.[f]) !== JSON.stringify(q?.[f])) { diff = true; add(`${where} ${f}`, { key, ref: p?.[f], new: q?.[f] }); }
    }
  };
  cmp('page', x.page, y.page);
  for (const t of new Set([...Object.keys(x.panels), ...Object.keys(y.panels)])) cmp('tab:' + t.replace(/\d+/g, '#'), x.panels[t], y.panels[t]);
  if (JSON.stringify(x.errors) !== JSON.stringify(y.errors)) { diff = true; add('errors', { key, ref: x.errors, new: y.errors }); }
  if (!diff) same++;
}
console.log(JSON.stringify({ pages: Object.keys(a).length, same, groups }, null, 1));
