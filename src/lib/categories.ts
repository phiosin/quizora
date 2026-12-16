import { t } from './i18n';
import type { DifficultySetting, Level } from './types';

export type CategoryKind = 'map' | 'path' | 'chrono' | 'capitals' | 'trivia' | 'cascade' | 'music' | 'odd' | 'year' | 'first' | 'sudden' | 'blitz' | 'image' | 'bank' | 'number' | 'rank' | 'pairs';

export interface Category {
  id: string;
  name: string;
  emoji: string;
  kind: CategoryKind;
  /** kind 'bank': which bank game. */
  bank?: import('./banks').BankGame;
  map?: string; // map file id
  region?: string; // capitals region filter
  /** Trivia theme in the question bank (legacy ids point at a new one, or none for a mix). */
  trivia?: string;
  chrono?: string; // event set for chronology rounds
  /** Not offered in pickers (kept so older games still display). */
  hidden?: boolean;
  /** Tile colour for trivia themes. */
  color?: string;
}

export const CATEGORIES: Category[] = [
  { id: 'map', name: t('Countries Map'), emoji: '🌍', kind: 'map' },
  { id: 'map-us', name: t('US States'), emoji: '🦅', kind: 'map', map: 'us-states' },
  { id: 'map-europe', name: t('European Countries'), emoji: '🏰', kind: 'map', map: 'europe-countries', hidden: true },
  { id: 'map-world', name: t('World Countries'), emoji: '🌍', kind: 'map', map: 'world-countries', hidden: true },
  { id: 'map-africa', name: t('African Countries'), emoji: '🦁', kind: 'map', map: 'africa-countries', hidden: true },
  { id: 'map-asia', name: t('Asian Countries'), emoji: '🏯', kind: 'map', map: 'asia-countries', hidden: true },
  { id: 'map-americas', name: t('Countries of the Americas'), emoji: '🌎', kind: 'map', map: 'americas-countries', hidden: true },
  { id: 'map-rivers', name: t('European Rivers'), emoji: '🌊', kind: 'map', map: 'europe-rivers' },
  { id: 'path', name: t('Border Hop'), emoji: '🧭', kind: 'path' },
  { id: 'path-europe', name: t('Border Hop: Europe'), emoji: '🧭', kind: 'path', hidden: true },
  { id: 'path-africa', name: t('Border Hop: Africa'), emoji: '🐘', kind: 'path', hidden: true },
  { id: 'path-asia', name: t('Border Hop: Asia'), emoji: '🐉', kind: 'path', hidden: true },
  { id: 'path-americas', name: t('Border Hop: Americas'), emoji: '🦙', kind: 'path', hidden: true },
  { id: 'path-world', name: t('Border Hop: World'), emoji: '🛤️', kind: 'path', hidden: true },
  { id: 'chr-world', name: t('Chrono: World'), emoji: '⏳', kind: 'chrono', chrono: 'world' },
  { id: 'chr-de', name: t('Chrono: Germany'), emoji: '🇩🇪', kind: 'chrono', chrono: 'de' },
  { id: 'chr-us', name: t('Chrono: USA'), emoji: '🇺🇸', kind: 'chrono', chrono: 'us' },
  { id: 'chr-uk', name: t('Chrono: UK'), emoji: '🇬🇧', kind: 'chrono', chrono: 'uk' },
  { id: 'chr-es', name: t('Chrono: Spain'), emoji: '🇪🇸', kind: 'chrono', chrono: 'es' },
  { id: 'chr-fr', name: t('Chrono: France'), emoji: '🇫🇷', kind: 'chrono', chrono: 'fr' },
  // Themed timelines, used by themed arcade games
  { id: 'chr-health', name: t('Chrono: Health'), emoji: '🩺', kind: 'chrono', chrono: 'health', hidden: true },
  { id: 'chr-mint', name: t('Chrono: Science'), emoji: '🔬', kind: 'chrono', chrono: 'mint', hidden: true },
  { id: 'chr-politics', name: t('Chrono: World politics'), emoji: '🏛️', kind: 'chrono', chrono: 'politics', hidden: true },
  { id: 'chr-football', name: t('Chrono: Football'), emoji: '⚽', kind: 'chrono', chrono: 'football', hidden: true },
  { id: 'chr-gaming', name: t('Chrono: Gaming'), emoji: '🎮', kind: 'chrono', chrono: 'gaming', hidden: true },
  { id: 'chr-pop', name: t('Chrono: Pop culture'), emoji: '🎤', kind: 'chrono', chrono: 'pop', hidden: true },
  { id: 'chr-sport', name: t('Chrono: Sports'), emoji: '🏅', kind: 'chrono', chrono: 'sport', hidden: true },
  { id: 'chr-arts', name: t('Chrono: Art & Literature'), emoji: '🎨', kind: 'chrono', chrono: 'arts', hidden: true },
  { id: 'chr-geography', name: t('Chrono: Explorers'), emoji: '🧭', kind: 'chrono', chrono: 'geography', hidden: true },
  { id: 'cap-world', name: t('Capitals'), emoji: '🏛️', kind: 'capitals' },
  { id: 'cap-europe', name: t('European Capitals'), emoji: '🗼', kind: 'capitals', region: 'Europe', hidden: true },
  { id: 'cap-asia', name: t('Asian Capitals'), emoji: '🏮', kind: 'capitals', region: 'Asia', hidden: true },
  { id: 'cap-africa', name: t('African Capitals'), emoji: '🌅', kind: 'capitals', region: 'Africa', hidden: true },
  { id: 'cap-americas', name: t('Capitals of the Americas'), emoji: '🗽', kind: 'capitals', region: 'Americas', hidden: true },
  { id: 'tr-history', name: t('History'), emoji: '📜', kind: 'trivia', trivia: 'history', color: '#c98a3c' },
  { id: 'tr-health', name: t('Health'), emoji: '🩺', kind: 'trivia', trivia: 'health', color: '#e0567a' },
  { id: 'tr-mint', name: t('Science'), emoji: '🔬', kind: 'trivia', trivia: 'mint', color: '#3fa7e0' },
  { id: 'tr-politics', name: t('World politics'), emoji: '🏛️', kind: 'trivia', trivia: 'politics', color: '#6c7ae0' },
  { id: 'tr-football', name: t('Euro football'), emoji: '⚽', kind: 'trivia', trivia: 'football', color: '#2fb36b' },
  { id: 'tr-gaming', name: t('Gaming'), emoji: '🎮', kind: 'trivia', trivia: 'gaming', color: '#9b59e0' },
  { id: 'tr-geography', name: t('Geography'), emoji: '🗺️', kind: 'trivia', trivia: 'geography', color: '#1fb5a8' },
  { id: 'tr-pop', name: t('Pop culture'), emoji: '🎤', kind: 'trivia', trivia: 'pop', color: '#ff5fa2' },
  { id: 'tr-sport', name: t('Sports'), emoji: '🏅', kind: 'trivia', trivia: 'sport', color: '#f08a24' },
  { id: 'tr-arts', name: t('Art & Literature'), emoji: '🎨', kind: 'trivia', trivia: 'arts', color: '#d4a017' },
  { id: 'tr-mix', name: t('Old School'), emoji: '🎲', kind: 'trivia', hidden: true },
  // older categories, kept so old games still show; new rounds use the bank
  { id: 'tr-general', name: t('General Knowledge'), emoji: '💡', kind: 'trivia', hidden: true },
  { id: 'tr-science', name: t('Science'), emoji: '🔬', kind: 'trivia', trivia: 'mint', hidden: true },
  { id: 'tr-film', name: t('Film & TV'), emoji: '🎬', kind: 'trivia', trivia: 'pop', hidden: true },
  { id: 'tr-music', name: t('Music'), emoji: '🎵', kind: 'trivia', trivia: 'pop', hidden: true },
  { id: 'tr-food', name: t('Food & Drink'), emoji: '🍕', kind: 'trivia', hidden: true },
  { id: 'tr-society', name: t('Society & Culture'), emoji: '🎭', kind: 'trivia', trivia: 'politics', hidden: true },
  // Cascade: name 1, then 2, … then 6 answers. The mix can be picked anywhere, themes in Practice.
  { id: 'cas-mix', name: t('Cascade'), emoji: '🪜', kind: 'cascade' },
  { id: 'odd-mix', name: t('Odd One Out'), emoji: '🧩', kind: 'odd' },
  // the newer banks, all multiple choice
  { id: 'bk-tf', name: t('True or False'), emoji: '✅', kind: 'bank', bank: 'tf' },
  { id: 'bk-quote', name: t('Finish the Quote'), emoji: '💬', kind: 'bank', bank: 'quote' },
  { id: 'bk-hilo', name: t('Higher or Lower'), emoji: '↕️', kind: 'bank', bank: 'hilo' },
  { id: 'bk-flags', name: t('Flags'), emoji: '🏳️', kind: 'bank', bank: 'flags' },
  { id: 'bk-logos', name: t('Logos'), emoji: '🏷️', kind: 'bank', bank: 'logos' },
  { id: 'bk-zoom', name: t('Zoom'), emoji: '🔍', kind: 'bank', bank: 'zoom' },
  { id: 'bk-whoami', name: t('Who am I?'), emoji: '🕵️', kind: 'bank', bank: 'whoami' },
  { id: 'bk-close', name: t('Close Call'), emoji: '🎯', kind: 'number' },
  { id: 'bk-rank', name: t('Rank it'), emoji: '🥇', kind: 'rank' },
  { id: 'bk-pairs', name: t('Pairs'), emoji: '🔗', kind: 'pairs' },
  // Music (needs sound): Practice and arcades where the player said sound is OK
  { id: 'mu-mix', name: t('Music quiz'), emoji: '🎧', kind: 'music', hidden: true },
  // Journey games (unlocked step by step)
  { id: 'year', name: t('Year guess'), emoji: '📅', kind: 'year' },
  { id: 'first', name: t('Which came first?'), emoji: '⏮️', kind: 'first' },
  { id: 'sudden', name: t('Sudden Death'), emoji: '💀', kind: 'sudden' },
  { id: 'blitz', name: t('Blitz'), emoji: '⚡', kind: 'blitz' },
  { id: 'img-mix', name: t('Image quiz'), emoji: '🖼️', kind: 'image' },
];
// One Cascade per trivia theme (same look)
for (const c of CATEGORIES.filter((x) => x.kind === 'trivia' && x.trivia && !x.hidden))
  CATEGORIES.push(
    { id: `cas-${c.trivia}`, name: `${t('Cascade')}: ${c.name}`, emoji: c.emoji, kind: 'cascade', trivia: c.trivia, color: c.color, hidden: true },
    { id: `odd-${c.trivia}`, name: `${t('Odd One Out')}: ${c.name}`, emoji: c.emoji, kind: 'odd', trivia: c.trivia, color: c.color, hidden: true },
    { id: `img-${c.trivia}`, name: `${t('Image quiz')}: ${c.name}`, emoji: c.emoji, kind: 'image', trivia: c.trivia, color: c.color, hidden: true },
  );

/** Categories players can choose. */
export const PICKABLE = CATEGORIES.filter((c) => !c.hidden);

export const catById = (id: string) => CATEGORIES.find((c) => c.id === id)!;

/** Groups for category pickers. */
export const CATEGORY_GROUPS: { kind: CategoryKind; title: string }[] = [
  { kind: 'map', title: t('🗺️ Maps') },
  { kind: 'path', title: t('🧭 Border Hop') },
  { kind: 'chrono', title: t('⏳ Chrono order') },
  { kind: 'capitals', title: t('🏛️ Capitals') },
  { kind: 'trivia', title: t('💡 Trivia') },
  { kind: 'cascade', title: t('🪜 Cascade') },
  { kind: 'odd', title: t('🧩 Odd One Out') },
  { kind: 'music', title: t('🎧 Music') },
  { kind: 'year', title: t('📅 Year guess') },
  { kind: 'first', title: t('⏮️ Which came first?') },
  { kind: 'sudden', title: t('💀 Sudden Death') },
  { kind: 'blitz', title: t('⚡ Blitz') },
  { kind: 'image', title: t('Image quiz') },
  { kind: 'bank', title: t('New games') },
  { kind: 'number', title: t('Close Call') },
  { kind: 'rank', title: t('Rank it') },
  { kind: 'pairs', title: t('Pairs') },
];

export const LEVELS: Level[] = [1, 2, 3, 4, 5, 6];
export const LEVEL_NAMES: Record<Level, string> = {
  1: t('Bronze'),
  2: t('Silver'),
  3: t('Gold'),
  4: t('Platinum'),
  5: t('Diamond'),
  6: t('Champion'),
};
export const LEVEL_ICONS: Record<Level, string> = { 1: '🥉', 2: '🥈', 3: '🥇', 4: '💠', 5: '💎', 6: '👑' };

export const ROUNDS_PER_MATCH = 3;
export const OFFER_SIZE = 5;

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 5 random categories, at least 2 of them map quizzes. */
export function randomOffer(): string[] {
  const maps = shuffle(PICKABLE.filter((c) => c.kind === 'map')).slice(0, 2);
  const rest = shuffle(PICKABLE.filter((c) => !maps.includes(c))).slice(0, OFFER_SIZE - 2);
  return shuffle([...maps, ...rest]).map((c) => c.id);
}

/** Match formats: random starting categories, then each player picks some. */
export interface Format {
  id: 'fair' | 'short' | 'long';
  label: string;
  presets: number;
  picks: number;
}
export const FORMATS: Format[] = [
  { id: 'fair', label: t('Fair · 4 rounds'), presets: 0, picks: 2 },
  { id: 'short', label: t('Short · 3 rounds'), presets: 1, picks: 1 },
  { id: 'long', label: t('Long · 5 rounds'), presets: 3, picks: 1 },
];
export const roundsFor = (presets: number, picks = 1) => presets + 2 * picks;

/** Random starting categories; with 3, at least one is a map. */
export function randomPresets(n: number): string[] {
  if (n <= 0) return [];
  if (n === 1) return [shuffle(PICKABLE)[0].id];
  const map = shuffle(PICKABLE.filter((c) => c.kind === 'map'))[0];
  const rest = shuffle(PICKABLE.filter((c) => c !== map)).slice(0, n - 1);
  return shuffle([map, ...rest]).map((c) => c.id);
}

/** Rising difficulty climbs two levels over the match, however many rounds it has. */
export function levelForRound(setting: DifficultySetting, round: number, total = 3): Level {
  if (setting.kind === 'fixed') return setting.level;
  const step = total <= 1 ? 0 : Math.floor((round * 2) / (total - 1) + 0.25);
  return Math.min(6, setting.start + step) as Level;
}

export function describeDifficulty(s: DifficultySetting): string {
  if (s.kind === 'fixed') return `${LEVEL_ICONS[s.level]} ${LEVEL_NAMES[s.level]}`;
  return t('Rising: {a} → {b}', { a: LEVEL_NAMES[s.start as Level], b: LEVEL_NAMES[Math.min(6, s.start + 2) as Level] });
}
