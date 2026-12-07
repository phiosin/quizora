// Builds public/data/chrono.json (events + Wikipedia photos) and public/data/borders.json.
// Run with: npm run data:extra
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { EVENTS as BASE_EVENTS } from './chrono-events.mjs';
import { I18N } from './chrono-i18n.mjs';
// Themed timelines (health, gaming, …) carry their German and Spanish texts inline
const THEMED = fs.existsSync(new URL('./chrono-themes.mjs', import.meta.url)) ? (await import('./chrono-themes.mjs')).THEMED : [];
/** [set, year, tier, title, sub, wiki, approx, {de: [title, sub], es: [title, sub]}] */
const EVENTS = [
  ...BASE_EVENTS.map((e) => [e[0], e[1], e[2], e[3], e[4], e[5], e[6], I18N[`${e[0]}|${e[3]}`]]),
  ...THEMED.map((e) => [e[0], e[1], e[2], e[3], e[4], e[5], e[6], { de: [e[7], e[8]], es: [e[9], e[10]] }]),
];

const require = createRequire(import.meta.url);
const countries = require('world-countries');
const OUT = 'public/data';

// ---------- borders: land neighbours by cca3 (lowercase, same ids as the maps) ----------
const borders = {};
for (const c of countries) borders[c.cca3.toLowerCase()] = (c.borders || []).map((b) => b.toLowerCase());
// Border Hop: Kaliningrad doesn't count, so Russia doesn't border Poland or Lithuania
const cut = (a, b) => {
  borders[a] = borders[a].filter((x) => x !== b);
  borders[b] = borders[b].filter((x) => x !== a);
};
cut('rus', 'pol');
cut('rus', 'ltu');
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
  // themed timelines: games, films and songs rarely have free images, so show a person, machine or place
  "Hippocratic Oath": "Hippocrates",
  "Joseph Murray": "Kidney transplantation",
  "Louise Brown": "In vitro fertilisation",
  "AlphaGo versus Lee Sedol": "Lee Sedol",
  "Solidarity (Polish trade union)": "Lech Wałęsa",
  "Good Friday Agreement": "Belfast",
  "1872 Scotland versus England football match": "Hamilton Crescent",
  "1960 European Nations' Cup": "Parc des Princes",
  "Bundesliga": "Meisterschale",
  "1967 European Cup final": "Jock Stein",
  "1991 FIFA Women's World Cup": "Women's association football",
  "Premier League": "Old Trafford",
  "Bosman ruling": "Jean-Marc Bosman",
  "1999 UEFA Champions League final": "Camp Nou",
  "2005 UEFA Champions League final": "Atatürk Olympic Stadium",
  "Space Invaders": "Tomohiro Nishikado",
  "Pac-Man": "Toru Iwatani",
  "Donkey Kong (1981 video game)": "Arcade cabinet",
  "Video game crash of 1983": "Alamogordo, New Mexico",
  "Super Mario Bros.": "Nintendo Entertainment System",
  "The Legend of Zelda (video game)": "Shigeru Miyamoto",
  "Sonic the Hedgehog (1991 video game)": "Sega Genesis",
  "Street Fighter II": "Arcade game",
  "Doom (1993 video game)": "John Carmack",
  "Pokémon Red, Blue, and Yellow": "Game Boy",
  "The Legend of Zelda: Ocarina of Time": "Nintendo 64",
  "The Sims (video game)": "Will Wright (game designer)",
  "World of Warcraft": "Blizzard Entertainment",
  "Minecraft": "Markus Persson",
  "Grand Theft Auto V": "Los Angeles",
  "Pokémon Go": "Smartphone",
  "Fortnite Battle Royale": "Tim Sweeney (game developer)",
  "Animal Crossing: New Horizons": "Katsuya Eguchi",
  "Superman": "Jerry Siegel",
  "Dr. No (film)": "Sean Connery",
  "99 Luftballons": "Nena (singer)",
  "Nevermind": "Kurt Cobain",
  "Friends": "Jennifer Aniston",
  "Toy Story": "Pixar",
  "Titanic (1997 film)": "Leonardo DiCaprio",
  "Netflix": "Reed Hastings",
  "Gangnam Style": "Psy",
  "TikTok": "Mobile app",
  "Despacito": "Luis Fonsi",
  "The Championships, Wimbledon": "Centre Court",
  "The Rumble in the Jungle": "Muhammad Ali",
  "The Hobbit": "J. R. R. Tolkien",
  "The Diary of a Young Girl": "Anne Frank",
  "One Hundred Years of Solitude": "Gabriel García Márquez",
  "Love Is in the Bin": "Sotheby's",
  "Willem Janszoon": "Duyfken",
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
const events = EVENTS.map(([set, year, tier, title, sub, wiki, approx, tr]) => {
  let id = `${set}-${slug(title)}`;
  while (seen.has(id)) id += 'x';
  seen.add(id);
  if (!tr) console.warn('no translation:', set, title);
  return { id, set, year, tier, title, sub, img: img.get(wiki) ?? null, ...(approx ? { approx: true } : {}), ...(tr ? { tr } : {}) };
});
const missing = EVENTS.filter((e) => !img.get(e[5])).map((e) => e[5]);
fs.writeFileSync(`${OUT}/chrono.json`, JSON.stringify(events));
console.log('chrono.json', events.length, 'events,', missing.length, 'without photo');
if (missing.length) console.log([...new Set(missing)].join('\n'));
