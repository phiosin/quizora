// Writes docs/icons-preview.html: a standalone sheet of every icon (src/assets/icons.ts)
// and boss portrait (src/assets/bosses.ts), gold ink on night blue.
// Usage: node scripts/icons-preview.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Pull `key: '<markup>'` entries out of an `export const NAME = { ... } as const` block. */
function extract(file, name) {
  const src = readFileSync(join(root, file), 'utf8');
  const start = src.indexOf(`export const ${name}`);
  const end = src.indexOf('} as const', start);
  if (start < 0 || end < 0) throw new Error(`${name} not found in ${file}`);
  const body = src.slice(start, end);
  const out = [];
  const re = /^\s*'?([\w-]+)'?\s*:\s*'(.*)',\s*$/gm;
  let m;
  while ((m = re.exec(body))) out.push([m[1], m[2]]);
  return out;
}

const icons = extract('src/assets/icons.ts', 'ICONS');
const bosses = extract('src/assets/bosses.ts', 'BOSSES');

const icon = (inner, size) =>
  `<svg viewBox="0 0 48 48" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const boss = (inner, size) =>
  `<svg viewBox="0 0 160 160" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

const groups = [
  ['Levels', (n) => n.startsWith('level-')],
  ['Games', (n) => ['map', 'path', 'chrono', 'capitals', 'trivia', 'cascade', 'odd', 'music', 'year', 'first', 'sudden', 'blitz', 'image', 'rivers', 'us-states', 'countries'].includes(n)],
  ['Themes', (n) => ['history', 'health', 'mint', 'politics', 'football', 'gaming', 'geography', 'pop', 'sport', 'arts', 'mixed'].includes(n)],
];
const used = new Set();
const sections = groups.map(([title, test]) => {
  const items = icons.filter(([n]) => test(n));
  items.forEach(([n]) => used.add(n));
  return [title, items];
});
sections.push(['Interface', icons.filter(([n]) => !used.has(n))]);

const cards = (items) =>
  items
    .map(
      ([n, svg]) => `<figure><div class="big">${icon(svg, 40)}</div><div class="small">${icon(svg, 24)}</div><figcaption>${n}</figcaption></figure>`,
    )
    .join('\n');

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Quizora icons</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; padding: 32px; background: #14112a; color: #e8b75a; font: 14px/1.4 Georgia, 'Times New Roman', serif; }
  h1 { font-weight: normal; letter-spacing: .08em; margin: 0 0 4px; }
  h2 { font-weight: normal; font-style: italic; border-bottom: 1px solid #e8b75a44; padding-bottom: 6px; margin: 36px 0 16px; }
  p { color: #e8b75a99; margin: 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 12px; }
  figure { margin: 0; padding: 14px 8px 10px; border: 1px solid #e8b75a22; border-radius: 10px; background: #1a1636; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  figure .big, figure .small { display: flex; align-items: center; justify-content: center; }
  figcaption { font: 12px ui-monospace, monospace; color: #e8b75acc; }
  svg .ac { color: #ff4f8b; stroke: #ff4f8b; }
  svg [fill="currentColor"].ac { fill: #ff4f8b; }
  .bosses { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }
  .bosses figure { padding: 20px 8px 12px; }
  .strip { display: flex; flex-wrap: wrap; gap: 14px; padding: 14px; background: #1a1636; border-radius: 10px; }
  body.zoom .grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
  body.zoom .big svg { width: 128px; height: 128px; }
  body.zoom .bosses svg { width: 400px; height: 400px; }
  body.zoom .bosses { grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); }
</style></head><body>
<script>if (location.hash === '#zoom') document.body.classList.add('zoom');</script>
<h1>Quizora — night cabinet icons</h1>
<p>${icons.length} icons (40 px and 24 px) · ${bosses.length} boss portraits · gold ink #e8b75a, accent #ff4f8b · add <code>#zoom</code> to the URL for large inspection sizes</p>
${sections.map(([t, items]) => `<h2>${t}</h2><div class="grid">${cards(items)}</div>`).join('\n')}
<h2>All at 24 px</h2><div class="strip">${icons.map(([, s]) => icon(s, 24)).join('')}</div>
<h2>Bosses</h2><div class="bosses">${bosses.map(([n, s]) => `<figure>${boss(s, 160)}<figcaption>${n}</figcaption></figure>`).join('\n')}</div>
<h2>Bosses at 64 px</h2><div class="strip">${bosses.map(([, s]) => boss(s, 64)).join('')}</div>
</body></html>
`;

mkdirSync(join(root, 'docs'), { recursive: true });
writeFileSync(join(root, 'docs/icons-preview.html'), html);
console.log(`docs/icons-preview.html: ${icons.length} icons, ${bosses.length} bosses`);
