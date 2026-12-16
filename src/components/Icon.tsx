import { ICONS, type IconName } from '../assets/icons';
import { BOSSES, type BossName } from '../assets/bosses';
import type { Category } from '../lib/categories';
import type { Level } from '../lib/types';
import { GAMES, type GameInfo, type GameKey } from '../lib/journey';

/** One of our hand-drawn line icons, in the current text colour (accent parts in --accent). */
export function Icon({ name, size = 24, className = '', title }: { name: IconName; size?: number; className?: string; title?: string }) {
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}

/** A boss portrait in its medallion. */
export function BossFace({ name, size = 96, className = '' }: { name: BossName; size?: number; className?: string }) {
  return (
    <svg
      className={`boss-face ${className}`}
      viewBox="0 0 160 160"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      dangerouslySetInnerHTML={{ __html: BOSSES[name] }}
    />
  );
}

export const levelIcon = (l: Level) => `level-${l}` as IconName;

const THEME_ICON: Record<string, IconName> = {
  history: 'history',
  health: 'health',
  mint: 'mint',
  politics: 'politics',
  football: 'football',
  gaming: 'gaming',
  geography: 'geography',
  pop: 'pop',
  sport: 'sport',
  arts: 'arts',
};

/** The icon of a category (game type, or its theme for quiz-type games). */
export function catIcon(c: Pick<Category, 'id' | 'kind' | 'trivia'>): IconName {
  const theme = c.trivia ? THEME_ICON[c.trivia] : undefined;
  switch (c.kind as string) {
    case 'map':
      return c.id === 'map-us' ? 'us-states' : c.id === 'map-rivers' ? 'rivers' : 'map';
    case 'path':
      return 'path';
    case 'chrono':
      return 'chrono';
    case 'capitals':
      return 'capitals';
    case 'trivia':
      return theme ?? 'mixed';
    case 'cascade':
      return 'cascade';
    case 'odd':
      return 'odd';
    case 'music':
      return 'music';
    case 'year':
      return 'year';
    case 'first':
      return 'first';
    case 'sudden':
      return 'sudden';
    case 'blitz':
      return 'blitz';
    case 'image':
      return 'image';
    case 'number':
      return 'star';
    case 'rank':
      return 'medal';
    case 'pairs':
      return 'link';
    case 'bank':
      return ({ 'bk-tf': 'check', 'bk-quote': 'quill', 'bk-hilo': 'shuffle', 'bk-flags': 'flag', 'bk-logos': 'stamp', 'bk-zoom': 'info', 'bk-whoami': 'user' } as Record<string, IconName>)[c.id] ?? 'trivia';
  }
  return 'trivia';
}

/** Icon for a category, ready to drop into JSX. */
export const CatIcon = ({ c, size }: { c: Pick<Category, 'id' | 'kind' | 'trivia'>; size?: number }) => <Icon name={catIcon(c)} size={size} />;

/** Icons of the Journey's games. */
export const GAME_ICON: Record<GameKey, IconName> = {
  timeline: 'chrono',
  hop: 'path',
  map: 'map',
  quiz: 'trivia',
  year: 'year',
  first: 'first',
  image: 'image',
  music: 'music',
  odd: 'odd',
  cascade: 'cascade',
  sudden: 'sudden',
  capitals: 'capitals',
  blitz: 'blitz',
  specials: 'rivers',
  truefalse: 'check',
  quote: 'quill',
  hilo: 'shuffle',
  flags: 'flag',
  logos: 'stamp',
  zoom: 'info',
  whoami: 'user',
  closecall: 'star',
  rank: 'medal',
  pairs: 'link',
};

/** Each level's boss portrait. */
export const BOSS_FACE: Record<Level, BossName> = { 1: 'owl', 2: 'fox', 3: 'maestro', 4: 'octopus', 5: 'bear', 6: 'dragon' };

/** Icon of a Journey game, from its info record. */
export const gameIconOf = (info: GameInfo): IconName => GAME_ICON[(Object.keys(GAMES) as GameKey[]).find((k) => GAMES[k] === info) ?? 'quiz'];
