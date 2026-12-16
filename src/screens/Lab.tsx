import { loadFeedback, type FeedbackRow } from '../lib/review';
import BossRace from '../components/rigs/BossRace';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import BossSays from '../components/rigs/BossSays';
import BossEncounter from '../components/rigs/BossEncounter';
import MedalWin from '../components/rigs/MedalWin';
import { AVATARS, AvatarIcon, type AvatarId } from '../components/rigs/avatars';
import { BOSS_DEFS, BossRig, bossDef, Medal, MedalBadge, type BossId, type BossMood } from '../components/rigs/bosses';
import BarnTrail, { BARN_STOPS } from '../components/trails/BarnTrail';
import ClockTrail, { CLOCK_STOPS } from '../components/trails/ClockTrail';
import OperaTrail, { OPERA_STOPS } from '../components/trails/OperaTrail';
import LabTrail, { LAB_STOPS } from '../components/trails/LabTrail';
import type { Stop } from '../components/trails/Trail';

type LairId = 'barn' | 'clock' | 'opera' | 'lab';
interface Lair {
  title: string;
  level: number;
  blurb: string;
  boss: BossId;
  stops: Stop[];
  start: string;
  Trail: (p: { reached: number; avatar: AvatarId; bossHere?: boolean; onArrive?: (stop: number) => void }) => React.ReactElement;
  won: string;
  lost: string;
  back: string;
  next: { boss: BossId; note: string; text: string; label: string };
}
const LAIRS: Record<LairId, Lair> = {
  barn: {
    title: 'The Old Barn',
    level: 1,
    blurb: "Each game is one move on the way up to Grimhoot's hayloft. Win a game, make the next move.",
    boss: 'owl',
    stops: BARN_STOPS,
    start: 'You sneak up to the old farm gate. It is locked with nothing but rust…',
    Trail: BarnTrail,
    won: 'Grimhoot is beaten. Bronze is yours!',
    lost: 'You lost the fight and a heart. Grimhoot knocks you back onto the barn roof. Your stars are still there: face the boss again, or play on for power-ups.',
    back: 'Back again, little one? Hoo. This time you stay down.',
    next: {
      boss: 'fox',
      note: 'A note flutters down from the hayloft, sealed in green wax…',
      text: '"So, you beat the old owl. Cute. Come to my Clocktower, darling, if you dare." — Madame Renard',
      label: 'Next: Silver · The Clocktower',
    },
  },
  clock: {
    title: 'The Clocktower',
    level: 2,
    blurb: "Each game is one move up the old town's clocktower, to Madame Renard's den under the spire.",
    boss: 'fox',
    stops: CLOCK_STOPS,
    start: 'Almost midnight in the old town. Not a soul in the square… except you.',
    Trail: ClockTrail,
    won: 'Madame Renard is beaten. Silver is yours!',
    lost: 'You lost the fight and a heart. Renard shoves you back down onto the minute hand. Your stars are still there: face the boss again, or play on for power-ups.',
    back: 'Back so soon, chéri? Time is not on your side.',
    next: {
      boss: 'maestro',
      note: 'A black envelope slides out of the clock, smelling of old velvet…',
      text: '"Bravo, little climber. Now come to my opera. Your final act awaits." — The Maestro',
      label: 'Next: Gold · The Haunted Opera',
    },
  },
  opera: {
    title: 'The Haunted Opera',
    level: 3,
    blurb: 'Each game is one move through the haunted opera house, up to the Maestro’s organ loft.',
    boss: 'maestro',
    stops: OPERA_STOPS,
    start: 'The doors of the old opera house swing open. Empty seats. Dust. Someone is playing the organ…',
    Trail: OperaTrail,
    won: 'The Maestro is beaten. Gold is yours!',
    lost: 'You lost the fight and a heart. The Maestro sweeps you off the loft and back into the opera box. Your stars are still there: face the boss again, or play on for power-ups.',
    back: 'An encore? How delightful. Take your bow, little one.',
    next: {
      boss: 'octopus',
      note: 'A soggy envelope slides under the organ, smelling of the sea…',
      text: '"Impressive. For a land creature. Come down to my lab, specimen. I have tests for you." — Dr. Octavia',
      label: 'Next: Platinum · The Sunken Lab',
    },
  },
  lab: {
    title: 'The Sunken Lab',
    level: 4,
    blurb: 'Each game is one move across the sea floor, up to Dr. Octavia’s glass dome.',
    boss: 'octopus',
    stops: LAB_STOPS,
    start: 'Deep down. Cold, dark water. Far above, a glass dome glows green…',
    Trail: LabTrail,
    won: 'Dr. Octavia is beaten. Platinum is yours!',
    lost: 'You lost the fight and a heart. Octavia flushes you back out through the airlock. Your stars are still there: face the boss again, or play on for power-ups.',
    back: 'Back for more tests, specimen? Excellent. Hold still.',
    next: {
      boss: 'bear',
      note: 'A bottle floats down past the dome, a map rolled up inside…',
      text: '"Ahoy, little crab. Ye beat the squid? Then come aboard my ship. We\'ll see how ye swim." — Captain Atlas',
      label: 'Next: Diamond · The Pirate Ship',
    },
  },
};
import { go } from '../lib/router';
import { SOUNDS, isMuted, setMuted, sfx, type SoundInfo } from '../lib/sound';

/**
 * The studio (#/lab): bosses, the Bronze trail and every sound, to look, listen and talk about them without
 * playing the game. English only on purpose: it is a tool for us, not for players.
 */
export default function Lab() {
  const [, force] = useState(0);
  return (
    <div className="screen lab">
      <div className="lab-bar">
        <button className="back" onClick={() => go('/')}>
          ← Back
        </button>
        <strong>Studio</strong>
        <button
          className="btn small"
          onClick={() => {
            setMuted(!isMuted());
            force((n) => n + 1);
          }}
        >
          {isMuted() ? 'Sound off' : 'Sound on'}
        </button>
      </div>
      <Lairs />
      <Bosses />
      <RaceDemo />
      <FeedbackList />
      <Soundboard />
    </div>
  );
}

// ---------------------------------------------------------------- review votes
/** What players said in review mode, grouped by question: removes first. */
function FeedbackList() {
  const [rows, setRows] = useState<FeedbackRow[] | null | 'loading'>('loading');
  const [game, setGame] = useState('');
  useEffect(() => {
    loadFeedback().then(setRows);
  }, []);
  if (rows === 'loading') return <section className="card lab-sec"><h2>Review votes</h2><p className="muted">Loading…</p></section>;
  if (!rows) return <section className="card lab-sec"><h2>Review votes</h2><p className="muted">The feedback table isn't there yet (or offline).</p></section>;
  const games = [...new Set(rows.map((r) => r.game))].sort();
  const byItem = new Map<string, FeedbackRow[]>();
  for (const r of rows.filter((r) => !game || r.game === game)) byItem.set(r.item, [...(byItem.get(r.item) ?? []), r]);
  const items = [...byItem.entries()].sort((a, b) => b[1].filter((r) => r.verdict === 'remove').length - a[1].filter((r) => r.verdict === 'remove').length);
  const download = () => {
    const blob = new Blob([JSON.stringify(rows, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'quizora-feedback.json';
    a.click();
  };
  return (
    <section className="card lab-sec">
      <h2>Review votes</h2>
      <p className="muted">{rows.length} votes on {new Set(rows.map((r) => r.item)).size} questions. Players vote under Single player → Review questions.</p>
      <div className="lab-row">
        <button className={`btn small ${!game ? 'primary' : ''}`} onClick={() => setGame('')}>All</button>
        {games.map((g) => (
          <button key={g} className={`btn small ${game === g ? 'primary' : ''}`} onClick={() => setGame(g)}>{g}</button>
        ))}
        <button className="btn small ghost" onClick={download}>Download JSON</button>
      </div>
      <div className="fb-list">
        {items.slice(0, 200).map(([item, rs]) => {
          const q = rs[0].question as { text?: string; answer?: string } | null;
          const rem = rs.filter((r) => r.verdict === 'remove').length;
          return (
            <div key={item} className={`fb-row ${rem ? 'bad' : 'ok'}`}>
              <div><strong>{q?.text ?? item}</strong> {q?.answer && <span className="muted">→ {q.answer}</span>}</div>
              <small className="muted">{item} · keep {rs.length - rem} · remove {rem}</small>
              {rs.filter((r) => r.note).map((r) => (
                <div key={r.id} className="fb-note">“{r.note}” <span className="muted">({r.player_name ?? '?'}, {r.lang})</span></div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- the bosses
/** The race after each boss round, per lair. */
function RaceDemo() {
  const [lv, setLv] = useState<1 | 2 | 3 | 4 | 5 | 6 | null>(null);
  const [ahead, setAhead] = useState(true);
  const ids = ['owl', 'fox', 'maestro', 'octopus', 'bear', 'dragon'] as const;
  return (
    <section className="card lab-sec">
      <h2>Boss race</h2>
      <p className="muted">After each boss round (the boats stay in duels): you and the boss race through the lair, then the boss gloats or winces.</p>
      <div className="lab-row">
        <button className={`btn ${ahead ? 'primary' : ''}`} onClick={() => setAhead(true)}>You ahead</button>
        <button className={`btn ${!ahead ? 'primary' : ''}`} onClick={() => setAhead(false)}>Boss ahead</button>
      </div>
      <div className="lab-row">
        {([1, 2, 3, 4, 5, 6] as const).map((l) => (
          <button key={l} className="btn" onClick={() => setLv(l)}>
            {bossDef(ids[l - 1]).name}
          </button>
        ))}
      </div>
      {lv && (
        <BossRace
          level={lv}
          boss={ids[lv - 1]}
          avatar="panda"
          round={0}
          total={3}
          me={ahead ? { before: 0, after: 640 } : { before: 0, after: 410 }}
          them={ahead ? { before: 0, after: 480 } : { before: 0, after: 590 }}
          onClose={() => setLv(null)}
        />
      )}
    </section>
  );
}

function Bosses() {
  const [id, setId] = useState<BossId>('owl');
  const [mood, setMood] = useState<BossMood>('appear');
  const [replay, setReplay] = useState(0);
  const [line, setLine] = useState<{ text: string; n: number } | null>(null);
  const def = bossDef(id);
  const playMood = (m: BossMood) => {
    setMood(m);
    setReplay((n) => n + 1);
    if (m === 'appear') sfx.bossAppear();
    if (m === 'taunt' || m === 'gloat') sfx.bossLaugh();
    if (m === 'hit') sfx.bossHit();
    if (m === 'defeated') sfx.victory();
  };
  const say = (k: keyof typeof def.lines) => {
    setLine({ text: def.lines[k], n: Date.now() });
    if (k === 'defeated') playMood('defeated');
    else if (k === 'hurt') playMood('hit');
    else {
      setMood('talk');
      setReplay((n) => n + 1);
    }
  };
  return (
    <section className="card lab-sec">
      <h2>The bosses</h2>
      <p className="muted">Six villains, one per level, each guarding a lair. Tap one, then try its moves and lines.</p>
      <div className="lab-boss-pick">
        {BOSS_DEFS.map((b) => (
          <button
            key={b.id}
            className={`lab-boss-tile ${b.id === id ? 'on' : ''}`}
            data-sfx="off"
            style={{ '--boss': b.glow } as React.CSSProperties}
            onClick={() => {
              setId(b.id);
              setLine(null);
              playMood('appear');
            }}
          >
            <BossRig id={b.id} size={62} mood="idle" />
            <span>{b.name}</span>
          </button>
        ))}
      </div>
      <div className="lab-boss-stage" style={{ '--boss': def.glow } as React.CSSProperties}>
        <BossRig key={id} id={id} mood={mood} replay={replay} size={230} />
        {line && (
          <BossSays
            key={line.n}
            text={line.text}
            voice={def.voice}
            color={def.glow}
            onDone={() => {
              if (mood === 'talk') setMood('idle');
            }}
          />
        )}
      </div>
      <div className="lab-boss-info">
        <strong>{def.name}</strong> · {def.lair}
        <div className="muted">{def.who}</div>
      </div>
      <div className="lab-row">
        {(['appear', 'idle', 'taunt', 'hit', 'gloat', 'defeated'] as BossMood[]).map((m) => (
          <button key={m} className={`btn small ${mood === m ? 'primary' : ''}`} data-sfx="off" onClick={() => playMood(m)}>
            {m[0].toUpperCase() + m.slice(1)}
          </button>
        ))}
      </div>
      <div className="lab-row">
        {(['intro', 'gloat', 'hurt', 'defeated'] as const).map((k) => (
          <button key={k} className="btn small ghost" data-sfx="off" onClick={() => say(k)}>
            Says: {k}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Boss fights: 8 stars reach the boss; extra stars become power-ups (fair ones, never double points). */
const STARS_TO_BOSS = 8;
type PowerUp = 'second' | 'swap' | 'fifty';
const POWERUPS: { id: PowerUp; icon: string; name: string; what: string }[] = [
  { id: 'second', icon: '♥', name: 'Second chance', what: 'One wrong answer doesn’t count' },
  { id: 'swap', icon: '⇄', name: 'Swap', what: 'Replace a question you don’t like' },
  { id: 'fifty', icon: '½', name: '50:50', what: 'Two wrong answers vanish' },
];
const powerUps = (stars: number) => Math.min(2, Math.floor(Math.max(0, stars - STARS_TO_BOSS) / 2));


// ---------------------------------------------------------------- the lairs, played through
function Lairs() {
  const [lair, setLair] = useState<LairId>('barn');
  const [avatar, setAvatar] = useState<AvatarId | null>(null);
  /** Medals won in this Studio session: the trophy case fills up as you beat lairs. */
  const [have, setHave] = useState<number[]>([]);
  return (
    <>
      <div className="lab-tabs">
        {(Object.keys(LAIRS) as LairId[]).map((k) => (
          <button key={k} className={`lab-tab ${lair === k ? 'on' : ''}`} onClick={() => setLair(k)} aria-label={LAIRS[k].title}>
            <MedalBadge level={LAIRS[k].level} size={40} />
          </button>
        ))}
      </div>
      <LairDemo key={lair} lair={LAIRS[lair]} avatar={avatar} setAvatar={setAvatar} have={have} onMedal={(lv) => setHave((h) => (h.includes(lv) ? h : [...h, lv]))} />
    </>
  );
}

type Phase = 'pick' | 'climb' | 'fight' | 'won' | 'over';

function LairDemo({
  lair: L,
  avatar: chosen,
  setAvatar,
  have,
  onMedal,
}: {
  lair: Lair;
  avatar: AvatarId | null;
  setAvatar: (a: AvatarId) => void;
  have: number[];
  onMedal: (level: number) => void;
}) {
  const [medal, setMedal] = useState<'show' | 'done' | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const LAST = L.stops.length - 1;
  const owl = bossDef(L.boss);
  const fox = bossDef(L.next.boss);
  const avatar = chosen ?? 'wolf';
  const [phase, setPhase] = useState<Phase>(chosen ? 'climb' : 'pick');
  const [picking, setPicking] = useState<AvatarId | null>(null);
  const [reached, setReached] = useState(0);
  /** Stars from games at this level: every 2 stars is one camp; 8 stars puts you at the boss's door. */
  const [stars, setStars] = useState(0);
  /** Power-ups taken into the fight (earned with stars beyond 8: every 2 extra = 1, at most 2). */
  const [picked, setPicked] = useState<PowerUp[]>([]);
  const [hearts, setHearts] = useState(3);
  const [broken, setBroken] = useState(-1);
  const [caption, setCaption] = useState<{ where?: string; text: string }>({ text: L.start });
  const [mood, setMood] = useState<BossMood>('appear');
  const [replay, setReplay] = useState(0);
  const [line, setLine] = useState<{ text: string; n: number } | null>(null);
  const [run, setRun] = useState(0);
  const busy = useRef(true); // the intro plays first
  /** Counts encounters with the boss (0 = none showing). The second time he greets you differently. */
  const [encounter, setEncounter] = useState(0);
  const [showEnc, setShowEnc] = useState(false);
  /** Set while you're knocked back down: arriving then keeps the loss message. */
  const fell = useRef(false);

  const boss = (m: BossMood) => {
    setMood(m);
    setReplay((n) => n + 1);
  };
  const say = (text: string) => setLine({ text, n: Date.now() });

  const arrive = (stop: number) => {
    busy.current = false;
    if (fell.current) {
      fell.current = false;
      return;
    }
    setCaption({ where: L.stops[stop].name, text: L.stops[stop].line });
    if (stop === LAST) {
      setEncounter((n) => n + 1);
      setShowEnc(true);
    }
  };

  const win = () => {
    if (busy.current) return;
    busy.current = true;
    boss('hit');
    sfx.bossHit();
    window.setTimeout(() => {
      boss('defeated');
      say(owl.lines.defeated);
      sfx.victory();
      setPhase('won');
      setCaption({ text: L.won });
      busy.current = false;
      window.setTimeout(() => setMedal('show'), 2200);
    }, 800);
  };

  const lose = () => {
    if (busy.current) return;
    busy.current = true;
    boss('gloat');
    sfx.bossLaugh();
    say(owl.lines.gloat);
    window.setTimeout(() => {
      const left = hearts - 1;
      setBroken(left);
      setHearts(left);
      sfx.heart();
      window.setTimeout(() => {
        setLine(null);
        fell.current = true;
        if (left <= 0) {
          setPhase('over');
          setReached(0);
          setStars(0);
          setPicked([]);
          setCaption({ text: 'No hearts left: the run is over. You tumble all the way back to the farm gate.' });
        } else {
          setPhase('climb');
          setReached(LAST - 1);
          setPicked([]);
          setCaption({ text: L.lost });
        }
      }, 900);
    }, 1500);
  };

  const restart = () => {
    setRun((n) => n + 1);
    setStars(0);
    setPicked([]);
    setEncounter(0);
    setReached(0);
    setHearts(3);
    setBroken(-1);
    setLine(null);
    setPhase('climb');
    busy.current = true;
    setCaption({ text: L.start });
  };

  if (phase === 'pick')
    return (
      <section className="card lab-sec">
        <h2>Choose your avatar</h2>
        <div className="lab-avatars">
          {AVATARS.map((a) => (
            <button key={a.id} className="lab-avatar" data-sfx="off" onClick={() => { sfx.toggle(); setPicking(a.id); }}>
              <AvatarIcon id={a.id} size={58} />
            </button>
          ))}
        </div>
        {picking && (
          <AvatarConfirm
            id={picking}
            onYes={() => {
              setAvatar(picking);
              setPicking(null);
              setPhase('climb');
              sfx.start();
            }}
            onNo={() => setPicking(null)}
          />
        )}
      </section>
    );

  return (
    <section className="card lab-sec">
      <div className="lair-title">
        <MedalBadge level={L.level} size={64} spin />
        <h2>{L.title}</h2>
      </div>
      <p className="muted">{L.blurb}</p>
      <div className="trail-head">
        <div className="trail-hearts">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`trail-heart ${i < hearts ? '' : 'gone'} ${i === broken ? 'breaking' : ''}`}>
              ♥
            </span>
          ))}
        </div>
        <div className="trail-stars" title="Stars: every 2 move you one camp, 8 reach the boss">
          {Array.from({ length: STARS_TO_BOSS }, (_, i) => (
            <span key={i} className={i < stars ? 'on' : ''}>
              ★
            </span>
          ))}
          {stars > STARS_TO_BOSS && <em>+{stars - STARS_TO_BOSS}</em>}
        </div>
      </div>
      <div className="trail-wrap">
        <L.Trail key={run} reached={reached} avatar={avatar} bossHere={phase === 'fight'} onArrive={arrive} />
      </div>
      {phase === 'climb' && reached === LAST - 1 && stars >= STARS_TO_BOSS && (
        <div className="boss-door" style={{ '--boss': owl.glow } as React.CSSProperties}>
          <strong>{owl.name} is waiting.</strong>
          <span className="muted">Face the boss now, or play on: every 2 extra stars earn a power-up (up to 2).</span>
          <div className="powerups">
            {POWERUPS.map((p) => {
              const on = picked.includes(p.id);
              const full = picked.length >= powerUps(stars) && !on;
              return (
                <button
                  key={p.id}
                  className={`powerup ${on ? 'on' : ''}`}
                  disabled={full}
                  data-sfx="off"
                  onClick={() => {
                    sfx.toggle();
                    setPicked((x) => (on ? x.filter((y) => y !== p.id) : [...x, p.id]));
                  }}
                >
                  <span className="pu-icon">{p.icon}</span>
                  <b>{p.name}</b>
                  <small>{p.what}</small>
                </button>
              );
            })}
          </div>
          <div className="muted pu-count">
            {powerUps(stars) === 0 ? 'No power-ups yet: 2 extra stars earn one.' : `${powerUps(stars)} power-up${powerUps(stars) > 1 ? 's' : ''} earned: pick ${powerUps(stars) > 1 ? 'them' : 'one'}.`}
          </div>
          <button
            className="btn primary"
            data-sfx="off"
            onClick={() => {
              if (busy.current) return;
              busy.current = true;
              setReached(LAST);
            }}
          >
            Face {owl.name} now
          </button>
        </div>
      )}
      <div className="trail-caption" key={caption.text}>
        {caption.where && <span className="trail-where">{caption.where}</span>}
        {caption.text}
      </div>

      {showEnc && (
        <BossEncounter
          boss={L.boss}
          avatar={avatar}
          line={encounter > 1 ? L.back : undefined}
          onFight={() => {
            setShowEnc(false);
            setLine(null);
            setPhase('fight');
            boss('taunt');
          }}
        />
      )}
      {(phase === 'fight' || phase === 'won') && (
        <div ref={stage} className="lab-boss-stage fight" style={{ '--boss': owl.glow } as React.CSSProperties}>
          <BossRig id={L.boss} mood={mood} replay={replay} size={200} />
          {line && <BossSays key={line.n} text={line.text} voice={owl.voice} color={owl.glow} onDone={() => mood === 'talk' && boss('idle')} />}
        </div>
      )}

      <div className="lab-row">
        {phase === 'climb' && reached < LAST && (
          <div className="lab-games">
            {[
              { n: 1, label: 'Weak game' },
              { n: 3, label: 'Good game' },
              { n: 6, label: 'Great game' },
            ].map((g) => (
              <button
                key={g.n}
                className="btn small"
                data-sfx="off"
                onClick={() => {
                  if (busy.current) return;
                  const total = stars + g.n;
                  setStars(total);
                  sfx.star();
                  const camp = Math.min(LAST - 1, Math.floor(total / 2));
                  if (camp > reached) {
                    busy.current = true;
                    setReached(camp);
                  } else if (reached === LAST - 1) {
                    setCaption({ text: total - STARS_TO_BOSS >= 4 ? 'Power-ups full. Time to face the boss!' : `+${g.n} ★. ${powerUps(total) > powerUps(stars) ? 'A power-up earned!' : 'Two extra stars make a power-up.'}` });
                  } else {
                    setCaption({ text: `+${g.n} ★. Not enough for a jump: every camp costs 2 stars.` });
                  }
                }}
              >
                {g.label} <span className="muted">+{g.n} ★</span>
              </button>
            ))}
          </div>
        )}
        {phase === 'fight' && picked.length > 0 && (
          <div className="pu-taken">
            {picked.map((id) => {
              const p = POWERUPS.find((x) => x.id === id)!;
              return (
                <span key={id} className="powerup on small">
                  <span className="pu-icon">{p.icon}</span> {p.name}
                </span>
              );
            })}
          </div>
        )}
        {phase === 'fight' && (
          <>
            <button className="btn primary" data-sfx="off" onClick={win}>
              Win the fight
            </button>
            <button className="btn" data-sfx="off" onClick={lose}>
              Lose the fight
            </button>
          </>
        )}
      </div>

      {medal === 'show' && (
        <MedalWin
          level={L.level}
          lair={L.title}
          have={have}
          from={stage.current?.querySelector('[data-medal]')?.getBoundingClientRect() ?? null}
          onDone={() => {
            onMedal(L.level);
            setMedal('done');
          }}
        />
      )}
      {phase === 'won' && medal === 'done' && (
        <div className="lair-segue" style={{ '--boss': fox.glow } as React.CSSProperties}>
          <div className="segue-note">{L.next.note}</div>
          <BossRig id={L.next.boss} mood="appear" size={120} />
          <BossSays text={L.next.text} voice={fox.voice} color={fox.glow} />
          <div className="segue-next">{L.next.label}</div>
        </div>
      )}
      {(phase === 'won' || phase === 'over') && (
        <div className="lab-row">
          <button className="btn small ghost" onClick={restart}>
            Replay this demo
          </button>
        </div>
      )}
    </section>
  );
}

/** The avatar you tapped jumps to the middle of the screen: keep it, or pick another. */
function AvatarConfirm({ id, onYes, onNo }: { id: AvatarId; onYes: () => void; onNo: () => void }) {
  return createPortal(
    <div className="av-confirm" onClick={onNo}>
      <div className="av-confirm-card" onClick={(e) => e.stopPropagation()}>
        <div className="av-confirm-rays" />
        <div className="av-confirm-hero">
          <AvatarIcon id={id} size={150} />
        </div>
        <div className="av-confirm-q">This one?</div>
        <div className="lab-row">
          <button className="btn primary" onClick={onYes}>
            Let's go!
          </button>
          <button className="btn" onClick={onNo}>
            Pick another
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ---------------------------------------------------------------- sounds
function Soundboard() {
  const groups = [...new Set(SOUNDS.map((s) => s.group))];
  return (
    <section className="card lab-sec">
      <h2>Soundboard</h2>
      <p className="muted">All sounds are made in the browser: nothing to download. Tap to listen (turn your phone's volume up).</p>
      {groups.map((g) => (
        <div key={g} className="lab-group">
          <h3>{g}</h3>
          <div className="lab-sounds">
            {SOUNDS.filter((s) => s.group === g).map((s: SoundInfo) => (
              <button key={s.id} className="lab-sound" data-sfx="off" onClick={s.play}>
                <strong>▶ {s.name}</strong>
                <span>{s.when}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <h3>Boss voices</h3>
      <div className="lab-sounds">
        {BOSS_DEFS.map((b) => (
          <BossVoice key={b.id} id={b.id} />
        ))}
      </div>
    </section>
  );
}

function BossVoice({ id }: { id: BossId }) {
  const b = bossDef(id);
  const [n, setN] = useState(0);
  return (
    <button className="lab-sound" data-sfx="off" onClick={() => setN(Date.now())}>
      <strong>▶ {b.name}</strong>
      {n ? <BossSays key={n} text={b.lines.gloat} voice={b.voice} color={b.glow} /> : <span>{b.lines.gloat}</span>}
    </button>
  );
}
