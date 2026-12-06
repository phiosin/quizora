import type { Level } from './types';

/**
 * Border Hop stories. Historical ones have fixed start and finish countries;
 * the fun ones fit any pair ({from} and {to} are filled in).
 */
export interface HistoryRoute {
  from: string;
  to: string;
  text: string;
  levels: [Level, Level];
}

export const HISTORY: HistoryRoute[] = [
  // ---- Europe ----
  { from: 'esp', to: 'ita', levels: [1, 2], text: 'Hannibal sets out from Spain with 37 war elephants to attack Rome. Find his shortest way to Italy!' },
  { from: 'deu', to: 'esp', levels: [1, 2], text: 'A German pilgrim walks the Camino all the way to Santiago de Compostela in Spain. Which way?' },
  { from: 'deu', to: 'ita', levels: [1, 3], text: 'Goethe sneaks away from Weimar on his famous journey to Italy. Plan his route!' },
  { from: 'pol', to: 'fra', levels: [1, 3], text: 'Young Chopin leaves Poland for good and heads for Paris. Which countries does his coach cross?' },
  { from: 'fra', to: 'rus', levels: [2, 4], text: 'Napoleon marches his Grande Armée on Moscow. Help him find the shortest way to Russia (it won’t end well).' },
  { from: 'deu', to: 'rou', levels: [2, 4], text: 'A drop of water starts in the Black Forest and follows the Danube to the delta in Romania. Which countries does it flow past?' },
  { from: 'ita', to: 'nld', levels: [3, 5], text: 'The Duke of Alba marches Spanish troops along the "Spanish Road" from Italy to the Netherlands. Which way?' },
  { from: 'tur', to: 'aut', levels: [3, 5], text: 'The Ottoman army marches from Constantinople to besiege Vienna. Find the shortest way to Austria.' },
  { from: 'hun', to: 'fra', levels: [3, 5], text: 'Attila the Hun leaves the Hungarian plains to invade Gaul. Which countries lie on his way to France?' },
  { from: 'che', to: 'rus', levels: [3, 5], text: 'Lenin boards a sealed train in Zurich to start a revolution in Russia. Find the shortest way!' },
  { from: 'fra', to: 'tur', levels: [4, 6], text: 'All aboard the Orient Express! It runs from Paris to Istanbul. Which countries does it cross?' },
  // ---- Asia ----
  { from: 'irn', to: 'ind', levels: [2, 4], text: 'Alexander the Great has conquered Persia and now wants India. Show his army the way!' },
  { from: 'chn', to: 'irn', levels: [2, 4], text: 'A Silk Road caravan loads silk in China and sells it in Persia (Iran). Which way do the camels go?' },
  { from: 'mng', to: 'uzb', levels: [3, 5], text: 'Genghis Khan rides out of Mongolia to punish the Khwarezm Empire in Uzbekistan. Find the fastest way!' },
  { from: 'sau', to: 'ind', levels: [3, 5], text: 'After his pilgrimage to Mecca, Ibn Battuta travels on to Delhi. Help him reach India.' },
  { from: 'afg', to: 'sau', levels: [3, 5], text: 'Pilgrims from Afghanistan set off on the Hajj to Mecca. Which countries do they cross to reach Saudi Arabia?' },
  { from: 'irn', to: 'npl', levels: [3, 5], text: 'It’s the 1970s and a VW bus full of hippies is driving the Hippie Trail to Kathmandu. From Iran, which way?' },
  { from: 'mng', to: 'idn', levels: [4, 6], text: 'Kublai Khan’s Mongols want to attack Java in Indonesia. Help them find the shortest way overland!' },
  // ---- Africa ----
  { from: 'mar', to: 'sen', levels: [2, 4], text: 'The Dakar Rally roars south from Morocco to Dakar in Senegal. Plan the route!' },
  { from: 'mar', to: 'egy', levels: [2, 4], text: 'Young Ibn Battuta leaves Tangier, Morocco, on his first big journey to Egypt. Which way?' },
  { from: 'mli', to: 'egy', levels: [3, 5], text: 'Mansa Musa, the richest man in history, travels from Mali to Cairo with so much gold he crashes its price. Find his way!' },
  { from: 'uga', to: 'egy', levels: [3, 5], text: 'Follow the Nile from Lake Victoria in Uganda all the way to the sea in Egypt.' },
  { from: 'ago', to: 'moz', levels: [3, 5], text: 'David Livingstone crosses Africa from the Atlantic in Angola to the Indian Ocean in Mozambique. Which way?' },
  { from: 'zaf', to: 'egy', levels: [5, 6], text: 'Cecil Rhodes dreams of a railway from the Cape to Cairo. Lay the tracks through the fewest countries!' },
  // ---- Americas ----
  { from: 'mex', to: 'can', levels: [1, 3], text: 'Monarch butterflies fly from Mexico to Canada every spring. Which way do they flutter?' },
  { from: 'arg', to: 'ven', levels: [2, 4], text: 'Young Che Guevara rides his motorcycle from Argentina to Venezuela. Find the shortest ride!' },
  { from: 'ven', to: 'bol', levels: [2, 4], text: 'Simón Bolívar sets out from Venezuela to free the country that will be named after him: Bolivia. Which way?' },
  { from: 'usa', to: 'pan', levels: [4, 6], text: 'Workers head from the USA to Panama to dig the canal. Drive them there overland!' },
  { from: 'usa', to: 'arg', levels: [5, 6], text: 'Drive the Pan-American Highway from the USA all the way to Argentina. Which countries do you pass?' },
];

/** Made-up stories for any pair of countries. */
export const FUN: string[] = [
  'Taylor Swift plays {from} tonight and {to} tomorrow night. Find the fastest road for the tour bus!',
  'A homing pigeon got lost in {from}. Guide it home to {to}, flying only over land.',
  'Your football team’s bus leaves {from} for the cup final in {to}. Which countries does it cross?',
  'A runaway goat escaped in {from} and is heading for {to}. Track its shortest path!',
  'Santa’s reindeer are grounded! Deliver the presents from {from} to {to} by sleigh, over land.',
  'The Olympic torch is carried from {from} to {to}. Which countries does it pass through?',
  'Two pen pals: one lives in {from}, the other in {to}. Plan the shortest visit by train.',
  'A cyclist rides from {from} to {to} for charity. Plan the shortest ride!',
  'A pizza ordered in {to} is baked in {from}. Get it there while it’s still warm!',
  'You hitchhike from {from} to {to} with no boats allowed. Which countries do you thumb through?',
  'A lost suitcase was sent to {from} instead of {to}. Help it find its way.',
  'Grandma is driving her camper van from {from} to {to}. Give her the shortest route!',
];

export const funStory = (from: string, to: string) =>
  FUN[Math.floor(Math.random() * FUN.length)].replace('{from}', from).replace('{to}', to);
