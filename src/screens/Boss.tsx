import { CatIcon, GAME_ICON, gameIconOf, Icon, levelIcon } from '../components/Icon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { catById, LEVEL_NAMES } from '../lib/categories';
import { t } from '../lib/i18n';
import {
  allBeaten,
  bossReady,
  bossScore,
  buildBossRounds,
  chapterOf,
  currentLevel,
  GAMES,
  loadJourney,
  recordBoss,
  HEARTS,
  takePowerUps,
  BOSS_SPECIAL,
} from '../lib/journey';
import { go } from '../lib/router';
import { sfx } from '../lib/sound';
import type { Level, RoundResult, RoundSpec } from '../lib/types';
import RoundPlayer from '../rounds/RoundPlayer';
import BossEncounter from '../components/rigs/BossEncounter';
import BossRace from '../components/rigs/BossRace';
import MedalWin from '../components/rigs/MedalWin';
import { BossRig, bossDef } from '../components/rigs/bosses';
import type { AvatarId } from '../components/rigs/avatars';
import { BOSS_OF, LAIRS } from '../components/lair/lairs';
import { powerInfo, PowerCtx, powersFor, type PowerUp } from '../lib/powerups';
import { localizeChoice } from '../lib/generate';
import { Logo } from './Home';

interface Fight {
  level: Level;
  rounds: RoundSpec[];
  mine: (RoundResult | null)[];
  /** The boss's score per round, rolled when the fight starts (shown after each round). */
  boss: number[];
  startedAt: number;
  recorded?: boolean;
  /** Power-ups still unused in this fight, and spare rounds to take Swap questions from. */
  powers?: PowerUp[];
  spares?: (RoundSpec | null)[];
  /** Hearts left after a lost fight, and whether that ended the run. */
  hearts?: number;
  runOver?: boolean;
}
const KEY = 'quizora:boss-fight';
const loadFight = (): Fight | null => {
  try {
    const f = JSON.parse(localStorage.getItem(KEY) || 'null');
    return f && Array.isArray(f.rounds) ? f : null;
  } catch {
    return null;
  }
};
const saveFight = (f: Fight | null) => {
  try {
    if (f) localStorage.setItem(KEY, JSON.stringify(f));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
};

/** Start a Practice round of a game ("Try it" after an unlock). */
export function tryInPractice(category: string, level: Level) {
  try {
    sessionStorage.setItem('quizora:try', JSON.stringify({ category, level }));
  } catch {
    /* ignore */
  }
  go('/practice');
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

/** You against a level's boss: its games, round by round, with a race after each. */
export default function BossScreen() {
  const [j, setJ] = useState(loadJourney);
  const [fight, setFight] = useState<Fight | null>(loadFight);
  const [playing, setPlaying] = useState<number | null>(null);
  const [race, setRace] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [askSound, setAskSound] = useState(false);
  /** The encounter (spotted, slash, versus) plays once before a new fight. */
  const [met, setMet] = useState(false);

  useEffect(() => saveFight(fight), [fight]);

  const level = fight?.level ?? currentLevel(j);
  const rigId = BOSS_OF[level];
  const rig = bossDef(rigId);
  const ch = chapterOf(level);
  const boss = ch.boss;
  const losses = j.losses[level] ?? 0;

  const start = async (sound: boolean) => {
    setBusy(true);
    setErr('');
    try {
      const rounds = await buildBossRounds(level, sound);
      // power-ups picked at the door are spent now; Swap needs spare questions of the same kinds
      const powers = takePowerUps();
      let spares: (RoundSpec | null)[] | undefined;
      if (powers.includes('swap')) {
        const more = await buildBossRounds(level, sound).catch(() => [] as RoundSpec[]);
        spares = await Promise.all(
          rounds.map(async (r, k) => {
            const s = more.find((m, i) => m.type === r.type && (i === k || !rounds.some((x) => x === m)));
            if (!s || !powersFor(r).includes('swap')) return null;
            return s.type === 'choice' ? { ...s, questions: await localizeChoice(s.questions) } : s;
          }),
        );
      }
      sfx.start();
      setFight({ level, rounds, mine: rounds.map(() => null), boss: rounds.map((r) => bossScore(r, level, losses)), startedAt: Date.now(), powers, spares });
      setAskSound(false);
      setPlaying(0);
    } catch (e) {
      setErr(String((e as Error).message));
    }
    setBusy(false);
  };

  // The fight is over once every round is played: record the outcome once
  const over = !!fight && fight.mine.every((r) => r?.status === 'done') && race === null && playing === null;
  const myTotal = fight ? sum(fight.mine.map((r) => r?.score ?? 0)) : 0;
  const bossTotal = fight ? sum(fight.boss) : 0;
  const won = myTotal >= bossTotal;
  const recordedAt = useRef(0);
  useEffect(() => {
    if (!fight || !over || fight.recorded || recordedAt.current === fight.startedAt) return;
    recordedAt.current = fight.startedAt;
    const res = recordBoss(fight.level, won);
    if (won) sfx.victory();
    else sfx.heart();
    setJ(loadJourney());
    setFight({ ...fight, recorded: true, hearts: res.hearts, runOver: res.runOver });
  }, [fight, over, won]);

  if (fight && playing !== null) {
    const i = playing;
    const kit = {
      left: fight.powers ?? [],
      use: (p: PowerUp) => setFight((f) => f && { ...f, powers: (f.powers ?? []).filter((x) => x !== p) }),
      spare: fight.spares?.[i] ?? undefined,
    };
    return (
      <PowerCtx.Provider value={kit}>
      <RoundPlayer
        key={`${fight.startedAt}-${i}`}
        spec={fight.rounds[i]}
        title={t('{boss} · round {n} of {total}', { boss: boss.name, n: i + 1, total: fight.rounds.length })}
        onStart={() =>
          setFight((f) => f && { ...f, mine: f.mine.map((r, k) => (k === i ? { status: 'started', score: 0, correct: 0, total: 0, errors: 0, timeUsed: 0 } : r)) })
        }
        onEnd={(r) => setFight((f) => f && { ...f, mine: f.mine.map((x, k) => (k === i ? r : x)) })}
        onContinue={() => {
          setPlaying(null);
          setRace(i);
        }}
        onBack={() => setPlaying(null)}
      />
      </PowerCtx.Provider>
    );
  }

  if (fight && race !== null) {
    const i = race;
    const mineBefore = sum(fight.mine.slice(0, i).map((r) => r?.score ?? 0));
    const mineAfter = mineBefore + (fight.mine[i]?.score ?? 0);
    const bossBefore = sum(fight.boss.slice(0, i));
    const bossAfter = bossBefore + fight.boss[i];
    const quips = mineAfter >= bossAfter ? boss.ahead : boss.behind;
    // first round: the boss's own hurt / gloat line; after that its other quips, so it never repeats itself
    const line = i === 0 ? undefined : quips[(i + fight.startedAt) % quips.length];
    return (
      <BossRace
        key={i}
        level={fight.level}
        boss={rigId}
        avatar={(j.avatar ?? 'wolf') as AvatarId}
        round={i}
        total={fight.rounds.length}
        me={{ before: mineBefore, after: mineAfter }}
        them={{ before: bossBefore, after: bossAfter }}
        line={line}
        onClose={() => {
          setRace(null);
          if (i + 1 < fight.rounds.length) setPlaying(i + 1);
        }}
      />
    );
  }

  if (fight && over) return <BossEnd fight={fight} won={won} myTotal={myTotal} bossTotal={bossTotal} onRematch={() => setFight(null)} />;

  // A fight in progress (e.g. after a reload): carry on
  if (fight) {
    const next = fight.mine.findIndex((r) => r?.status !== 'done');
    return (
      <div className="screen">
        <Logo />
        <button className="back" onClick={() => go('/adventure')}>
          {t('← Back')}
        </button>
        <div className="card center boss-intro" style={{ '--boss': rig.glow } as React.CSSProperties}>
          <BossRig id={rigId} mood="idle" size={170} />
          <h2>{boss.name}</h2>
          <PowersLeft powers={fight.powers} />
          <p className="muted">{t('The fight is on: round {n} of {total}.', { n: next + 1, total: fight.rounds.length })}</p>
          <button className="btn primary wide big" onClick={() => setPlaying(next)}>
            {t('▶ Play round {n}', { n: next + 1 })}
          </button>
        </div>
      </div>
    );
  }

  if (!bossReady(j) || allBeaten(j)) {
    return (
      <div className="screen">
        <Logo />
        <button className="back" onClick={() => go('/adventure')}>
          {t('← Back')}
        </button>
        <div className="card center">
          <p>{allBeaten(j) ? t('👑 Journey complete! You beat the Grandmaster.') : t('Collect more stars in the Arcade to summon the boss.')}</p>
          <button className="btn primary" onClick={() => go('/adventure')}>
            {t('🕹️ Arcade')}
          </button>
        </div>
      </div>
    );
  }

  const games = ch.bossGames.length ? ch.bossGames.map((g) => GAMES[g]) : null;
  const needsSound = level === 3 || level === 6;
  const fightNow = () => (needsSound ? setAskSound(true) : start(false));
  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/adventure')}>
        {t('← Back')}
      </button>
      {!met && (
        <BossEncounter
          boss={rigId}
          avatar={(j.avatar ?? 'wolf') as AvatarId}
          line={losses > 0 ? t(rig.lines.gloat) : t(rig.lines.intro)}
          onFight={() => {
            setMet(true);
            fightNow();
          }}
        />
      )}
      <div className="card center boss-intro" style={{ '--boss': rig.glow } as React.CSSProperties}>
        <div className={`level-badge l${level}`}>
          <Icon name={levelIcon(level)} size={18} /> {LAIRS[level] ? t(LAIRS[level]!.title) : LEVEL_NAMES[level]} · {t('Boss')}
        </div>
        <BossRig id={rigId} mood="taunt" size={170} />
        <h2>{boss.name}</h2>
        <PowersLeft powers={(j.powerups ?? []).slice(0, 2)} />
        <p className="boss-taunt">“{boss.taunt}”</p>
        <div className="boss-games">
          {games
            ? games.map((g) => (
                <span key={g.name} className="pill">
                  <Icon name={gameIconOf(g)} size={18} /> {g.name}
                </span>
              ))
            : (
                <span className="pill">{t('🎲 Anything you’ve unlocked, {n} rounds', { n: boss.rounds })}</span>
              )}
        </div>
        <p className="muted small">{t('Beat the boss’s total to win. Its form varies from fight to fight: sometimes you get lucky.')}</p>
        <Hearts n={j.hearts} />
        {losses > 0 && <p className="small boss-tired">{t('😮‍💨 The boss is getting tired: a little weaker after each lost fight.')}</p>}
        {err && <p className="error">{err}</p>}
        {askSound ? (
          <div className="sound-row">
            <span>{t('🎧 Can you play sound right now?')}</span>
            <button className="btn small" disabled={busy} onClick={() => start(true)}>
              {t('🔊 Yes')}
            </button>
            <button className="btn small ghost" disabled={busy} onClick={() => start(false)}>
              {t('🔇 No')}
            </button>
          </div>
        ) : (
          <button className="btn primary wide big" disabled={busy} onClick={fightNow}>
            {busy ? t('The boss is getting ready…') : t('⚔️ Challenge')}
          </button>
        )}
      </div>
    </div>
  );
}

function BossEnd({ fight, won, myTotal, bossTotal, onRematch }: { fight: Fight; won: boolean; myTotal: number; bossTotal: number; onRematch: () => void }) {
  const boss = chapterOf(fight.level).boss;
  const rig = bossDef(BOSS_OF[fight.level]);
  // A win: the boss's medal zooms into a close-up, then into your trophy case
  const [medal, setMedal] = useState(won);
  const [have] = useState(() => loadJourney().beaten.filter((l) => l !== fight.level));
  // Leaving the end screen closes the fight
  const leave = (to: () => void) => {
    saveFight(null);
    to();
  };
  const next = fight.level < 6 ? chapterOf((fight.level + 1) as Level) : null;
  const confetti = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        dur: 2.2 + Math.random() * 1.6,
        color: ['var(--pink)', 'var(--teal)', 'var(--yellow)', 'var(--purple)', 'var(--orange)'][i % 5],
      })),
    [],
  );
  return (
    <div className="screen boss-end">
      {medal && (
        <MedalWin
          level={fight.level}
          lair={LAIRS[fight.level] ? t(LAIRS[fight.level]!.title) : LEVEL_NAMES[fight.level]}
          have={have}
          onDone={() => setMedal(false)}
        />
      )}
      {won && (
        <div className="gameover-confetti" aria-hidden>
          {confetti.map((c, i) => (
            <i key={i} style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, animationDuration: `${c.dur}s` }} />
          ))}
        </div>
      )}
      <Logo />
      <div className="card center boss-intro">
        <div style={{ '--boss': rig.glow } as React.CSSProperties}>
          <BossRig id={BOSS_OF[fight.level]} mood={won ? 'defeated' : 'gloat'} size={170} />
        </div>
        <p className="boss-taunt">“{t(won ? rig.lines.defeated : rig.lines.gloat)}”</p>
        <h2 className={won ? 'boss-won' : 'boss-lost'}>{won ? t('🏆 You beat {boss}!', { boss: boss.name }) : t('{boss} wins this time', { boss: boss.name })}</h2>
        <div className="boss-score">
          <span>
            {t('You')} <strong>{myTotal}</strong>
          </span>
          <span>:</span>
          <span>
            <strong>{bossTotal}</strong> {boss.name.split(' ').pop()}
          </span>
        </div>
        <div className="boss-rounds">
          {fight.rounds.map((r, i) => {
            const c = catById(r.category);
            const a = fight.mine[i]?.score ?? 0;
            return (
              <div key={i} className={`path-sum-row ${a >= fight.boss[i] ? 'ok' : 'bad'}`}>
                <span>
                  <CatIcon c={c} size={18} /> {c.name}
                </span>
                <strong>
                  {a} : {fight.boss[i]}
                </strong>
              </div>
            );
          })}
        </div>
        {won ? (
          next ? (
            <div className="unlock-head">{t('{icon} {level} unlocked!', { icon: '', level: LEVEL_NAMES[next.level] })}</div>
          ) : (
            <div className="unlock-head">{t('👑 Journey complete! You beat the Grandmaster.')}</div>
          )
        ) : (
          <>
            <Hearts n={fight.hearts ?? 0} lost />
            {fight.runOver ? (
              <p className="run-over">
                {t('That was your last heart: run over. You reached {level}.', { level: LEVEL_NAMES[fight.level] })}
                <br />
                <span className="muted">{t('The next run starts at Bronze with 3 hearts.')}</span>
              </p>
            ) : (
              <p className="muted">{t('You lost a heart. The boss rolls its form again, and gets a little weaker.')}</p>
            )}
          </>
        )}
      </div>

      {won && next && (
        <div className="unlock-cards">
          <h3 className="section-title">{t('Next boss’s special game')}</h3>
          {[BOSS_SPECIAL[next.level]].map((g, k) => {
            const info = GAMES[g];
            return (
              <div key={g} className="unlock-card" style={{ animationDelay: `${0.3 + k * 0.25}s` }}>
                <span className="unlock-emoji"><Icon name={GAME_ICON[g]} size={36} /></span>
                <div className="unlock-text">
                  <strong>{info.name}</strong>
                  <small>{info.how}</small>
                </div>
                {g === 'image' && !catExists(info.practice) ? (
                  <span className="muted small">{t('Coming soon')}</span>
                ) : (
                  <button className="btn small" onClick={() => leave(() => tryInPractice(info.practice, next.level))}>
                    {t('Try it')}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="row-gap">
        {won ? (
          <button className="btn primary wide big" onClick={() => leave(() => go('/adventure'))}>
            {next ? t('▶ On to {level}', { level: LEVEL_NAMES[next.level] }) : t('🕹️ Arcade')}
          </button>
        ) : fight.runOver ? (
          <button className="btn primary wide big" onClick={() => leave(() => go('/adventure'))}>
            {t('▶ Start a new run')}
          </button>
        ) : (
          <button className="btn primary wide big" onClick={onRematch}>
            {t('⚔️ Rematch')}
          </button>
        )}
        <button className="link center" onClick={() => leave(() => go('/adventure'))}>
          {t('Back to the Arcade')}
        </button>
      </div>
    </div>
  );
}

const catExists = (id: string) => !!catById(id);

/** The power-ups you bring into (or still have in) this fight. */
function PowersLeft({ powers }: { powers?: PowerUp[] }) {
  if (!powers?.length) return null;
  return (
    <div className="pu-taken">
      {powers.map((p) => (
        <span key={p} className="powerup on small" title={powerInfo(p).what}>
          <span className="pu-icon">{powerInfo(p).icon}</span> {powerInfo(p).name}
        </span>
      ))}
    </div>
  );
}

/** Hearts left in the run (the lost one shakes). */
export function Hearts({ n, lost }: { n: number; lost?: boolean }) {
  return (
    <div className="hearts" aria-label={t('{n} of {max} hearts left', { n, max: HEARTS })}>
      {Array.from({ length: HEARTS }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={`heart ${i < n ? 'full' : 'empty'} ${lost && i === n ? 'just-lost' : ''}`}>
          <path d="M12 20.5C6.5 16.4 3 13.2 3 9.2 3 6.6 5 4.6 7.5 4.6c1.8 0 3.4 1 4.5 2.6 1.1-1.6 2.7-2.6 4.5-2.6C19 4.6 21 6.6 21 9.2c0 4-3.5 7.2-9 11.3z" />
        </svg>
      ))}
    </div>
  );
}
