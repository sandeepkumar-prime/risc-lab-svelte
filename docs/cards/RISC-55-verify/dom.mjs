import fs from 'node:fs';
const V = '/mnt/d/Projects/risc-lab-migration-programme/.prime/tmp/RISC-55/verifier-1/out/';
// Removed: attributes on component host elements <app-*>, <router-outlet>, the <app-dashboard> host, routerlink, white space next to a tag.
const clean = (s) => {
  s = s.replace(/\n<router-outlet[^>]*><\/>/g, '').replace(/\n<(app-[a-z-]+)[^>]*>/g, '\n<$1>').replace(/ routerlink="[^"]*"/g, '');
  s = s.replace(/\n<app-dashboard>([\s\S]*)<\/>(\s*<\/>)$/, '$1$2');
  return s.replace(/\s*\n\s*</g, '<').replace(/>\s+/g, '>').replace(/\s+</g, '<').replace(/></g, '>\n<');
};
const show = (name, a, b) => {
  const x = clean(a).split('\n'), y = clean(b).split('\n');
  const i = x.findIndex((l, i) => l !== y[i]);
  if (i < 0 && x.length === y.length) return false;
  console.log('DIFF', name, 'line', i, '\n  old', x.slice(i, i + 4).join(' | ').slice(0, 400), '\n  new', y.slice(i, i + 4).join(' | ').slice(0, 400));
  return true;
};
const r = JSON.parse(fs.readFileSync(V + (process.argv[2] ?? 'sweep') + '.json'));
let n = 0, d = 0, png = 0, text = 0;
for (const [k, v] of Object.entries(r)) { n++; png += v.old.png === v.new.png; text += v.old.text === v.new.text; if (show(k, v.old.dom, v.new.dom)) d++; }
console.log('inputs', n, 'dom differs', d, 'text equal', text, 'png bytes equal', png);
const o = JSON.parse(fs.readFileSync(V + 'inter-old.json')), w = JSON.parse(fs.readFileSync(V + 'inter-new.json'));
o.forEach(([k, v], i) => { if (typeof v === 'string' && v.startsWith('\n<main')) console.log(k, show(k, v, w[i][1]) ? '' : 'dom same'); });
