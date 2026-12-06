import { useEffect, useMemo, useRef, useState } from 'react';
import MapView, { type ItemState } from '../components/MapView';
import { distances, loadGraph } from '../lib/generate';
import { sfx } from '../lib/sound';
import { fuzzyMatch } from '../lib/text';
import type { MapData, PathSpec, RoundResult } from '../lib/types';
import { fmtTime, useCountdown } from '../lib/useCountdown';

interface Props {
  spec: PathSpec;
  map: MapData;
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
}

/** Most points for one route, solved with no spare guesses used. */
export const PATH_MAX = 300;
/** Lost per extra guess; a solved route always earns at least PATH_MIN. */
const PER_EXTRA = 60;
const PATH_MIN = 100;
const PARTIAL = 30;

type Graph = Map<string, string[]>;
interface Outcome {
  solved: boolean;
  score: number;
  guesses: string[];
}

/** How far off the shortest route a country is: 0 = on it. */
function offBy(id: string, dFrom: Map<string, number>, dTo: Map<string, number>, best: number) {
  const a = dFrom.get(id),
    b = dTo.get(id);
  if (a === undefined || b === undefined) return 99;
  return a + b - best;
}
const STATE_FOR = (off: number): ItemState => (off === 0 ? 'found' : off === 1 ? 'partial' : off === 2 ? 'wrong' : 'missed');
const NOTE_FOR = (off: number) => (off === 0 ? 'on a shortest route!' : off === 1 ? 'close, a small detour' : off === 2 ? 'a big detour' : 'way off');

/** Are `from` and `to` joined using only these countries? */
function connected(graph: Graph, from: string, to: string, allowed: Set<string>) {
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const x = queue.shift()!;
    if (x === to) return true;
    for (const n of graph.get(x) ?? []) if (allowed.has(n) && !seen.has(n)) seen.add(n), queue.push(n);
  }
  return false;
}

/** One shortest route, for revealing the answer. */
function shortestRoute(graph: Graph, from: string, dTo: Map<string, number>): string[] {
  const route = [from];
  let x = from;
  while ((dTo.get(x) ?? 0) > 0) {
    x = (graph.get(x) ?? []).find((n) => dTo.get(n) === dTo.get(x)! - 1)!;
    if (!x) break;
    route.push(x);
  }
  return route;
}

/** Type countries to build a land route between two countries. */
export default function PathRound({ spec, map, onEnd, onContinue }: Props) {
  const [graph, setGraph] = useState<Graph | null>(null);
  const [pi, setPi] = useState(0);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [done, setDone] = useState<Outcome[]>([]);
  const [over, setOver] = useState<Outcome | null>(null); // this route finished, waiting for "Next"
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState<{ text: string; kind: 'ok' | 'bad' | 'info' } | null>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadGraph(map).then(setGraph);
  }, [map]);

  const pz = spec.puzzles[pi];
  const byId = useMemo(() => new Map(map.items.map((i) => [i.id, i])), [map]);
  const name = (id: string) => byId.get(id)?.name ?? id;

  const info = useMemo(() => {
    if (!graph) return null;
    const dFrom = distances(graph, pz.from);
    const dTo = distances(graph, pz.to);
    const best = dFrom.get(pz.to) ?? 0;
    return { dFrom, dTo, best, route: shortestRoute(graph, pz.from, dTo) };
  }, [graph, pz]);

  const need = info ? info.best - 1 : 0;
  const left = spec.puzzles.length;

  const scoreFor = (solved: boolean, g: string[]) => {
    if (solved) return Math.max(PATH_MIN, PATH_MAX - PER_EXTRA * Math.max(0, g.length - need));
    return g.filter((id) => info && offBy(id, info.dFrom, info.dTo, info.best) === 0).length * PARTIAL;
  };

  const finish = (all: Outcome[]) => {
    const r: RoundResult = {
      status: 'done',
      score: all.reduce((s, o) => s + o.score, 0),
      correct: all.filter((o) => o.solved).length,
      total: spec.puzzles.length,
      errors: all.reduce((s, o) => s + o.guesses.length, 0),
      timeUsed: Math.round(spec.timeLimit - timeLeft),
    };
    setResult(r);
    sfx.finish();
    inputRef.current?.blur();
    onEnd(r);
  };

  const endRoute = (solved: boolean, g: string[], gaveUp = false) => {
    const o = { solved, score: scoreFor(solved, g), guesses: g };
    setOver(o);
    if (solved) sfx.correct();
    else sfx.wrong();
    setMsg(
      solved
        ? { text: `🎉 Connected! +${o.score}`, kind: 'ok' }
        : { text: `${gaveUp ? "" : "Out of guesses. "}One shortest route is shown in red.${o.score ? ` +${o.score}` : ''}`, kind: 'bad' },
    );
    inputRef.current?.blur();
  };

  const next = () => {
    if (!over) return;
    const all = [...done, over];
    setDone(all);
    setOver(null);
    setGuesses([]);
    setMsg(null);
    if (all.length >= left) finish(all);
    else setPi(pi + 1);
  };

  const timeLeft = useCountdown(spec.timeLimit, !!graph && !result, () => {
    const all = [...done, over ?? { solved: false, score: scoreFor(false, guesses), guesses }];
    while (all.length < left) all.push({ solved: false, score: 0, guesses: [] });
    setOver(null);
    finish(all);
  });

  const submit = () => {
    if (!info || over || !input.trim()) return;
    const hit = fuzzyMatch(input, map.items);
    setInput('');
    if (!hit) {
      setMsg({ text: `“${input.trim()}” isn't a country on this map`, kind: 'info' });
      return;
    }
    if (hit.id === pz.from || hit.id === pz.to) {
      setMsg({ text: `${hit.name} is where you start or finish`, kind: 'info' });
      return;
    }
    if (guesses.includes(hit.id)) {
      setMsg({ text: `You already have ${hit.name}`, kind: 'info' });
      return;
    }
    const g = [...guesses, hit.id];
    setGuesses(g);
    const off = offBy(hit.id, info.dFrom, info.dTo, info.best);
    if (connected(graph!, pz.from, pz.to, new Set([pz.from, pz.to, ...g]))) return endRoute(true, g);
    if (g.length >= pz.guesses) return endRoute(false, g);
    if (off === 0) sfx.correct();
    else sfx.click();
    setMsg({ text: `${hit.name}: ${NOTE_FOR(off)}`, kind: off === 0 ? 'ok' : off <= 1 ? 'info' : 'bad' });
  };

  // ---- map colours ----
  const states: Record<string, ItemState> = {};
  const labels: Record<string, boolean> = { [pz.from]: true, [pz.to]: true };
  if (info) {
    if (over && !over.solved) for (const id of info.route) (states[id] = 'target'), (labels[id] = true);
    for (const id of guesses) {
      states[id] = STATE_FOR(offBy(id, info.dFrom, info.dTo, info.best));
      labels[id] = true;
    }
  }
  states[pz.from] = 'end';
  states[pz.to] = 'end';
  const focus = info ? info.route : [pz.from, pz.to];

  if (result) {
    return (
      <div className="round">
        <div className="card center">
          <div className="big-score">{result.score}</div>
          <div className="muted">points</div>
          <p>
            {result.correct} of {result.total} routes connected
          </p>
          <div className="path-summary">
            {spec.puzzles.map((p, i) => (
              <div key={i} className={`path-sum-row ${done[i]?.solved ? 'ok' : 'bad'}`}>
                <span>
                  {name(p.from)} → {name(p.to)}
                </span>
                <strong>{done[i]?.score ?? 0}</strong>
              </div>
            ))}
          </div>
          <button className="btn primary wide" onClick={onContinue}>
            Continue
          </button>
        </div>
      </div>
    );
  }

  const guessesLeft = pz.guesses - guesses.length;

  return (
    <div className="round path">
      <div className="round-bar">
        <span className={`timer ${timeLeft < 15 ? 'low' : ''}`}>⏱ {fmtTime(timeLeft)}</span>
        <span className="pill">
          Route {pi + 1}/{left}
        </span>
        <span className="pill">{done.reduce((s, o) => s + o.score, 0) + (over?.score ?? 0)} pts</span>
        {!over && info && (
          <button className="btn small ghost" onClick={() => endRoute(false, guesses, true)}>
            Give up
          </button>
        )}
      </div>

      <div className="path-body">
        <div className="path-map">
          <MapView key={pi} map={map} states={states} labels={labels} focus={focus} focusPad={0.45} />
        </div>

        <div className="path-panel">
          {pz.story && (
            <div key={pi} className={`path-story ${pz.history ? 'history' : ''}`}>
              <span className="path-story-tag">{pz.history ? '📜 From history' : '🎲 Mission'}</span>
              {pz.story}
            </div>
          )}
          <div className="path-goal">
            <span className="path-end">{name(pz.from)}</span>
            <span className="path-arrow">→</span>
            <span className="path-end">{name(pz.to)}</span>
          </div>
          <div className="muted small center">
            {info ? (
              <>
                Shortest route: <strong>{need}</strong> {need === 1 ? 'country' : 'countries'} in between ·{' '}
                <strong className={guessesLeft <= 1 ? 'warn' : ''}>{guessesLeft}</strong> guesses left
              </>
            ) : (
              'Loading borders…'
            )}
          </div>

          <div className="path-guesses">
            {guesses.map((id) => {
              const off = info ? offBy(id, info.dFrom, info.dTo, info.best) : 99;
              return (
                <span key={id} className={`path-chip off-${Math.min(off, 3)}`}>
                  {name(id)}
                </span>
              );
            })}
            {Array.from({ length: Math.max(0, guessesLeft) }, (_, i) => (
              <span key={`e${i}`} className="path-chip empty" />
            ))}
          </div>

          <div className={`feedback ${msg?.kind ?? ''}`}>
            {msg?.text ?? 'Name countries that join the two purple ones over land.'}
          </div>

          {over ? (
            <button className="btn primary wide" onClick={next}>
              {pi + 1 >= left ? 'See results' : 'Next route →'}
            </button>
          ) : (
            <form
              className="type-row"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <input
                ref={inputRef}
                autoFocus
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Country…"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="send"
                disabled={!info}
              />
              <button className="btn primary" type="submit" disabled={!info}>
                ↵
              </button>
            </form>
          )}
          <div className="path-legend">
            <span className="off-0">on route</span>
            <span className="off-1">close</span>
            <span className="off-2">detour</span>
            <span className="off-3">far</span>
          </div>
        </div>
      </div>
    </div>
  );
}
