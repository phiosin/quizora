import { Icon } from '../components/Icon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useKept } from '../lib/resume';
import MapView, { type ItemState } from '../components/MapView';
import { distances, loadGraph, loadMap } from '../lib/generate';
import { nameOf, t } from '../lib/i18n';
import { markSeen } from '../lib/seen';
import { storyText } from '../lib/stories';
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
const NOTE_FOR = (off: number) =>
  off === 0 ? t('on a shortest route!') : off === 1 ? t('close, a small detour') : off === 2 ? t('a big detour') : t('way off');

/** Puts `node` where `ph` is in a translated sentence (keeps the emphasis inside whole sentences). */
const emph = (s: string, ph: string, node: React.ReactNode) => {
  const [a, b = ''] = s.split(ph);
  return (
    <>
      {a}
      {node}
      {b}
    </>
  );
};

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
export default function PathRound({ spec, map: firstMap, onEnd, onContinue }: Props) {
  const [fullGraph, setGraph] = useState<Graph | null>(null);
  const [maps, setMaps] = useState<Record<string, MapData>>({ [firstMap.id]: firstMap });
  // Kept on the phone in duels, so a reload picks up where it was
  const [guesses, setGuesses] = useKept<string[]>('guesses', []);
  const [done, setDone] = useKept<Outcome[]>('done', []);
  const [over, setOver] = useKept<Outcome | null>('over', null); // this route finished, waiting for "Next"
  const [pi, setPi] = useState(Math.min(done.length, spec.puzzles.length - 1));
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState<{ text: string; kind: 'ok' | 'bad' | 'info' } | null>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pz = spec.puzzles[pi];
  const map = maps[pz.map ?? spec.map] ?? null;

  // Each route can be on its own map
  useEffect(() => {
    let alive = true;
    const ids = [...new Set(spec.puzzles.map((p) => p.map ?? spec.map))];
    Promise.all(ids.map((id) => loadMap(id))).then((ms) => alive && setMaps(Object.fromEntries(ms.map((m) => [m.id, m]))));
    markSeen('path', spec.puzzles.flatMap((p) => [p.from, p.to, `${p.from}-${p.to}`, `${p.to}-${p.from}`, ...(p.story?.startsWith('@h:') ? [`h:${p.story.slice(3)}`] : [])]));
    return () => {
      alive = false;
    };
  }, [spec]);
  useEffect(() => {
    setGraph(null);
    if (map) loadGraph(map).then(setGraph);
  }, [map]);

  // A closed country is simply not part of this route's graph
  const graph = useMemo(() => {
    if (!fullGraph || !pz.avoid) return fullGraph;
    const g: Graph = new Map();
    for (const [k, ns] of fullGraph) if (k !== pz.avoid) g.set(k, ns.filter((n) => n !== pz.avoid));
    return g;
  }, [fullGraph, pz]);

  const byId = useMemo(() => new Map(Object.values(maps).flatMap((m) => m.items.map((i) => [i.id, i] as const))), [maps]);
  const name = (id: string) => {
    const it = byId.get(id);
    return it ? nameOf(it) : id;
  };

  const info = useMemo(() => {
    if (!graph || !graph.has(pz.from) || !graph.has(pz.to)) return null;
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
        ? { text: t('🎉 Connected! +{n}', { n: o.score }), kind: 'ok' }
        : {
            text: `${gaveUp ? '' : t('Out of guesses.') + ' '}${t('One shortest route is shown in red.')}${o.score ? ` +${o.score}` : ''}`,
            kind: 'bad',
          },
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
    const hit = fuzzyMatch(input, map!.items);
    setInput('');
    if (!hit) {
      setMsg({ text: t('“{input}” isn’t a country on this map', { input: input.trim() }), kind: 'info' });
      return;
    }
    if (hit.id === pz.from || hit.id === pz.to) {
      setMsg({ text: t('{name} is where you start or finish', { name: name(hit.id) }), kind: 'info' });
      return;
    }
    if (hit.id === pz.avoid) {
      setMsg({ text: t('🚫 {name} is closed on this route', { name: name(hit.id) }), kind: 'bad' });
      return;
    }
    if (guesses.includes(hit.id)) {
      setMsg({ text: t('You already have {name}', { name: name(hit.id) }), kind: 'info' });
      return;
    }
    const g = [...guesses, hit.id];
    setGuesses(g);
    const off = offBy(hit.id, info.dFrom, info.dTo, info.best);
    if (connected(graph!, pz.from, pz.to, new Set([pz.from, pz.to, ...g]))) return endRoute(true, g);
    if (g.length >= pz.guesses) return endRoute(false, g);
    if (off === 0) sfx.correct();
    else sfx.click();
    setMsg({ text: `${name(hit.id)}: ${NOTE_FOR(off)}`, kind: off === 0 ? 'ok' : off <= 1 ? 'info' : 'bad' });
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
  if (pz.avoid) (states[pz.avoid] = 'banned'), (labels[pz.avoid] = true);
  // On a blind map the view frames just the two ends, so its size gives nothing away
  const blindNow = !!pz.blind && !over;
  const focus = info && !pz.blind ? info.route : [pz.from, pz.to];

  if (result) {
    const pct = Math.round((100 * result.score) / (PATH_MAX * spec.puzzles.length));
    return (
      <div className="round">
        <div className="card center">
          <div className="big-score">{result.score}</div>
          <div className="muted">{t('points')}</div>
          <div className="pct-best">
            <div className="pct-bar">
              <div style={{ width: `${pct}%` }} />
            </div>
            {emph(t('{pct} of the best possible score'), '{pct}', <strong>{pct}%</strong>)}
          </div>
          <p>{t('{correct} of {total} routes connected', { correct: result.correct, total: result.total })}</p>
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
            {t('Continue')}
          </button>
        </div>
      </div>
    );
  }

  const guessesLeft = pz.guesses - guesses.length;

  return (
    <div className="round path">
      <div className="round-bar">
        <span className={`timer ${timeLeft < 15 ? 'low' : ''}`}><Icon name="clock" size={16} /> {fmtTime(timeLeft)}</span>
        <span className="pill">{t('Route {n}/{total}', { n: pi + 1, total: left })}</span>
        <span className="pill">{t('{n} pts', { n: done.reduce((s, o) => s + o.score, 0) + (over?.score ?? 0) })}</span>
        {!over && info && (
          <button className="btn small ghost" onClick={() => endRoute(false, guesses, true)}>
            {t('Give up')}
          </button>
        )}
      </div>

      <div className="path-body">
        {pz.region && <div className="path-region"><Icon name="map" size={16} /> {t(pz.region)}</div>}
        <div className="path-map">
          {map && (
            <MapView
              key={pi}
              map={map}
              states={states}
              labels={labels}
              focus={focus}
              focusPad={pz.blind ? 0.6 : 0.45}
              showIdle={!blindNow}
              exclaves
            />
          )}
          {blindNow && <div className="path-blind-tag">{t('🌑 Blind map')}</div>}
        </div>

        <div className="path-panel">
          {pz.story && (
            <div key={pi} className={`path-story ${pz.history ? 'history' : ''}`}>
              <span className="path-story-tag">{pz.history ? t('📜 From history') : t('🎲 Mission')}</span>
              {storyText(pz.story, name(pz.from), name(pz.to), pz.avoid && name(pz.avoid))}
            </div>
          )}
          {pz.avoid && (
            <div className="path-avoid">{emph(t('🚫 Not through {name}'), '{name}', <strong>{name(pz.avoid)}</strong>)}</div>
          )}
          {[pz.from, pz.to, pz.avoid, ...guesses].includes('rus') && (
            <div className="muted small center">{t('ℹ️ Kaliningrad doesn’t count: Russia’s borders start at its main territory.')}</div>
          )}
          {pz.blind && !over && <div className="muted small center">{t('No outlines: only the start and the goal are shown. Find the way from memory!')}</div>}
          <div className="path-goal">
            <span className="path-end">{name(pz.from)}</span>
            <span className="path-arrow">→</span>
            <span className="path-end">{name(pz.to)}</span>
          </div>
          <div className="muted small center">
            {info ? (
              <>
                {emph(
                  t(need === 1 ? 'Shortest route: {n} country in between' : 'Shortest route: {n} countries in between'),
                  '{n}',
                  <strong>{need}</strong>,
                )}{' '}
                ·{' '}
                {emph(
                  t(guessesLeft === 1 ? '{n} guess left' : '{n} guesses left'),
                  '{n}',
                  <strong className={guessesLeft <= 1 ? 'warn' : ''}>{guessesLeft}</strong>,
                )}
              </>
            ) : (
              t('Loading borders…')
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
            {msg?.text ?? t('Name countries that join the two purple ones over land.')}
          </div>

          {over ? (
            <button className="btn primary wide" onClick={next}>
              {pi + 1 >= left ? t('See results') : t('Next route →')}
            </button>
          ) : (
            <form
              className="type-row"
              onSubmit={(e) => {
                e.preventDefault();
                // Keep the keyboard open for the next answer (a finished step still closes it)
                inputRef.current?.focus();
                submit();
              }}
            >
              <input
                ref={inputRef}
                autoFocus
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('Country…')}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="send"
                disabled={!info}
              />
              <button className="btn primary" type="submit" onPointerDown={(e) => e.preventDefault()} disabled={!info}>
                ↵
              </button>
            </form>
          )}
          <div className="path-legend">
            <span className="off-0">{t('on route')}</span>
            <span className="off-1">{t('close')}</span>
            <span className="off-2">{t('detour')}</span>
            <span className="off-3">{t('far')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
