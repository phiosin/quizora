// Builds public/data/cascade.json from scripts/cascade/<theme>.json. Run with: npm run data:cascade
import fs from 'node:fs';
const DIR = 'scripts/cascade';
const out = [];
const ids = new Set();
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json')).sort()) {
  const th = f.replace(/.json$/, '');
  for (const s of JSON.parse(fs.readFileSync(`${DIR}/${f}`, 'utf8'))) {
    const bad = (m) => console.warn(`  ${f} ${s.id}: ${m}`);
    if (ids.has(s.id)) bad('duplicate id');
    ids.add(s.id);
    if (!s.q?.en || !s.q?.de || !s.q?.es) bad('missing question text');
    const a = (s.a || []).filter((x) => Array.isArray(x) && x.length >= 3 && x.every((y) => typeof y === 'string' && y.trim()));
    if (a.length !== (s.a || []).length) bad('bad answers dropped');
    if (!a.length) continue;
    out.push({ id: s.id, th, diff: s.diff || 2, q: s.q, a: a.map((x) => [...new Set(x.map((y) => y.trim()))]) });
  }
}
fs.writeFileSync('public/data/cascade.json', JSON.stringify(out));
const per = {};
for (const s of out) per[s.th] = (per[s.th] || 0) + 1;
console.log('cascade.json', out.length, 'sets', per, '6+ answers:', out.filter((s) => s.a.length >= 6).length);
