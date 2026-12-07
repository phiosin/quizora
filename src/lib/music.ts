import { pick, t } from './i18n';
import { pickFresh } from './seen';
import type { Level, MusicQuestion } from './types';

/**
 * A clip: Apple's 30-second preview (iTunes Search API), streamed from Apple, never stored by us.
 * Songs are answered with "title – artist", soundtracks with the film / series / game.
 */
export interface MusicClip {
  id: string;
  kind: 'song' | 'film' | 'tv' | 'game';
  tier: 1 | 2 | 3;
  artist?: string;
  title?: string;
  answer?: { en: string; de: string; es: string };
  track: number;
  preview: string;
  link: string;
  art: string;
}

let cache: Promise<MusicClip[]> | null = null;
export function loadMusic(): Promise<MusicClip[]> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/music.json`).then((r) => {
    if (!r.ok) throw new Error('Could not load the music. Please try again.');
    return r.json();
  });
  return cache;
}

/** How the answer is shown. */
export const clipLabel = (c: MusicClip) => (c.kind === 'song' ? `${c.title} – ${c.artist}` : pick(c.answer!));
export const clipAsk = (c: MusicClip) =>
  c.kind === 'song'
    ? t('Which song is this?')
    : c.kind === 'film'
      ? t('Which film is this music from?')
      : c.kind === 'tv'
        ? t('Which series is this theme from?')
        : t('Which game is this music from?');

/** Apple preview links can change: ask Apple for the current one. */
export async function freshPreview(track: number): Promise<string | null> {
  try {
    const r = await fetch(`https://itunes.apple.com/lookup?id=${track}&country=de`);
    const j = await r.json();
    return j.results?.[0]?.previewUrl ?? null;
  } catch {
    return null;
  }
}

export const MUSIC_COUNT = 8;
/** Seconds of music you hear, per level. */
export const MUSIC_SNIPPET = [0, 12, 10, 8, 6, 5, 4];
/** Seconds to answer (the clip plays meanwhile). */
export const MUSIC_TIME = [0, 20, 18, 16, 14, 12, 10];
const TIERS: number[][] = [[], [1], [1, 2], [1, 2], [2, 1], [2, 3], [3, 2]];

export async function pickMusic(level: Level): Promise<MusicQuestion[]> {
  const all = await loadMusic();
  const [main, side] = TIERS[level];
  let pool = all.filter((c) => c.tier === main || c.tier === side);
  if (pool.length < MUSIC_COUNT) pool = all;
  const chosen = pickFresh(pool, MUSIC_COUNT, (c) => c.id, 'music', (c) => (c.tier === main ? 0 : 0.8));
  return chosen.map((c) => {
    // Wrong options of the same kind (songs with songs, films with films…)
    const same = all.filter((o) => o.id !== c.id && (o.kind === 'song') === (c.kind === 'song') && (c.kind === 'song' || o.kind === c.kind));
    const others = (same.length >= 3 ? same : all.filter((o) => o.id !== c.id)).sort(() => Math.random() - 0.5).slice(0, 3);
    const opts = [c, ...others].sort(() => Math.random() - 0.5).map((o) => o.id);
    return { clip: c.id, opts, answer: opts.indexOf(c.id) };
  });
}

