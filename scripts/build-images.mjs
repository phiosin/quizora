// Builds public/data/images.json for the Image quiz: a question and 4 pictures.
// A picture is a Wikipedia lead photo, one of our own SVG sketches, or a formula card.
// Sources: scripts/images/<theme>.json. Run with: npm run data:images
// Also writes scripts/images/preview.html (not deployed) to look at all sketches and formulas.
// `node scripts/build-images.mjs --list` prints every chosen photo file name for spot checks.
import fs from 'node:fs';
import path from 'node:path';

const SRC = 'scripts/images';
const OUT = 'public/data/images.json';
const PREVIEW = `${SRC}/preview.html`;
const LIST = process.argv.includes('--list');

const kindOf = (o) => (o.wiki ? 'wiki' : o.svg ? 'svg' : o.formula ? 'formula' : null);

// Sketches must be self-contained, colour-neutral and must not give the answer away
function svgProblems(s) {
  const errs = [];
  if (!s.startsWith('<svg')) errs.push('must start with <svg');
  if (!/viewBox="0 0 120 120"/.test(s)) errs.push('needs viewBox="0 0 120 120"');
  if (/<text|<tspan|<foreignObject/i.test(s)) errs.push('no text allowed');
  if (/<script/i.test(s)) errs.push('no <script>');
  if (/\son[a-z]+\s*=/i.test(s)) errs.push('no on* attributes');
  if (/(xlink:)?href\s*=|url\(/i.test(s)) errs.push('no external references');
  if (/<image|<use/i.test(s)) errs.push('no <image>/<use>');
  if (/#[0-9a-f]{3,6}\b|rgb\(/i.test(s)) errs.push('no fixed colours');
  if (s.length > 2000) errs.push(`too big (${s.length} bytes)`);
  return errs;
}

// ---------- read and validate ----------
const themes = fs
  .readdirSync(SRC)
  .filter((f) => f.endsWith('.json'))
  .map((f) => path.basename(f, '.json'))
  .sort();

const questions = [];
const ids = new Set();
let bad = 0;
for (const th of themes) {
  const list = JSON.parse(fs.readFileSync(`${SRC}/${th}.json`, 'utf8'));
  for (const q of list) {
    const errs = [];
    if (!q.id) errs.push('no id');
    else if (ids.has(q.id)) errs.push('duplicate id');
    ids.add(q.id);
    if (![1, 2, 3].includes(q.diff)) errs.push('diff must be 1, 2 or 3');
    for (const l of ['en', 'de', 'es']) if (!q.q?.[l]) errs.push(`q.${l} missing`);
    if (!Array.isArray(q.opts) || q.opts.length !== 4) errs.push('needs 4 opts');
    else {
      const kinds = new Set(q.opts.map(kindOf));
      if (kinds.has(null)) errs.push('opt needs wiki, svg or formula');
      else if (kinds.size > 1) errs.push('all 4 opts must be the same kind');
      const keys = q.opts.map((o) => o.wiki ?? o.svg ?? o.formula);
      if (new Set(keys).size !== 4) errs.push('duplicate opts');
      q.opts.forEach((o, i) => o.svg && svgProblems(o.svg).forEach((e) => errs.push(`opt ${i} svg: ${e}`)));
    }
    if (errs.length) {
      bad++;
      console.error(`ERROR ${th}/${q.id ?? '?'}: ${errs.join(', ')}`);
      continue;
    }
    questions.push({ th, kind: kindOf(q.opts[0]), ...q });
  }
}
if (bad) process.exit(1);

// ---------- fetch lead images ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function thumbs(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const url =
      'https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail&pithumbsize=400&redirects=1&titles=' +
      encodeURIComponent(batch.join('|'));
    let j;
    for (let tryNo = 0; !j; tryNo++) {
      await sleep(tryNo ? 5000 * tryNo : 1500);
      try {
        const res = await fetch(url, { headers: { 'User-Agent': 'QuizoraDataBuild/1.0' } });
        j = JSON.parse(await res.text());
      } catch (e) {
        if (tryNo > 7) throw e;
      }
    }
    const back = new Map();
    for (const n of j.query.normalized ?? []) back.set(n.to, n.from);
    for (const r of j.query.redirects ?? []) back.set(r.to, back.get(r.from) ?? r.from);
    for (const p of Object.values(j.query.pages)) {
      const orig = back.get(p.title) ?? p.title;
      if (p.missing !== undefined) out.set(orig, { missing: true });
      else if (p.thumbnail) out.set(orig, { img: p.thumbnail.source.split('?')[0] });
    }
  }
  return out;
}

const titles = [...new Set(questions.filter((q) => q.kind === 'wiki').flatMap((q) => q.opts.map((o) => o.wiki)))];
console.log(`${questions.length} questions, ${titles.length} articles; fetching images…`);
const imgs = await thumbs(titles);

// SVG lead images are mostly maps, diagrams or logos. Allow one only when the option says `"svgOk": true`.
const imageOf = (o) => {
  const r = imgs.get(o.wiki);
  if (!r) return [null, 'no image'];
  if (r.missing) return [null, 'no such article'];
  if (/\.svg(\.png)?$/i.test(r.img) && !o.svgOk) return [null, 'svg'];
  return [r.img, null];
};

// ---------- output ----------
const out = [];
const skipped = [];
const perTheme = {};
for (const q of questions) {
  let a;
  if (q.kind === 'svg') a = q.opts.map((o) => ({ svg: o.svg }));
  else if (q.kind === 'formula') a = q.opts.map((o) => ({ formula: o.formula }));
  else {
    a = [];
    const why = [];
    for (const o of q.opts) {
      const [img, err] = imageOf(o);
      if (err) why.push(`"${o.wiki}" (${err})`);
      else a.push({ img, wiki: o.wiki });
    }
    if (why.length) {
      skipped.push(`${q.th}/${q.id}: ${why.join(', ')}`);
      continue;
    }
    if (new Set(a.map((x) => x.img)).size !== 4) {
      skipped.push(`${q.th}/${q.id}: two options share the same image`);
      continue;
    }
    if (LIST) {
      console.log(`\n${q.th}/${q.id} (${q.q.en})`);
      for (const x of a) console.log(`  ${x.wiki.padEnd(44)} ${decodeURIComponent(x.img.split('/').pop())}`);
    }
  }
  out.push({ id: q.id, th: q.th, diff: q.diff, q: { en: q.q.en, de: q.q.de, es: q.q.es }, a });
  perTheme[q.th] ??= { wiki: 0, svg: 0, formula: 0 };
  perTheme[q.th][q.kind]++;
}

fs.writeFileSync(OUT, JSON.stringify(out));

// ---------- preview of all sketches and formulas ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const cards = out
  .filter((q) => !q.a[0].img)
  .map(
    (q) =>
      `<section><h3>${esc(q.th)}/${esc(q.id)} · diff ${q.diff}</h3><p>${esc(q.q.en)}</p><div class="row">${q.a
        .map((x, i) => `<div class="opt${i === 0 ? ' ok' : ''}">${x.svg ?? `<span class="f">${esc(x.formula)}</span>`}</div>`)
        .join('')}</div></section>`,
  )
  .join('\n');
fs.writeFileSync(
  PREVIEW,
  `<!doctype html><meta charset="utf-8"><title>Image quiz sketches</title>
<style>
body{background:#16181f;color:#e9eaf0;font:13px system-ui,sans-serif;margin:16px;--accent:#f5a524;display:grid;grid-template-columns:repeat(auto-fill,minmax(430px,1fr));gap:14px}
section{background:#1f222b;border-radius:10px;padding:8px 10px}h3{margin:0;font-size:11px;opacity:.6}p{margin:4px 0 8px}
.row{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.opt{background:#2a2e39;border-radius:8px;aspect-ratio:1;display:flex;align-items:center;justify-content:center;padding:6px;box-sizing:border-box}
.opt svg{width:100%;height:100%}.ok{outline:2px solid #3ecf8e}.f{font:15px 'Cambria Math',Cambria,serif;text-align:center}
</style>
<!-- Generated by scripts/build-images.mjs. The first option (green outline) is the right answer. -->
${cards}
`,
);

if (skipped.length) {
  console.warn(`\nSkipped ${skipped.length} question(s):`);
  for (const s of skipped) console.warn('  ' + s);
}
console.log('\nimages.json:', out.length, 'questions (photo / sketch / formula)');
for (const th of themes) {
  const c = perTheme[th] ?? { wiki: 0, svg: 0, formula: 0 };
  console.log(`  ${th.padEnd(10)} ${String(c.wiki + c.svg + c.formula).padStart(3)}   ${c.wiki} / ${c.svg} / ${c.formula}`);
}
