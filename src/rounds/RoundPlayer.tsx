import { useEffect, useState } from 'react';
import { catById, LEVEL_ICONS, LEVEL_NAMES } from '../lib/categories';
import { loadChrono, loadMap } from '../lib/generate';
import type { ChronoEvent, MapData, RoundResult, RoundSpec } from '../lib/types';
import { sfx } from '../lib/sound';
import ChoiceRound from './ChoiceRound';
import ChronoRound, { CHRONO_POINTS } from './ChronoRound';
import MapLocateRound from './MapLocateRound';
import MapTypeRound from './MapTypeRound';
import PathRound, { PATH_MAX } from './PathRound';

interface Props {
  spec: RoundSpec;
  title?: string;
  onStart?: () => void;
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
  onBack: () => void;
}

const HOW: Record<RoundSpec['type'], string> = {
  'map-type': 'Some places are highlighted in red. Type their names in English, German or Spanish: typos are mostly forgiven. Wrong guesses cost points; finishing early earns a time bonus.',
  'map-locate': 'A name appears. Tap it on the map (pinch or use +/− to zoom). Three tries per place: the first try scores most.',
  choice: 'Pick the right answer. Faster answers score more.',
  chrono: `Events appear one at a time. Drag each card onto the timeline (or tap a gap, then "Place it here") where you think it belongs. Once placed, its year is shown to help with the next ones. ${CHRONO_POINTS} points for every card in the right place.`,
  path: `Get from one purple country to the other over land. Type the countries in between (English, German or Spanish). Guesses turn green when they are on a shortest route. Up to ${PATH_MAX} points per route, minus a little for every extra guess.`,
};

function headline(spec: RoundSpec, map: MapData | null) {
  switch (spec.type) {
    case 'choice':
      return `${spec.questions.length} questions`;
    case 'chrono':
      return `Put ${spec.events.length - 1} events in order`;
    case 'path':
      return `Connect ${spec.puzzles.length} pairs of countries`;
    case 'map-type':
      return `Name ${spec.items.length} highlighted ${map?.kind === 'line' ? 'rivers' : 'places'}`;
    default:
      return `Find ${spec.items.length} ${map?.kind === 'line' ? 'rivers' : 'places'} on the map`;
  }
}

export default function RoundPlayer({ spec, title, onStart, onEnd, onContinue, onBack }: Props) {
  const cat = catById(spec.category);
  const [map, setMap] = useState<MapData | null>(null);
  const [events, setEvents] = useState<ChronoEvent[] | null>(null);
  const [err, setErr] = useState('');
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const fail = (e: Error) => setErr(String(e.message ?? e));
    if (spec.type === 'chrono') loadChrono().then(setEvents, fail);
    else if (spec.type !== 'choice') loadMap(spec.map).then(setMap, fail);
  }, [spec]);

  const ready = spec.type === 'choice' || (spec.type === 'chrono' ? !!events : !!map);

  if (!started) {
    return (
      <div className="screen">
        <button className="back" onClick={onBack}>
          ← Back
        </button>
        <div className="card center intro">
          {title && <div className="muted">{title}</div>}
          <div className="intro-emoji">{cat.emoji}</div>
          <h2>{cat.name}</h2>
          <div className={`level-badge l${spec.level}`}>
            {LEVEL_ICONS[spec.level]} {LEVEL_NAMES[spec.level]}
          </div>
          {'region' in spec && spec.region && <div className="intro-region">📍 {spec.region}</div>}
          <p className="how">
            <strong>{headline(spec, map)}</strong>
            <br />
            {HOW[spec.type]}
            {spec.type === 'chrono' && (
              <>
                <br />
                {spec.perCard} seconds per card
              </>
            )}
            {spec.type !== 'choice' && spec.type !== 'chrono' && (
              <>
                <br />
                Time limit: {Math.round((spec.timeLimit / 60) * 10) / 10} min
              </>
            )}
          </p>
          {err && <p className="error">{err}</p>}
          <button
            className="btn primary wide big"
            disabled={!ready}
            data-sfx="off"
            onClick={() => {
              sfx.start();
              onStart?.();
              setStarted(true);
            }}
          >
            {ready ? 'Start!' : 'Loading…'}
          </button>
          {onStart && <p className="muted small">You can only play each round once: once you start, it counts.</p>}
        </div>
      </div>
    );
  }

  if (spec.type === 'choice') return <ChoiceRound spec={spec} onEnd={onEnd} onContinue={onContinue} />;
  if (spec.type === 'chrono') return <ChronoRound spec={spec} events={events!} onEnd={onEnd} onContinue={onContinue} />;
  if (spec.type === 'path') return <PathRound spec={spec} map={map!} onEnd={onEnd} onContinue={onContinue} />;
  if (spec.type === 'map-type') return <MapTypeRound spec={spec} map={map!} onEnd={onEnd} onContinue={onContinue} />;
  return <MapLocateRound spec={spec} map={map!} onEnd={onEnd} onContinue={onContinue} />;
}
