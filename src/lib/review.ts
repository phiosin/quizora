import { createContext, useContext } from 'react';
import { supa as sb } from './backend';
import { lang } from './i18n';
import { getProfile } from './profile';
import type { ChoiceQuestion, RoundSpec } from './types';

/**
 * Review mode: after each question the player keeps or removes it and may add a note.
 * Votes go to the feedback table; when that fails (offline, local mode) they wait on the phone and go later.
 */
export interface Vote {
  game: string;
  category?: string;
  item: string;
  verdict: 'keep' | 'remove';
  note?: string;
  question?: unknown;
}

const QUEUE = 'quizora:review-queue';

const queued = (): object[] => {
  try {
    return JSON.parse(localStorage.getItem(QUEUE) ?? '[]');
  } catch {
    return [];
  }
};
const setQueue = (rows: object[]) => localStorage.setItem(QUEUE, JSON.stringify(rows.slice(-500)));

/** Saves a vote. Returns true once it reached the server, false if it waits on the phone. */
export async function sendVote(v: Vote): Promise<boolean> {
  const p = getProfile();
  const row = { player_id: p.id, player_name: p.name || null, game: v.game, category: v.category ?? null, item: v.item, verdict: v.verdict, note: v.note?.trim().slice(0, 500) || null, lang: lang(), question: v.question ?? null };
  const rows = [...queued(), row];
  if (!sb) {
    setQueue(rows);
    return false;
  }
  const { error } = await sb.from('feedback').insert(rows);
  if (error) {
    setQueue(rows);
    return false;
  }
  setQueue([]);
  return true;
}

export interface FeedbackRow extends Required<Omit<Vote, 'note' | 'category'>> {
  id: number;
  created_at: string;
  player_name: string | null;
  category: string | null;
  note: string | null;
  lang: string | null;
}
/** All votes, newest first (for the Studio). */
export async function loadFeedback(): Promise<FeedbackRow[] | null> {
  if (!sb) return null;
  const { data, error } = await sb.from('feedback').select('*').order('created_at', { ascending: false }).limit(2000);
  return error ? null : (data as FeedbackRow[]);
}

/** A stable id for a multiple-choice question. */
export function choiceItem(q: ChoiceQuestion): string {
  if (q.bk) return `${q.bk.g}:${q.bk.id}`;
  if (q.t) return `trivia:${q.t}`;
  if (q.odd) return `odd:${q.odd}`;
  if (q.cap) return `cap:${q.cap.id}${q.cap.rev ? ':rev' : ''}`;
  if (q.pic) return `img:${q.pic}`;
  return `text:${q.text.slice(0, 120)}`;
}

/** Stable ids for a whole round that isn't multiple choice (one vote covers the set). */
export function roundItem(spec: RoundSpec): string {
  switch (spec.type) {
    case 'number':
      return `close:${spec.items.map((x) => `${x.set}/${x.id}`).join(',')}`;
    case 'rank':
      return `rank:${spec.sets.map((x) => x.set).join(',')}`;
    case 'pairs':
      return `pairs:${spec.sets.map((x) => x.id).join(',')}`;
    case 'chrono':
    case 'year':
      return `${spec.type}:${spec.events.join(',')}`;
    case 'first':
      return `first:${spec.pairs.map((p) => p.join('/')).join(',')}`;
    case 'music':
      return `music:${spec.questions.map((q) => q.clip).join(',')}`;
    case 'cascade':
      return `cascade:${spec.steps.map((s) => s.set).join(',')}`;
    case 'path':
      return `path:${spec.puzzles.map((p) => JSON.stringify(p)).join(',').slice(0, 300)}`;
    case 'map-type':
    case 'map-locate':
      return `${spec.type}:${spec.map}:${spec.items.join(',')}`;
    case 'choice':
      return `choice:${spec.questions.map(choiceItem).join(',')}`;
  }
}

/** Set in review mode: multiple-choice rounds pause after each answer for a vote. */
export const ReviewCtx = createContext<{ game: string; category: string } | null>(null);
export const useReview = () => useContext(ReviewCtx);
