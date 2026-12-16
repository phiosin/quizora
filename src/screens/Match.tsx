import { getGen, withGens } from '../lib/era';
import { isCoop } from '../lib/coop';
import { AdventureBuild, CoopBoard } from './Coop';
import { useLive } from '../lib/live';
import { CatIcon, catIcon, Icon } from '../components/Icon';
import { useEffect, useRef, useState } from 'react';
import { backend } from '../lib/backend';
import { PICKABLE, CATEGORY_GROUPS, catById, describeDifficulty, LEVEL_NAMES, levelForRound, roundsFor } from '../lib/categories';
import { shareLink } from '../lib/codes';
import { generateRound } from '../lib/generate';
import { getProfile, rememberGame } from '../lib/profile';
import { go } from '../lib/router';
import { sfx } from '../lib/sound';
import type { GameRow, RoundSpec } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';
import BoatRace from '../components/BoatRace';
import FinishScreen from '../components/FinishScreen';
import { cannotJoin } from '../lib/limits';
import { buildArcade } from '../lib/arcade';
import { VetoPicker } from './Arcade';
import { maxScore, pctOfMax } from '../lib/journey';
import { Logo, NameCard } from './Home';
import { matchStatus, total } from './matchStatus';
import { CategoryChip } from './NewMatch';
import { t, tn } from '../lib/i18n';

export const TYPE_LABEL: Record<string, string> = {
  'map-type': t('name it'),
  'map-locate': t('find it'),
  choice: t('quiz'),
  chrono: t('timeline'),
  path: t('route'),
  cascade: t('cascade'),
  music: t('music'),
  year: t('year guess'),
  first: t('which first'),
  number: t('close call'),
  rank: t('rank it'),
  pairs: t('pairs'),
};

/** Seconds each player gets to pick a category. */
const PICK_SECONDS = 20;
/** Extra wait before picking randomly for an opponent who seems to be away. */
const AWAY_GRACE = 4;

export function useGame(code: string) {
  const [g, setG] = useState<GameRow | null | undefined>(undefined);
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    backend.getGame(code).then(
      (row) => alive && setG(row),
      (e) => alive && setErr(String(e.message ?? e)),
    );
    const off = backend.subscribe(code, (row) => alive && setG(row));
    return () => {
      alive = false;
      off();
    };
  }, [code]);
  const refresh = async () => {
    const row = await backend.getGame(code).catch(() => null);
    if (row) setG(row);
  };
  return { g, setG, err, refresh };
}

export default function Match({ code }: { code: string }) {
  const { g, err, refresh } = useGame(code);
  const me = getProfile();

  // Ping when the opponent shows up in the lobby
  const hadGuest = useRef<boolean | null>(null);
  useEffect(() => {
    if (!g) return;
    const has = !!g.guest_id;
    if (hadGuest.current === false && has && g.host_id === me.id) sfx.join();
    hadGuest.current = has;
  }, [g, me.id]);

  if (err) return <Shell><p className="error">{err}</p></Shell>;
  if (g === undefined) return <Shell><p className="muted center">{t('Loading…')}</p></Shell>;
  if (g === null)
    return (
      <Shell>
        <div className="card center">
          <h3>{t('No duel found')}</h3>
          <p className="muted">{t('Check the code “{code}”: maybe a typo?', { code })}</p>
          <button className="btn primary" onClick={() => go('/join')}>
            {t('Try another code')}
          </button>
        </div>
      </Shell>
    );

  const st = matchStatus(g, me.id);
  if (!g.guest_id) return st.role === 'host' ? <Lobby g={g} /> : <JoinView g={g} onJoined={refresh} />;
  if (!g.rounds) {
    const bothReady = !!g.host_results.ready && !!g.guest_results.ready;
    if (g.settings.presets === undefined)
      return (
        <Shell>
          <div className="card center">
            <h3>{t('Old duel')}</h3>
            <p className="muted">{t('This duel was set up with the old veto rules. Please open a new game.')}</p>
            <button className="btn primary" onClick={() => go('/new')}>
              {t('Open a game')}
            </button>
          </div>
        </Shell>
      );
    if (!bothReady) return <RulesScreen g={g} refresh={refresh} />;
    if (g.settings.mode === 'adventure') return <AdventureBuild g={g} refresh={refresh} />;
    if (isArcade(g)) return <ArcadeVeto g={g} refresh={refresh} />;
    return <PickPhase g={g} refresh={refresh} />;
  }
  return isCoop(g) ? <CoopBoard g={g} /> : <Scoreboard g={g} />;
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/')}>
        {t('← Menu')}
      </button>
      {children}
    </div>
  );
}

function Players({ g, turn }: { g: GameRow; turn?: 'host' | 'guest' | null }) {
  return (
    <div className="lobby-players">
      <div className={`lp ${turn === 'host' ? 'on' : ''}`}>
        <span className="lp-dot ok" />
        {g.host_name}
      </div>
      <div className="vs">{t('VS')}</div>
      <div className={`lp ${turn === 'guest' ? 'on' : ''}`}>
        {g.guest_id ? (
          <>
            <span className="lp-dot ok" />
            {g.guest_name}
          </>
        ) : (
          <>
            <span className="pulse" />
            <span className="muted">{t('waiting…')}</span>
          </>
        )}
      </div>
    </div>
  );
}

function Lobby({ g }: { g: GameRow }) {
  const link = shareLink(g.id);

  // Heartbeat: keeps this game in everyone's "Open games" list while you're here
  const settings = useRef(g.settings);
  useEffect(() => {
    const beat = () => void backend.touchGame(g.id, { ...settings.current, seenAt: Date.now() }).catch(() => {});
    beat();
    const timer = setInterval(beat, 10_000);
    const onVis = () => document.visibilityState === 'visible' && beat();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
      // Leaving the lobby takes the game off the list (unless someone just joined)
      void backend.touchGame(g.id, { ...settings.current, seenAt: 0 }).catch(() => {});
    };
  }, [g.id]);

  const [copied, setCopied] = useState('');
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(''), 1500);
    } catch {
      /* ignore */
    }
  };
  const share = () =>
    navigator.share
      ? navigator
          .share({ title: t('Quizora duel'), text: t('Duel me on Quizora! Code: {code}', { code: g.id }), url: link })
          .catch(() => {})
      : copy(link, 'link');

  return (
    <Shell>
      <div className="card center">
        <div className="intro-emoji"><Icon name="users" size={72} /></div>
        <h3>{t('Your game is open')}</h3>
        <p className="muted small">
          {t("It shows up under Open games on everyone's menu. The first person to join plays you.")}
        </p>
      </div>
      <div className="card center">
        <div className="muted small">{t('Or send a friend the code')}</div>
        <div className="big-code" onClick={() => copy(g.id, 'code')}>
          {g.id}
        </div>
        <div className="row-gap">
          <button className="btn primary" onClick={share}>
            {t('📤 Share link')}
          </button>
          <button className="btn ghost" onClick={() => copy(link, 'link')}>
            {copied === 'link' ? t('✓ Copied') : t('🔗 Copy link')}
          </button>
        </div>
        {copied === 'code' && <p className="muted small">{t('Code copied')}</p>}
      </div>
      <div className="card">
        <h3>{t('Lobby')}</h3>
        <Players g={g} />
        <p className="muted small center">
          {t('Stay on this screen: if you leave, your game disappears from the list.')}
        </p>
      </div>
      <div className="card" style={{ display: g.offered.length ? undefined : 'none' }}>
        <h3>
          {t('Starting with')} · {describeDifficulty(g.settings.difficulty)}
        </h3>
        <div className="cat-list">
          {g.offered.map((id) => (
            <CategoryChip key={id} id={id} />
          ))}
        </div>
      </div>
    </Shell>
  );
}

function JoinView({ g, onJoined }: { g: GameRow; onJoined: () => Promise<void> }) {
  const [named, setNamed] = useState(!!getProfile().name);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!named)
    return (
      <Shell>
        <p className="center">{t('{name} challenged you!', { name: g.host_name })}</p>
        <NameCard onDone={() => setNamed(true)} />
      </Shell>
    );

  const join = async () => {
    setBusy(true);
    setErr('');
    try {
      const me = getProfile();
      const why = await cannotJoin(me.id);
      if (why) {
        setErr(why);
        setBusy(false);
        return;
      }
      const ok = await backend.joinGame(g.id, { guest_id: me.id, guest_name: me.name || t('Player') });
      if (!ok) {
        setErr(t('Someone else already joined this duel.'));
        setBusy(false);
        return;
      }
      rememberGame(g.id);
      await onJoined();
    } catch (e) {
      setErr(String((e as Error).message));
      setBusy(false);
    }
  };

  return (
    <Shell>
      <div className="card center">
        <div className="intro-emoji"><Icon name={isArcade(g) ? 'gaming' : 'sword'} size={72} /></div>
        <h2>{t('{name} challenges you!', { name: g.host_name })}</h2>
        <p className="muted">
          {isArcade(g) ? `${t('Arcade')} · ` : ''}
          {describeDifficulty(g.settings.difficulty)} · {tn(roundCount(g), '{n} round', '{n} rounds')}
        </p>
      </div>
      <div className="card" style={{ display: g.offered.length ? undefined : 'none' }}>
        <h3>{t('Starting with')}</h3>
        <p className="muted small">{t('After joining you each add one category of your choice.')}</p>
        <div className="cat-list">
          {g.offered.map((id) => (
            <CategoryChip key={id} id={id} />
          ))}
        </div>
      </div>
      {err && <p className="error">{err}</p>}
      <button className="btn primary wide big" disabled={busy} onClick={join}>
        {busy ? t('Joining…') : t('⚔️ Join duel')}
      </button>
    </Shell>
  );
}

function RulesScreen({ g, refresh }: { g: GameRow; refresh: () => Promise<void> }) {
  const me = getProfile();
  const st = matchStatus(g, me.id);
  const [busy, setBusy] = useState(false);
  const hostReady = !!g.host_results.ready;
  const guestReady = !!g.guest_results.ready;
  const iAmReady = st.role === 'host' ? hostReady : guestReady;

  const ready = async () => {
    if (st.role === 'none') return;
    setBusy(true);
    sfx.join();
    try {
      await backend.saveResults(g.id, st.role, {
        ...st.mine,
        ready: { status: 'ready', score: 0, correct: 0, total: 0, errors: 0, timeUsed: 0, gen: getGen() ?? 'mix' },
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const tick = (on: boolean) => <span className={`ready-mark ${on ? 'on' : ''}`}>{on ? t('✓ Ready') : '…'}</span>;

  return (
    <Shell>
      <div className="card">
        <div className="lobby-players">
          <div className={`lp ${hostReady ? 'on' : ''}`}>
            {g.host_name} {tick(hostReady)}
          </div>
          <div className="vs">{g.settings.coop ? '&' : t('VS')}</div>
          <div className={`lp ${guestReady ? 'on' : ''}`}>
            {g.guest_name} {tick(guestReady)}
          </div>
        </div>
      </div>
      {g.settings.coop ? (
        <div className="card rules">
          <h3>{t('How co-op works')}</h3>
          <ol>
            {g.settings.adv ? (
              <li>{tn(roundCount(g), 'You play {n} lair round from {host}’s Adventure together.', 'You play {n} lair rounds from {host}’s Adventure together.', { host: g.host_name })}</li>
            ) : isArcade(g) ? (
              <li>{t('A random mix of games. First you each strike one trivia topic you don’t want.')}</li>
            ) : (
              <li>{t('You take turns picking the categories.')}</li>
            )}
            <li>{t('You both get the same questions. If you’re both online, you answer each one at the same time.')}</li>
            <li>
              <strong>{t('Team score:')}</strong> {t('one of you right: 100 points. Both right: 25 more. Nobody: nothing.')}
            </li>
            <li>{t('Play whenever you like, but each round only once: as soon as you press Start, it counts.')}</li>
          </ol>
        </div>
      ) : (
      <div className="card rules">
        <h3>{t('How this duel works')}</h3>
        <ol>
          {isArcade(g) ? (
            <li>
              <strong>{t('Arcade:')}</strong>{' '}
              {t(
                "a Chrono order, a Border Hop, a trivia mix and one more geography game, in random order. First you each veto one trivia topic you don't want ({n} seconds).",
                { n: PICK_SECONDS },
              )}
            </li>
          ) : (
          <li>
            <strong>{t('Pick:')}</strong>{' '}
            {g.offered.length === 0
              ? tn(
                  picksEach(g),
                  'nothing is random: you take turns picking {n} category each, {host} first.',
                  'nothing is random: you take turns picking {n} categories each, {host} first.',
                  { host: g.host_name },
                )
              : tn(
                  g.offered.length,
                  'the match starts with {n} random category. Then {host} adds one of their choice, then {guest}.',
                  'the match starts with {n} random categories. Then {host} adds one of their choice, then {guest}.',
                  { host: g.host_name, guest: g.guest_name ?? '' },
                )}{' '}
            {t('{n} seconds per pick, or a random one is added.', { n: PICK_SECONDS })}
          </li>
          )}
          <li>
            <strong>{tn(roundCount(g), '{n} round', '{n} rounds')}</strong> · {describeDifficulty(g.settings.difficulty)}.{' '}
            {t('Both of you get exactly the same questions.')}
          </li>
          <li>{t('Play whenever you like, but each round only once: as soon as you press Start, it counts.')}</li>
          <li>
            <strong>{t('Maps:')}</strong>{' '}
            {t(
              'type the names (English, German or Spanish, one wrong letter is fine) or tap the place. Wrong guesses cost points, finishing fast earns a bonus.',
            )}
          </li>
          <li>
            <strong>{t('Quizzes:')}</strong> {t('faster right answers score more.')}
          </li>
          <li>
            <strong>{t('Chrono order:')}</strong> {t('drag events onto the timeline.')}{' '}
            <strong>{t('Border Hop:')}</strong> {t('name the countries that join two countries over land.')}
          </li>
          <li>{t("You only see your opponent's score for a round after playing it yourself. Most points wins!")}</li>
        </ol>
      </div>
      )}
      <div className="card" style={{ display: g.offered.length ? undefined : 'none' }}>
        <h3>{t('Starting with')}</h3>
        <div className="cat-list">
          {g.offered.map((id) => (
            <CategoryChip key={id} id={id} />
          ))}
        </div>
      </div>
      {st.role !== 'none' &&
        (iAmReady ? (
          <p className="waiting center">
            <span className="pulse" /> {t('Waiting for {name} to get ready…', { name: st.opponent ?? '' })}
          </p>
        ) : (
          <button className="btn primary wide big sticky-cta" disabled={busy} onClick={ready} data-sfx="off">
            {t("✋ I'm ready")}
          </button>
        ))}
    </Shell>
  );
}

const pickRandom = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** A player's picks, stored comma-separated in host_veto / guest_veto. */
const picksOf = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);
const picksEach = (g: GameRow) => g.settings.picks ?? 1;
const roundCount = (g: GameRow) => roundsFor(g.settings.presets ?? g.offered.length, picksEach(g));
export const isArcade = (g: GameRow) => g.settings.mode === 'arcade';
/** Whose turn it is: host and guest alternate, host first. */
function pickTurn(g: GameRow): 'host' | 'guest' | null {
  const h = picksOf(g.host_veto).length;
  const a = picksOf(g.guest_veto).length;
  const n = picksEach(g);
  if (h <= a && h < n) return 'host';
  if (a < n) return 'guest';
  return null;
}
/** All categories of the match in play order: random ones, then picks alternating host/guest. */
function matchCategories(g: GameRow): string[] {
  const h = picksOf(g.host_veto);
  const a = picksOf(g.guest_veto);
  const out = [...g.offered];
  for (let i = 0; i < Math.max(h.length, a.length); i++) {
    if (h[i]) out.push(h[i]);
    if (a[i]) out.push(a[i]);
  }
  return out;
}

/** Each player adds one category to the random starting ones: host first, then guest. */
function PickPhase({ g, refresh }: { g: GameRow; refresh: () => Promise<void> }) {
  const me = getProfile();
  const { role } = matchStatus(g, me.id);
  const turn = pickTurn(g);
  const myTurn = turn !== null && turn === role;
  const turnName = turn === 'host' ? g.host_name : g.guest_name;
  const chosen = matchCategories(g);
  const available = PICKABLE.filter((c) => !chosen.includes(c.id)).map((c) => c.id);
  const totalRounds = roundCount(g);
  const [sending, setSending] = useState(false);
  const [genErr, setGenErr] = useState('');
  /** Category tapped but not confirmed yet (guards against accidental taps). */
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [turn]);

  const pick = async (who: 'host' | 'guest', cat: string) => {
    if (sending) return;
    setSending(true);
    sfx.correct();
    try {
      const prev = who === 'host' ? g.host_veto : g.guest_veto;
      await backend.setPicks(g.id, who, [...picksOf(prev), cat].join(','), prev);
      await refresh();
    } finally {
      setSending(false);
    }
  };

  // My turn: PICK_SECONDS, then a random pick. Their turn: wait a bit longer, then pick for them if they're away.
  const limit = myTurn ? PICK_SECONDS : PICK_SECONDS + AWAY_GRACE;
  const left = useCountdown(
    limit,
    turn !== null && role !== 'none' && !sending,
    () => {
      // Time's up: use the category waiting for confirmation, otherwise a random one
      if (turn) void pick(turn, myTurn && pending ? pending : pickRandom(available));
    },
    `${turn}-${g.host_veto}-${g.guest_veto}`,
  );
  const shown = Math.max(0, Math.ceil(left - (myTurn ? 0 : AWAY_GRACE)));

  // Sound when a pick turn begins
  useEffect(() => {
    if (!turn || role === 'none') return;
    if (myTurn) sfx.yourTurn();
    else sfx.theirTurn();
  }, [turn, myTurn, role]);

  // Soft tick for the last seconds of my own turn
  const lastTick = useRef(0);
  useEffect(() => {
    if (myTurn && shown <= 3 && shown > 0 && lastTick.current !== shown) sfx.tick();
    lastTick.current = shown;
  }, [myTurn, shown]);

  // Both picked: build the rounds. The guest does it right away; the host steps in if that stalls.
  useEffect(() => {
    if (turn !== null || g.rounds || role === 'none') return;
    let cancelled = false;
    const build = async () => {
      try {
        const rounds: RoundSpec[] = [];
        await withGens([g.host_results.ready?.gen, g.guest_results.ready?.gen], async () => {
          for (let i = 0; i < chosen.length; i++)
            rounds.push(await generateRound(chosen[i], levelForRound(g.settings.difficulty, i, chosen.length)));
        });
        if (cancelled) return;
        await backend.setRounds(g.id, rounds);
        sfx.start();
        await refresh();
      } catch (e) {
        if (!cancelled) setGenErr(String((e as Error).message));
      }
    };
    const timer = setTimeout(build, role === 'guest' ? 0 : 6000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, g.rounds, role, genErr === '']);

  const whose = (id: string) =>
    picksOf(g.host_veto).includes(id)
      ? role === 'host'
        ? t('your pick')
        : t("{name}'s pick", { name: g.host_name })
      : picksOf(g.guest_veto).includes(id)
        ? role === 'guest'
          ? t('your pick')
          : t("{name}'s pick", { name: g.guest_name ?? '' })
        : t('random');

  const groups = CATEGORY_GROUPS;

  return (
    <Shell>
      <div className="card">
        <Players g={g} turn={turn} />
      </div>

      <div className="card">
        <h3>{t('The match · {done}/{total} rounds', { done: chosen.length, total: totalRounds })}</h3>
        <div className="cat-list">
          {chosen.map((id) => (
            <CategoryChip key={id} id={id} note={whose(id)} />
          ))}
          {Array.from({ length: totalRounds - chosen.length }, (_, i) => (
            <div key={`slot-${i}`} className="cat-slot">
              {i === 0 && turn
                ? myTurn
                  ? t('Your pick…')
                  : t("{name}'s pick…", { name: turnName ?? '' })
                : t('Next pick…')}
            </div>
          ))}
        </div>
      </div>

      <div className={`card veto-card ${myTurn ? 'mine' : ''}`}>
        {turn ? (
          <>
            <div className="veto-head">
              <h3>{myTurn ? t('Pick a category!') : t('{name} is picking…', { name: turnName ?? '' })}</h3>
              <span className={`veto-timer ${shown <= 3 ? 'low' : ''}`}>{shown}s</span>
            </div>
            <div className="veto-bar">
              <div style={{ width: `${(Math.min(shown, PICK_SECONDS) / PICK_SECONDS) * 100}%` }} />
            </div>
            <p className="muted small">
              {myTurn
                ? t('Tap the category you want to add. If time runs out, a random one is added.')
                : shown === 0
                  ? t('{name} seems away, picking a random one…', { name: turnName ?? '' })
                  : t('Wait for {name} to choose.', { name: turnName ?? '' })}
            </p>
            {myTurn &&
              groups.map((grp) => (
                <div key={grp.kind}>
                  <div className="pick-group">{grp.title}</div>
                  <div className="cat-grid pick-grid">
                    {available
                      .filter((id) => catById(id).kind === grp.kind)
                      .map((id) => (
                        <CategoryChip key={id} id={id} onClick={sending ? undefined : () => setPending(id)} />
                      ))}
                  </div>
                </div>
              ))}
          </>
        ) : (
          <div className="center">
            <h3>{t('Preparing questions…')}</h3>
            {genErr ? (
              <>
                <p className="error">{genErr}</p>
                <button className="btn primary" onClick={() => setGenErr('')}>
                  {t('Try again')}
                </button>
              </>
            ) : (
              <p className="waiting">
                <span className="pulse" /> {t('Getting the {n} rounds ready', { n: totalRounds })}
              </p>
            )}
          </div>
        )}
      </div>
      <p className="muted center small">
        {describeDifficulty(g.settings.difficulty)} · {t('Code: {code}', { code: g.id })}
      </p>
      {myTurn && pending && (
        <div className="confirm-backdrop" onClick={() => setPending(null)}>
          <div className="confirm" onClick={(e) => e.stopPropagation()}>
            <div className="intro-emoji"><CatIcon c={catById(pending)} size={72} /></div>
            <h3>{t('Add {name}?', { name: catById(pending).name })}</h3>
            <span className={`veto-timer ${shown <= 3 ? 'low' : ''}`}>{shown}s</span>
            <div className="row-gap">
              <button className="btn ghost" onClick={() => setPending(null)}>
                {t('Back')}
              </button>
              <button
                className="btn primary"
                data-sfx="off"
                disabled={sending}
                onClick={() => void pick(role as 'host' | 'guest', pending)}
              >
                {t('✓ Add it')}
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

function Scoreboard({ g }: { g: GameRow }) {
  const me = getProfile();
  const st = matchStatus(g, me.id);
  const spectator = st.role === 'none';
  const rounds = g.rounds ?? [];
  const leftName = spectator ? g.host_name : t('You');
  const rightName = spectator ? g.guest_name : st.opponent;
  const mine = spectator ? g.host_results : st.mine;
  const theirs = spectator ? g.guest_results : st.theirs;
  const nextRound = rounds.findIndex((_, i) => !mine[i]);
  // Live: tell the other player we're on the board, and show when they're online
  const live = useLive(g.id, st.role, st.role === 'host' ? g.host_name : g.guest_name ?? '');
  useEffect(() => {
    live.update({ round: -1, phase: 'match' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const online = !!live.them && live.them.phase !== 'left';

  const myTotal = total(mine);
  // Only reveal opponent scores for rounds you've already played
  const visibleTheirs = rounds.reduce((s, _, i) => s + (mine[i] || spectator ? theirs[i]?.score ?? 0 : 0), 0);

  // Boat race right after finishing a round
  const [raceRound, setRaceRound] = useState<number | null>(() => {
    try {
      const [code, r] = (sessionStorage.getItem('quizora:race') ?? '').split(':');
      return code === g.id && !spectator ? Number(r) : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.removeItem('quizora:race');
    } catch {
      /* ignore */
    }
  }, []);
  // The finish screen: right after your last round, or on request
  const [finishOpen, setFinishOpen] = useState(false);
  const fixedLevel = g.settings.difficulty.kind === 'fixed' ? g.settings.difficulty.level : undefined;
  const sumExcept = (res: typeof mine, skip: number) =>
    rounds.reduce((s, _, i) => s + (i !== skip && mine[i] ? res[i]?.score ?? 0 : 0), 0);

  return (
    <Shell>
      {online && !spectator && (
        <div className="live-online">
          <span className="live-dot" /> {live.them!.phase === 'playing' ? t('{name} is playing round {n}', { name: rightName ?? '', n: live.them!.round + 1 }) : live.them!.phase === 'lobby' ? t('{name} is waiting in round {n}: join them!', { name: rightName ?? '', n: live.them!.round + 1 }) : t('{name} is online', { name: rightName ?? '' })}
        </div>
      )}
      {raceRound !== null && (
        <BoatRace
          title={t('After round {n} of {total}', { n: raceRound + 1, total: rounds.length })}
          me={{ name: t('You'), before: sumExcept(mine, raceRound), after: myTotal, color: 'var(--teal)' }}
          them={{
            name: rightName ?? t('Opponent'),
            before: sumExcept(theirs, raceRound),
            after: visibleTheirs,
            color: 'var(--pink)',
          }}
          note={
            theirs[raceRound]?.status === 'done'
              ? undefined
              : t("{name} hasn't played round {n} yet.", { name: rightName ?? '', n: raceRound + 1 })
          }
          onClose={() => {
            setRaceRound(null);
            if (st.myDone) setFinishOpen(true);
          }}
        />
      )}
      {finishOpen && (
        <FinishScreen
          title={`${isArcade(g) ? t('Arcade') : t('Duel')} · ${t('vs {name}', { name: rightName ?? '' })}`}
          rows={rounds.map((r, i) => {
            const c = catById(r.category);
            return { icon: catIcon(c), name: c.name, sub: `${t('Round {n}', { n: i + 1 })} · ${TYPE_LABEL[r.type] ?? ''}`, result: mine[i], max: maxScore(r) };
          })}
          total={myTotal}
          pct={pctOfMax(myTotal, rounds)}
          opponent={{ name: rightName ?? t('Opponent'), total: visibleTheirs, finished: st.finished }}
          rankLevel={isArcade(g) ? fixedLevel : undefined}
          levelName={isArcade(g) && fixedLevel ? LEVEL_NAMES[fixedLevel] : undefined}
          counted
          againLabel={t('⚔️ New duel')}
          onAgain={() => go('/new')}
          onClose={() => setFinishOpen(false)}
        />
      )}
      {st.finished && !spectator && (
        <div className={`banner ${st.tone}`}>
          {st.tone === 'win' ? t('🏆 You won!') : st.tone === 'wait' ? t('🤝 Draw!') : t('😅 {name} won', { name: rightName ?? '' })}
        </div>
      )}
      <div className="versus card">
        <div className="side">
          <div className="vs-name">{leftName}</div>
          <div className="vs-score">{myTotal}</div>
        </div>
        <div className="vs">{t('VS')}</div>
        <div className="side">
          <div className="vs-name">{rightName}</div>
          <div className="vs-score">{visibleTheirs}</div>
        </div>
      </div>

      <div className="rounds">
        {rounds.map((r, i) => {
          const c = catById(r.category);
          const a = mine[i];
          const b = theirs[i];
          const showB = !!a || spectator;
          return (
            <div key={i} className={`round-row ${i === nextRound ? 'next' : ''}`}>
              <div className="round-cat">
                <span className="cat-emoji"><CatIcon c={c} /></span>
                <div>
                  <strong>{c.name}</strong>
                  <small>
                    {t('Round {n}', { n: i + 1 })} · {LEVEL_NAMES[r.level]} · {TYPE_LABEL[r.type]}
                  </small>
                </div>
              </div>
              <div className="round-scores">
                <span className={a && b && a.score > b.score ? 'lead' : ''}>{a ? a.score : '–'}</span>
                <span className={a && b && b.score > a.score ? 'lead' : ''}>
                  {b ? (showB ? b.score : '✓') : '–'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {!spectator && nextRound >= 0 && (
        <button className="btn primary wide big" onClick={() => go(`/m/${g.id}/play/${nextRound}`)}>
          {t('▶ Play round {n}', { n: nextRound + 1 })}
        </button>
      )}
      {!spectator && nextRound < 0 && !st.theirDone && (
        <p className="waiting center">
          <span className="pulse" /> {t("You're done! Waiting for {name}…", { name: rightName ?? '' })}
        </p>
      )}
      {st.finished && (
        <button className="btn ghost wide" onClick={() => go('/new')}>
          {t('⚔️ New duel')}
        </button>
      )}
      {!spectator && !st.myDone && (
        <button
          className="link center forfeit"
          onClick={async () => {
            if (!confirm(t('Forfeit this duel? Your remaining rounds count as 0 points.'))) return;
            const res = { ...mine };
            rounds.forEach((_, i) => {
              if (!res[i]) res[i] = { status: 'done', score: 0, correct: 0, total: 0, errors: 0, timeUsed: 0, gaveUp: true };
            });
            await backend.saveResults(g.id, st.role as 'host' | 'guest', res);
            go('/');
          }}
        >
          {t('🏳️ Forfeit duel')}
        </button>
      )}
      {!spectator && st.myDone && (
        <button className="link center" onClick={() => setFinishOpen(true)}>
          {t('🏁 Show the summary')}
        </button>
      )}
      {spectator && <p className="muted center">{t("This duel already has two players. You're watching.")}</p>}
      <p className="muted center small">{t('Code: {code}', { code: g.id })}</p>
    </Shell>
  );
}

/** Arcade veto value: "<category>|none" plus "~snd" when the player can play sound (music rounds). */
const SND = '~snd';
const splitVeto = (v: string | null) => ({ veto: v === null ? null : v.replace(SND, ''), sound: !!v?.endsWith(SND) });

/** Arcade: both players strike one trivia category at the same time, then the rounds are built. */
function ArcadeVeto({ g, refresh }: { g: GameRow; refresh: () => Promise<void> }) {
  const me = getProfile();
  const { role, opponent } = matchStatus(g, me.id);
  const mineRaw = role === 'host' ? g.host_veto : role === 'guest' ? g.guest_veto : null;
  const theirsRaw = role === 'host' ? g.guest_veto : g.host_veto;
  const mine = splitVeto(mineRaw).veto;
  const theirs = splitVeto(theirsRaw).veto;
  const [choice, setChoice] = useState<string | null>(null);
  // Can I play sound right now? Music rounds only if both say yes; no answer counts as no
  const [sound, setSound] = useState<boolean | null>(null);
  const withSound = (v: string) => (sound ? v + SND : v);
  const [sending, setSending] = useState(false);
  const [genErr, setGenErr] = useState('');
  const both = g.host_veto !== null && g.guest_veto !== null;
  const level = levelForRound(g.settings.difficulty, 0, 1);

  const send = async (who: 'host' | 'guest', value: string) => {
    if (sending) return;
    setSending(true);
    try {
      await backend.setPicks(g.id, who, value, null);
      await refresh();
    } finally {
      setSending(false);
    }
  };

  // My strike: PICK_SECONDS, then whatever is selected (or nothing). Opponent away: strike nothing for them.
  const left = useCountdown(
    PICK_SECONDS + AWAY_GRACE,
    !both && role !== 'none' && !sending,
    () => {
      if (role === 'none') return;
      const other = role === 'host' ? 'guest' : 'host';
      if (theirsRaw === null) void send(other, 'none');
    },
    'arcade-veto',
  );
  const myLeft = Math.max(0, Math.ceil(left - AWAY_GRACE));
  useEffect(() => {
    if (mine === null && myLeft === 0 && role !== 'none') void send(role, withSound(choice ?? 'none'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myLeft === 0]);
  useEffect(() => {
    if (role !== 'none') sfx.yourTurn();
  }, [role]);

  // Both struck: build the rounds. The guest does it right away; the host steps in if that stalls.
  useEffect(() => {
    if (!both || g.rounds || role === 'none') return;
    let cancelled = false;
    const build = async () => {
      try {
        const h = splitVeto(g.host_veto);
        const a = splitVeto(g.guest_veto);
        const vetoed = [h.veto, a.veto].filter((v): v is string => !!v && v !== 'none');
        const rounds = await withGens([g.host_results.ready?.gen, g.guest_results.ready?.gen], () => buildArcade(level, vetoed, undefined, h.sound && a.sound));
        if (cancelled) return;
        await backend.setRounds(g.id, rounds);
        sfx.start();
        await refresh();
      } catch (e) {
        if (!cancelled) setGenErr(String((e as Error).message));
      }
    };
    const timer = setTimeout(build, role === 'guest' ? 0 : 6000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [both, g.rounds, role, genErr === '']);

  const label = (v: string | null) => (v === null ? '…' : v === 'none' ? t('nothing') : catById(v).name);

  return (
    <Shell>
      <div className="card">
        <Players g={g} />
      </div>
      {both ? (
        <div className="card center">
          <div className="intro-emoji"><Icon name="mixed" size={72} /></div>
          <h3>{t('Building your arcade game…')}</h3>
          <p className="muted small">
            {t('Your veto: {veto}.', { veto: label(mine) })}{' '}
            {t("{name}'s veto: {veto}.", { name: opponent ?? '', veto: label(theirs) })}
          </p>
          <p className="muted small">
            {splitVeto(g.host_veto).sound && splitVeto(g.guest_veto).sound
              ? t('🔊 You can both play sound, so a music round is possible.')
              : t('🔇 Not both of you can play sound: no music rounds.')}
          </p>
          {genErr && (
            <>
              <p className="error">{genErr}</p>
              <button className="btn primary" onClick={() => setGenErr('')}>
                {t('Try again')}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className={`card veto-card ${mine === null ? 'mine' : ''}`}>
          <div className="veto-head">
            <h3>{mine === null ? t('🚫 Veto a trivia topic') : t('Waiting for {name}…', { name: opponent ?? '' })}</h3>
            <span className={`veto-timer ${myLeft <= 3 ? 'low' : ''}`}>{myLeft}s</span>
          </div>
          <div className="veto-bar">
            <div style={{ width: `${(Math.min(myLeft, PICK_SECONDS) / PICK_SECONDS) * 100}%` }} />
          </div>
          {mine === null ? (
            <>
              <p className="muted small">
                {t(
                  "One round is a trivia mix. Veto the topic you're worst at: no questions will come from it (for both of you).",
                )}
              </p>
              <div className="sound-row">
                <span>{t('🎧 Can you play sound right now?')}</span>
                <div className="seg">
                  <button className={sound === true ? 'on' : ''} onClick={() => setSound(true)}>
                    {t('🔊 Yes')}
                  </button>
                  <button className={sound === false ? 'on' : ''} onClick={() => setSound(false)}>
                    {t('🔇 No')}
                  </button>
                </div>
              </div>
              <VetoPicker value={choice} onChange={setChoice} disabled={sending} />
              <button
                className="btn primary wide"
                disabled={sending || sound === null}
                onClick={() => void send(role as 'host' | 'guest', withSound(choice ?? 'none'))}
              >
                {sound === null ? t('Answer the sound question first') : choice ? t('Veto {name}', { name: catById(choice).name }) : t('No veto')}
              </button>
            </>
          ) : (
            <p className="muted center">
              {t('Your veto: {veto}.', { veto: label(mine) })}{' '}
              {theirs !== null
                ? t('{name} has chosen.', { name: opponent ?? '' })
                : t('{name} is choosing…', { name: opponent ?? '' })}
            </p>
          )}
        </div>
      )}
    </Shell>
  );
}
