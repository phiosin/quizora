/**
 * Quiz questions that are mostly local knowledge (one country's politics, TV, league details…).
 * Quizora is for a broad Western audience, so these never come before Platinum, and then
 * at most one per round. Odd One Out, timelines and so on are kept global in their data.
 */
export const REGIONAL = new Set([
  // Germany
  'rsyO5Yy', 'jYUD794', 'KwSpYQ2', 'vij7RO6', 'vXwFBU-', 'dZSWGCx', 'n89iPkN', 'SGDtjCc', 'ZnIgA4t', '7wc8xJH', 'DjXSkn9',
  'DKf260Z', 'g7gqRyT', '1xj1Al0', 'BJwB_Bg', '0SY-O65', 'YQSDXP6', 'UJyL5qQ', 'vRlLjih', 'texZ8kw', 'AZL-MSL', 'lvllIRN',
  't0-HO3f', 'etlB31x', 'B4bC5xW', '8Pb9VlK', '9TYVGWz', '-i3Cynk', 'KEFzLy6', 'PQuIWdj', 'L3mJYLC', 'Qy0eaPl', 'W7sh8KR',
  '6f8ZE0j', '5tj5yRb', 'DzUgqrT', 'Fmr68QA', 'vieit7-',
  // Spain
  'jwWV2ZL', 'ZBk08iQ', 'kHx7HnH', 'kiBqLbz', 'dfPzubs', 'TFQPiIx', 'c6cIyGF', '-JnZK7w', 'z6TOqm3', '2QU-v47', '6yAdiiF',
  'Bqe3xDL', 'C3YIs7t', '-8CKpuM', 'pgrPSXk', '-s9HAOa', 'b4uj2Gc', 'rxGavwj', 'MtI8j5R', 'TYQYXAa', 'EOP-FO1', 'w2hVv0C',
  'uC4kZex', 'd08kBtv', '8lIIl1i', 'qUrUWXj', 'LIhUmIv', '3j9jy_s', 'MwSDMzy', 'HACXKCI', 'bVA8tqn', '9-9Ml-9', 'c-GCkg5',
  'eMhEO79', '3mXgtOl', 'oJvBDZm',
  // USA
  's94eUfm', 'djTjvVj', 'b7CIrAb',
]);

/** Regional questions start at Platinum. */
export const REGIONAL_FROM = 4;

/** Timeline sets about one country: only with "Chrono: Germany" and the like, never in global mixes before Platinum. */
export const NATIONAL_SETS = new Set(['de', 'us', 'uk', 'es', 'fr']);
/** Timeline events in the theme sets that are mostly known in one country. */
export const REGIONAL_EVENTS = new Set([
  'football-fc-bayern-munich-founded',
  'football-bundesliga-kicks-off',
  'football-bierhoff-s-golden-goal',
  'pop-nicole-wins-eurovision',
  'pop-lena-wins-eurovision',
]);
