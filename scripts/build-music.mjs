// Looks up Apple's 30-second previews (iTunes Search API) for scripts/music-list.mjs
// and writes public/data/music.json. Only links are stored, never audio. Run with: npm run data:music
// The API allows about 20 requests a minute, so this takes a few minutes. Already found tracks are kept.
import fs from 'node:fs';
import { SONGS, THEMES } from './music-list.mjs';

const OUT = 'public/data/music.json';
const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : [];
const known = new Map(old.map((x) => [x.id, x]));
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const BAD = /karaoke|tribute|cover|instrumental version|made famous|in the style|lullaby|piano version|8.bit|remix|live at|live from|acoustic/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const idOf = (s) => norm(s).replace(/ /g, '-').slice(0, 48);

async function search(term) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=15&country=de`);
    if (r.ok) return (await r.json()).results;
    await sleep(20000); // rate limited: wait and retry
  }
  return [];
}

const out = [];
const missing = [];
const jobs = [
  ...SONGS.map(([tier, artist, title]) => ({ kind: 'song', tier, artist, title, term: `${artist} ${title}`, id: idOf(`${artist} ${title}`) })),
  ...THEMES.map(([kind, tier, term, answer]) => ({ kind, tier, term, answer, id: idOf(`${kind} ${answer.en}`) })),
];
for (const j of jobs) {
  const prev = known.get(j.id);
  if (prev?.preview) {
    out.push({ ...prev, tier: j.tier, ...(j.answer ? { answer: j.answer } : {}) });
    continue;
  }
  const res = (await search(j.term)).filter((x) => x.previewUrl && !BAD.test(`${x.trackName} ${x.collectionName} ${x.artistName}`));
  let hit;
  if (j.kind === 'song') {
    const a = norm(j.artist), t = norm(j.title);
    hit =
      res.find((x) => norm(x.artistName).includes(a) && norm(x.trackName) === t) ??
      res.find((x) => norm(x.artistName).includes(a) && norm(x.trackName).startsWith(t));
  } else hit = res[0];
  await sleep(3200);
  if (!hit) {
    missing.push(j.term);
    continue;
  }
  out.push({
    id: j.id,
    kind: j.kind,
    tier: j.tier,
    ...(j.kind === 'song' ? { artist: j.artist, title: j.title } : { answer: j.answer }),
    track: hit.trackId,
    preview: hit.previewUrl,
    link: hit.trackViewUrl,
    art: hit.artworkUrl100,
    found: `${hit.artistName} – ${hit.trackName} (${hit.collectionName})`,
  });
  console.log('✓', j.term, '→', out.at(-1).found);
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('music.json', out.length, 'clips; missing:', missing.length ? missing.join(' | ') : 'none');
