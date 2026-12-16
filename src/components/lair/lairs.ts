import type { BossId } from '../rigs/bosses';
import type { Level } from '../../lib/types';
import BarnTrail, { BARN_STOPS } from '../trails/BarnTrail';
import ClockTrail, { CLOCK_STOPS } from '../trails/ClockTrail';
import LabTrail, { LAB_STOPS } from '../trails/LabTrail';
import OperaTrail, { OPERA_STOPS } from '../trails/OperaTrail';
import type { Stop, TrailProps } from '../trails/Trail';

/** Each level is a place: its trail, its stops (camps), its boss. Levels without a lair yet use the old path. */
export interface LairInfo {
  title: string;
  start: string;
  boss: BossId;
  stops: Stop[];
  Trail: (p: TrailProps) => React.ReactElement;
}
export const LAIRS: Partial<Record<Level, LairInfo>> = {
  1: { title: 'The Old Barn', start: 'You sneak up to the old farm gate. It is locked with nothing but rust…', boss: 'owl', stops: BARN_STOPS, Trail: BarnTrail },
  2: { title: 'The Clocktower', start: 'Almost midnight in the old town. Not a soul in the square… except you.', boss: 'fox', stops: CLOCK_STOPS, Trail: ClockTrail },
  3: { title: 'The Haunted Opera', start: 'The doors of the old opera house swing open. Empty seats. Dust. Someone is playing the organ…', boss: 'maestro', stops: OPERA_STOPS, Trail: OperaTrail },
  4: { title: 'The Sunken Lab', start: 'Deep down. Cold, dark water. Far above, a glass dome glows green…', boss: 'octopus', stops: LAB_STOPS, Trail: LabTrail },
};
/** The boss rig of a level (every level has one, lair or not). */
export const BOSS_OF: Record<Level, BossId> = { 1: 'owl', 2: 'fox', 3: 'maestro', 4: 'octopus', 5: 'bear', 6: 'dragon' };
