import NumberRound from './NumberRound';
import RankRound from './RankRound';
import PairsRound from './PairsRound';
import { CatIcon, Icon, levelIcon } from '../components/Icon';
import { useEffect, useState } from 'react';
import { catById, LEVEL_NAMES } from '../lib/categories';
import { loadChrono, loadMap, localizeChoice } from '../lib/generate';
import { markSeen } from '../lib/seen';
import { bankSeenIds } from '../lib/banks';
import type { ChronoEvent, MapData, RoundResult, RoundSpec } from '../lib/types';
import { sfx } from '../lib/sound';
import { t, tn } from '../lib/i18n';
import { loadCascade, type CascadeSet } from '../lib/cascade';
import CascadeRound, { CASCADE_POINTS } from './CascadeRound';
import ChoiceRound from './ChoiceRound';
import { loadMusic, type MusicClip } from '../lib/music';
import MusicRound from './MusicRound';
import ChronoRound, { CHRONO_POINTS } from './ChronoRound';
import MapLocateRound from './MapLocateRound';
import MapTypeRound from './MapTypeRound';
import PathRound, { PATH_MAX } from './PathRound';
import YearRound from './YearRound';
import FirstRound from './FirstRound';
import { makeResumeStore, ResumeCtx, type ResumeStore } from '../lib/resume';

interface Props {
  spec: RoundSpec;
  title?: string;
  onStart?: () => void;
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
  onBack: () => void;
  /** Keep progress on the phone under this key, so a reload can pick the round up again. */
  resumeKey?: string;
  /** The round was started before: continue it instead of showing the intro. */
  resume?: boolean;
  /** Skip the intro and start as soon as everything has loaded (live duels start together). */
  autoStart?: boolean;
}

const HOW: Record<RoundSpec['type'], string> = {
  number: t('How tall, how many, how much? Slide to your guess and lock it in. Within 10 % scores 100, close still scores well.'),
  rank: t('Five things: tap them from the most to the least. 20 points for each one in its right place.'),
  pairs: t('Tap something on the left, then its partner on the right. 25 points for every right pair.'),
  year: t('An event appears. Slide to the year you think it happened and lock it in. Spot on scores 100, close still scores well.'),
  first: t('Two events: tap the one that happened first. Faster answers score more.'),
  'map-type': t('Some places are highlighted in red. Type their names in English, German or Spanish: typos are mostly forgiven. Wrong guesses cost points; finishing early earns a time bonus.'),
  'map-locate': t('A name appears. Tap it on the map (pinch or use +/− to zoom). Three tries per place: the first try scores most.'),
  choice: t('Pick the right answer. Faster answers score more.'),
  chrono: t('Events appear one at a time. Drag each card onto the timeline (or tap a gap, then "Place it here") where you think it belongs. Once placed, its year is shown to help with the next ones. {points} points for every card in the right place.', { points: CHRONO_POINTS }),
  music: t('You hear a few seconds of a song or a soundtrack. Pick what it is: faster answers score more. 🔊 Sound on!'),
  cascade: t('Step 1 asks for one answer, step 2 for two, and so on up to six. Type them in English, German or Spanish: any correct answer counts. {points} points per answer, plus a bonus for every complete step.', { points: CASCADE_POINTS }),
  path: t('Get from one purple country to the other over land. Type the countries in between (English, German or Spanish). You only learn at the end which ones were on a fastest route. Up to {points} points per route, minus a little for every extra guess.', { points: PATH_MAX }),
};

function headline(spec: RoundSpec, map: MapData | null) {
  const line = map?.kind === 'line';
  switch (spec.type) {
    case 'year':
      return tn(spec.events.length, 'Guess the year of {n} event', 'Guess the year of {n} events');
    case 'first':
      return tn(spec.pairs.length, '{n} pair', '{n} pairs');
    case 'music':
      return tn(spec.questions.length, '{n} clip', '{n} clips');
    case 'cascade':
      return t('Name 1, then 2, … up to {n}', { n: spec.steps[spec.steps.length - 1]?.n ?? 6 });
    case 'number':
      return tn(spec.items.length, '{n} guess', '{n} guesses');
    case 'rank':
      return tn(spec.sets.length, 'Rank {n} set', 'Rank {n} sets');
    case 'pairs':
      return tn(spec.sets.length, 'Match {n} set of pairs', 'Match {n} sets of pairs');
    case 'choice':
      if (spec.mode === 'sudden') return t('One wrong answer and it’s over');
      if (spec.mode === 'blitz') return t('{n} seconds, as many as you can', { n: spec.blitzTime ?? 60 });
      return tn(spec.questions.length, '{n} question', '{n} questions');
    case 'chrono':
      return tn(spec.events.length - 1, 'Put {n} event in order', 'Put {n} events in order');
    case 'path':
      return tn(spec.puzzles.length, 'Connect {n} pair of countries', 'Connect {n} pairs of countries');
    case 'map-type':
      return line
        ? tn(spec.items.length, 'Name {n} highlighted river', 'Name {n} highlighted rivers')
        : tn(spec.items.length, 'Name {n} highlighted place', 'Name {n} highlighted places');
    default:
      return line
        ? tn(spec.items.length, 'Find {n} river on the map', 'Find {n} rivers on the map')
        : tn(spec.items.length, 'Find {n} place on the map', 'Find {n} places on the map');
  }
}

export default function RoundPlayer({ spec, title, onStart, onEnd, onContinue, onBack, resumeKey, resume, autoStart }: Props) {
  const cat = catById(spec.category);
  const [map, setMap] = useState<MapData | null>(null);
  const [events, setEvents] = useState<ChronoEvent[] | null>(null);
  const [err, setErr] = useState('');
  const [choice, setChoice] = useState<Extract<RoundSpec, { type: 'choice' }> | null>(null);
  const [store, setStore] = useState<ResumeStore | null>(() => (resumeKey && resume ? makeResumeStore(resumeKey, true) : null));
  const [started, setStarted] = useState(!!store);
  const [sets, setSets] = useState<Map<string, CascadeSet> | null>(null);
  const [clips, setClips] = useState<Map<string, MusicClip> | null>(null);

  useEffect(() => {
    const fail = (e: Error) => setErr(String(e.message ?? e));
    if (spec.type === 'choice') localizeChoice(spec.questions).then((questions) => setChoice({ ...spec, questions }), fail);
    else if (spec.type === 'chrono' || spec.type === 'year' || spec.type === 'first') loadChrono().then(setEvents, fail);
    else if (spec.type === 'music') loadMusic().then((all) => setClips(new Map(all.map((c) => [c.id, c]))), fail);
    else if (spec.type === 'cascade') loadCascade().then((all) => setSets(new Map(all.map((s) => [s.id, s]))), fail);
    else if (spec.type === 'number' || spec.type === 'rank' || spec.type === 'pairs') return;
    else loadMap(spec.map).then(setMap, fail);
  }, [spec]);

  const ready = spec.type === 'number' || spec.type === 'rank' || spec.type === 'pairs' ? true : spec.type === 'choice' ? !!choice : spec.type === 'chrono' || spec.type === 'year' || spec.type === 'first' ? !!events : spec.type === 'cascade' ? !!sets : spec.type === 'music' ? !!clips : !!map;

  function begin() {
    sfx.start();
    onStart?.();
    if (spec.type === 'choice') markSeen('trivia', spec.questions.flatMap((q) => (q.t ? [q.t] : [])));
    if (spec.type === 'choice') markSeen('bank', bankSeenIds(spec.questions));
    if (spec.type === 'chrono' || spec.type === 'year') markSeen('chrono', spec.events);
    if (spec.type === 'first') markSeen('chrono', spec.pairs.flat());
    if (spec.type === 'music') markSeen('music', spec.questions.map((q) => q.clip));
    if (spec.type === 'cascade') markSeen('cascade', spec.steps.map((s) => s.set));
    if (spec.type === 'number') markSeen('bank', spec.items.map((x) => `close:${x.set}`));
    if (spec.type === 'rank') markSeen('bank', spec.sets.map((x) => `rank:${x.set}`));
    if (spec.type === 'pairs') markSeen('bank', spec.sets.map((x) => `pairs:${x.id}`));
    if (resumeKey) setStore(makeResumeStore(resumeKey, false));
    setStarted(true);
  }
  useEffect(() => {
    if (autoStart && ready && !started) begin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, ready]);

  if (!started) {
    return (
      <div className="screen">
        <button className="back" onClick={onBack}>
          {t('← Back')}
        </button>
        <div className="card center intro">
          {title && <div className="muted">{title}</div>}
          <div className="intro-emoji"><CatIcon c={cat} size={72} /></div>
          <h2>{cat.name}</h2>
          <div className={`level-badge l${spec.level}`}>
            <Icon name={levelIcon(spec.level)} size={18} /> {LEVEL_NAMES[spec.level]}
          </div>
          {'region' in spec && spec.region && <div className="intro-region"><Icon name="map" size={16} /> {t(spec.region)}</div>}
          <p className="how">
            <strong>{headline(spec, map)}</strong>
            <br />
            {spec.type === 'choice' && spec.mode === 'sudden'
              ? t('Questions from every theme keep coming, a little harder as you go. Every right answer in a row is worth more. The first wrong answer (or running out of time) ends the round.')
              : spec.type === 'choice' && spec.mode === 'blitz'
                ? t('One clock for the whole round. Answer as many questions as you can: 100 points per right answer, wrong ones only cost time.')
                : HOW[spec.type]}
            {spec.type === 'chrono' && (
              <>
                <br />
                {t('{n} seconds per card', { n: spec.perCard })}
              </>
            )}
            {(spec.type === 'map-type' || spec.type === 'map-locate' || spec.type === 'path') && (
              <>
                <br />
                {t('Time limit: {n} min', { n: Math.round((spec.timeLimit / 60) * 10) / 10 })}
              </>
            )}
          </p>
          {err && <p className="error">{err}</p>}
          <button
            className="btn primary wide big"
            disabled={!ready}
            data-sfx="off"
            onClick={begin}
          >
            {ready ? t('Start!') : t('Loading…')}
          </button>
          {onStart && <p className="muted small">{t('You can only play each round once: once you start, it counts.')}</p>}
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="screen">
        <p className={err ? 'error center' : 'muted center'}>{err || t('Loading…')}</p>
      </div>
    );
  }

  return <ResumeCtx.Provider value={store}>{round()}</ResumeCtx.Provider>;

  function round() {
    if (spec.type === 'year') return <YearRound spec={spec} events={events!} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'first') return <FirstRound spec={spec} events={events!} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'music') return <MusicRound spec={spec} clips={clips!} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'cascade') return <CascadeRound spec={spec} sets={sets!} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'choice') return <ChoiceRound spec={choice!} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'number') return <NumberRound spec={spec} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'rank') return <RankRound spec={spec} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'pairs') return <PairsRound spec={spec} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'chrono') return <ChronoRound spec={spec} events={events!} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'path') return <PathRound spec={spec} map={map!} onEnd={onEnd} onContinue={onContinue} />;
    if (spec.type === 'map-type') return <MapTypeRound spec={spec} map={map!} onEnd={onEnd} onContinue={onContinue} />;
    return <MapLocateRound spec={spec} map={map!} onEnd={onEnd} onContinue={onContinue} />;
  }
}
