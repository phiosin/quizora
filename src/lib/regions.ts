import type { Level } from './types';

/**
 * Areas of the world, matched to difficulty: well-known places at Bronze,
 * the parts most people struggle with (Central Africa, Arabia, the Hindu Kush) at the top.
 * Used by the countries map quiz and Border Hop.
 */
export interface Region {
  id: string;
  name: string;
  /** Map file the region is drawn on. */
  map: string;
  /** Lowest and highest level the region is used at. */
  levels: [Level, Level];
  /** Country ids (cca3, lowercase); undefined = every country on the map. */
  members?: string[];
  /** Only for Border Hop (so a low level has enough areas for three fresh routes), not the map quiz. */
  hopOnly?: boolean;
}

const w = (s: string) => s.split(' ');

export const REGIONS: Region[] = [
  { id: 'west-europe', name: 'Western Europe', map: 'europe-countries', levels: [1, 2], members: w('fra deu esp prt ita che aut bel nld lux pol cze dnk gbr irl nor swe fin') },
  { id: 'central-europe', name: 'Central & Eastern Europe', map: 'europe-countries', levels: [1, 2], hopOnly: true, members: w('deu pol cze svk aut hun rou bgr srb hrv svn ita grc ukr blr ltu lva est') },
  { id: 'americas', name: 'The Americas', map: 'americas-countries', levels: [1, 2], members: w('usa can mex bra arg chl per col ven bol ecu pry ury cub') },
  { id: 'europe', name: 'Europe', map: 'europe-countries', levels: [2, 4] },
  { id: 'south-america', name: 'South America', map: 'americas-countries', levels: [2, 3], members: w('arg bra chl per bol col ven ecu pry ury guy sur') },
  { id: 'east-asia', name: 'East & South Asia', map: 'asia-countries', levels: [2, 4], members: w('chn jpn kor prk mng ind pak bgd npl btn lka mmr tha lao khm vnm mys idn phl twn') },
  { id: 'balkans', name: 'The Balkans', map: 'europe-countries', levels: [3, 5], members: w('svn hrv bih srb unk mne alb mkd grc bgr rou hun mda') },
  { id: 'central-america', name: 'Central America & Caribbean', map: 'americas-countries', levels: [3, 5], members: w('mex gtm blz slv hnd nic cri pan col cub hti dom jam bhs tto') },
  { id: 'north-africa', name: 'North Africa', map: 'africa-countries', levels: [3, 4], members: w('mar dza tun lby egy sdn tcd ner mli mrt') },
  { id: 'southeast-asia', name: 'Southeast Asia', map: 'asia-countries', levels: [3, 5], members: w('mmr tha lao khm vnm mys idn phl sgp brn tls chn bgd') },
  { id: 'middle-east', name: 'Middle East & Arabia', map: 'asia-countries', levels: [4, 6], members: w('sau yem omn are qat kwt bhr irq jor syr isr lbn irn pse') },
  { id: 'asia', name: 'Asia', map: 'asia-countries', levels: [4, 6] },
  { id: 'west-africa', name: 'West Africa', map: 'africa-countries', levels: [4, 6], members: w('sen gmb gnb gin sle lbr civ gha tgo ben bfa mli nga ner mrt cmr') },
  { id: 'east-africa', name: 'East & Southern Africa', map: 'africa-countries', levels: [4, 6], members: w('eth eri dji som ken uga tza rwa bdi moz mwi zmb zwe bwa nam zaf lso swz ago mdg') },
  { id: 'central-africa', name: 'Central Africa', map: 'africa-countries', levels: [5, 6], members: w('cmr caf tcd cog cod gab gnq ssd uga rwa bdi ago zmb sdn') },
  { id: 'hindu-kush', name: 'Hindu Kush & Central Asia', map: 'asia-countries', levels: [5, 6], members: w('afg pak tjk uzb tkm kgz kaz irn chn ind mng') },
  { id: 'caucasus', name: 'Caucasus & Iran', map: 'asia-countries', levels: [5, 6], members: w('geo arm aze irn irq tkm') },
  { id: 'africa', name: 'Africa', map: 'africa-countries', levels: [5, 6] },
  { id: 'world', name: 'The World', map: 'world-countries', levels: [6, 6] },
];

export const regionsFor = (level: Level) => REGIONS.filter((r) => level >= r.levels[0] && level <= r.levels[1]);

/** Capitals: which continents (as named in the capitals data) each level draws from. */
export const CAPITAL_REGIONS: Record<Level, { name: string; regions: string[] }[]> = {
  1: [{ name: 'Europe', regions: ['Europe'] }, { name: 'The Americas', regions: ['Americas'] }],
  2: [{ name: 'Europe', regions: ['Europe'] }, { name: 'Europe & the Americas', regions: ['Europe', 'Americas'] }],
  3: [{ name: 'The Americas', regions: ['Americas'] }, { name: 'Asia', regions: ['Asia'] }],
  4: [{ name: 'Asia', regions: ['Asia'] }, { name: 'Africa', regions: ['Africa'] }],
  5: [{ name: 'Africa', regions: ['Africa'] }, { name: 'Asia & Oceania', regions: ['Asia', 'Oceania'] }],
  6: [{ name: 'The World', regions: [] }],
};
