// Builds public/data/chrono.json (events + Wikipedia photos) and public/data/borders.json.
// Run with: npm run data:extra
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { EVENTS } from './chrono-events.mjs';

const require = createRequire(import.meta.url);
const countries = require('world-countries');
const OUT = 'public/data';

// ---------- borders: land neighbours by cca3 (lowercase, same ids as the maps) ----------
const borders = {};
for (const c of countries) borders[c.cca3.toLowerCase()] = (c.borders || []).map((b) => b.toLowerCase());
fs.writeFileSync(`${OUT}/borders.json`, JSON.stringify(borders));
console.log('borders.json', Object.keys(borders).length);

// ---------- chrono ----------
const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

async function thumbs(titles) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 40) {
    const batch = titles.slice(i, i + 40);
    const url =
      'https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail&pithumbsize=480&redirects=1&titles=' +
      encodeURIComponent(batch.join('|'));
    let j;
    for (let tryNo = 0; !j; tryNo++) {
      await new Promise((r) => setTimeout(r, 1500 * (tryNo + 1)));
      const res = await fetch(url, { headers: { 'User-Agent': 'quiz-game-data-builder/1.0' } });
      const text = await res.text();
      try {
        j = JSON.parse(text);
      } catch {
        if (tryNo > 5) throw new Error(text.slice(0, 200));
      }
    }
    const back = new Map();
    for (const n of j.query.normalized ?? []) back.set(n.to, n.from);
    for (const r of j.query.redirects ?? []) back.set(r.to, back.get(r.from) ?? r.from);
    for (const p of Object.values(j.query.pages)) {
      const orig = back.get(p.title) ?? p.title;
      if (p.thumbnail) out.set(orig, p.thumbnail.source.split('?')[0]);
    }
  }
  return out;
}

// Fallback articles when the main one has no free image (posters, logos, TV stills are copyrighted)
const PHOTO_ALT = {
  'Guernica (Picasso)': 'Museo Reina Sofía',
  'Cultural Revolution': 'Mao Zedong',
  'Star Wars (film)': 'George Lucas',
  'Thriller (album)': 'Michael Jackson',
  'Live Aid': 'Bob Geldof',
  'Dolly (sheep)': 'Roslin Institute',
  Facebook: 'Mark Zuckerberg',
  '1936 Summer Olympics': 'Olympiastadion (Berlin)',
  'German Autumn': 'Red Army Faction',
  '1990 FIFA World Cup': 'Stadio Olimpico',
  '2006 FIFA World Cup': 'Allianz Arena',
  '2014 FIFA World Cup': 'Maracanã Stadium',
  'The Ed Sullivan Show': 'Ed Sullivan',
  'Assassination of Martin Luther King Jr.': 'Martin Luther King Jr.',
  'The Football Association': 'Wembley Stadium',
  BBC: 'Broadcasting House',
  'Love Me Do': 'The Beatles',
  '1966 FIFA World Cup': 'Bobby Moore',
  "Harry Potter and the Philosopher's Stone": 'J. K. Rowling',
  '2012 Summer Olympics': 'London Stadium',
  'Real Madrid CF': 'Santiago Bernabéu Stadium',
  'The Persistence of Memory': 'Salvador Dalí',
  'Death and state funeral of Francisco Franco': 'Juan Carlos I',
  '1982 FIFA World Cup': 'Camp Nou',
  'Same-sex marriage in Spain': 'José Luis Rodríguez Zapatero',
  'UEFA Euro 2008': 'Fernando Torres',
  '2010 FIFA World Cup': 'Andrés Iniesta',
  'Siege of Orléans': 'Joan of Arc',
  '1998 FIFA World Cup': 'Zinedine Zidane',
  '2018 FIFA World Cup': 'Kylian Mbappé',
  '2024 Summer Olympics': 'Stade de France',
};

// Main images that would give the year away (posters, logos, title pages, captions in the picture)
const PHOTO_FORCE = {
  'East German uprising of 1953': 'Walter Ulbricht',
  '1974 FIFA World Cup': 'Gerd Müller',
  '1992 Summer Olympics': 'Estadi Olímpic Lluís Companys',
  'The Jazz Singer': 'Al Jolson',
  '1896 Summer Olympics': 'Panathenaic Stadium',
  'Spanish Constitution of 1812': 'Cortes of Cádiz',
  'Spanish Constitution of 1978': 'Palacio de las Cortes',
  "Grimms' Fairy Tales": 'Brothers Grimm',
  'Treaty on the Creation of the USSR': 'Moscow Kremlin',
  '1930 FIFA World Cup': 'Estadio Centenario',
  'Jack the Ripper': 'Whitechapel',
  'De revolutionibus orbium coelestium': 'Nicolaus Copernicus',
  '1903 Tour de France': 'Maurice Garin',
  'Russian invasion of Ukraine': 'Ukraine',
};
for (const [k, v] of Object.entries(PHOTO_FORCE)) PHOTO_ALT[k] = v;

const titles = [...new Set(EVENTS.flatMap((e) => [e[5], PHOTO_ALT[e[5]]]).filter(Boolean))];
const found = await thumbs(titles);
const img = {
  get: (w) => (PHOTO_FORCE[w] ? found.get(PHOTO_FORCE[w]) : undefined) ?? found.get(w) ?? (PHOTO_ALT[w] ? found.get(PHOTO_ALT[w]) : undefined),
};
const seen = new Set();
const events = EVENTS.map(([set, year, tier, title, sub, wiki, approx]) => {
  let id = `${set}-${slug(title)}`;
  while (seen.has(id)) id += 'x';
  seen.add(id);
  return { id, set, year, tier, title, sub, img: img.get(wiki) ?? null, ...(approx ? { approx: true } : {}) };
});
const missing = EVENTS.filter((e) => !img.get(e[5])).map((e) => e[5]);
fs.writeFileSync(`${OUT}/chrono.json`, JSON.stringify(events));
console.log('chrono.json', events.length, 'events,', missing.length, 'without photo');
if (missing.length) console.log([...new Set(missing)].join('\n'));
