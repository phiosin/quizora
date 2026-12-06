// Builds the trivia bank from scripts/trivia/*.txt.
//
// Format, one question per block of three lines:
//   2 English question? | right answer | wrong | wrong | wrong
//     German question? | = | = | anders | =
//     Spanish question? | = | otro | = | =
// The number is the difficulty: 1 easy, 2 medium, 3 hard.
// "=" (or a missing option) means "same as English". Lines starting with # are comments.
//
// Writes public/data/trivia/meta.json  [[id, theme, difficulty], ...]
//    and public/data/trivia/{en,de,es}.json  { id: [question, right, wrong, wrong, wrong] }
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const SRC = 'scripts/trivia';
const OUT = 'public/data/trivia';
fs.mkdirSync(OUT, { recursive: true });

const meta = [];
const langs = { en: {}, de: {}, es: {} };
const seen = new Map();
let problems = 0;

for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith('.txt')).sort()) {
  // history.txt and history-2.txt both hold the theme 'history'
  const theme = path.basename(file, '.txt').split('-')[0];
  const lines = fs
    .readFileSync(path.join(SRC, file), 'utf8')
    .split(/\r?\n/)
    .map((l, i) => ({ l, n: i + 1 }))
    .filter(({ l }) => l.trim() && !l.trim().startsWith('#'));
  for (let i = 0; i < lines.length; i++) {
    const { l, n } = lines[i];
    const m = /^([123])\s+(.*)$/.exec(l);
    if (!m) {
      console.error(`${file}:${n}: expected "<difficulty> question | answers", got: ${l}`);
      problems++;
      continue;
    }
    const en = m[2].split('|').map((s) => s.trim());
    if (en.length !== 5 || en.some((s) => !s)) {
      console.error(`${file}:${n}: needs a question and 4 answers`);
      problems++;
    }
    if (new Set(en.slice(1).map((s) => s.toLowerCase())).size !== 4) {
      console.error(`${file}:${n}: duplicate answers`);
      problems++;
    }
    const tr = (row) => {
      if (!row || /^[123]\s/.test(row.l)) return null;
      const parts = row.l.split('|').map((s) => s.trim());
      return en.map((e, k) => (!parts[k] || parts[k] === '=' ? e : parts[k]));
    };
    const de = tr(lines[i + 1]);
    const es = de ? tr(lines[i + 2]) : null;
    if (!de || !es) {
      console.error(`${file}:${n}: missing German or Spanish line`);
      problems++;
    }
    i += (de ? 1 : 0) + (es ? 1 : 0);
    const id = crypto.createHash('sha1').update(en[0].toLowerCase()).digest('base64url').slice(0, 7);
    if (seen.has(id)) {
      console.error(`${file}:${n}: same question as ${seen.get(id)}`);
      problems++;
      continue;
    }
    seen.set(id, `${file}:${n}`);
    meta.push([id, theme, Number(m[1])]);
    langs.en[id] = en;
    langs.de[id] = de ?? en;
    langs.es[id] = es ?? en;
  }
}

fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta));
for (const [l, d] of Object.entries(langs)) fs.writeFileSync(path.join(OUT, `${l}.json`), JSON.stringify(d));

const count = {};
for (const [, th, d] of meta) (count[th] ??= [0, 0, 0, 0])[d]++;
for (const [th, c] of Object.entries(count)) console.log(`${th.padEnd(10)} ${c[1] + c[2] + c[3]} (easy ${c[1]}, medium ${c[2]}, hard ${c[3]})`);
console.log(`total ${meta.length}${problems ? `, ${problems} problems` : ''}`);
if (problems) process.exitCode = 1;
