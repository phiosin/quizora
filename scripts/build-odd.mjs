// Builds public/data/odd.json from scripts/odd/<theme>.json. Run with: npm run data:odd
import fs from 'node:fs';
const DIR = 'scripts/odd';
const out = [];
const ids = new Set();
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json')).sort()) {
  const th = f.replace(/\.json$/, '');
  for (const q of JSON.parse(fs.readFileSync(`${DIR}/${f}`, 'utf8'))) {
    const ok =
      q.id && !ids.has(q.id) && Array.isArray(q.items) && q.items.length === 4 &&
      q.items.every((i) => i.en && i.de && i.es) && q.why?.en && q.why?.de && q.why?.es;
    if (!ok) {
      console.warn(`  ${f} ${q.id}: skipped (bad format or duplicate id)`);
      continue;
    }
    ids.add(q.id);
    out.push({ id: q.id, th, diff: q.diff || 2, items: q.items, why: q.why, ...(q.hint?.en && q.hint.de && q.hint.es ? { hint: q.hint } : {}) });
  }
}
fs.writeFileSync('public/data/odd.json', JSON.stringify(out));
const per = {};
for (const q of out) per[q.th] = (per[q.th] || 0) + 1;
console.log('odd.json', out.length, 'questions', per);
