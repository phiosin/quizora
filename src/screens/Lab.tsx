import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import BossSays from '../components/rigs/BossSays';
import BossEncounter from '../components/rigs/BossEncounter';
import { AVATARS, AvatarIcon, type AvatarId } from '../components/rigs/avatars';
import { BOSS_DEFS, BossRig, bossDef, type BossId, type BossMood } from '../components/rigs/bosses';
import BarnTrail, { BARN_STOPS } from '../components/trails/BarnTrail';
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
      <Bosses />
      <BronzeDemo />
      <Soundboard />
    </div>
  );
}

// ---------------------------------------------------------------- the bosses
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

// ---------------------------------------------------------------- the Bronze trail, played through
type Phase = 'pick' | 'climb' | 'fight' | 'won' | 'over';

function BronzeDemo() {
  const LAST = BARN_STOPS.length - 1;
  const owl = bossDef('owl');
  const fox = bossDef('fox');
  const [avatar, setAvatar] = useState<AvatarId>('wolf');
  const [phase, setPhase] = useState<Phase>('pick');
  const [picking, setPicking] = useState<AvatarId | null>(null);
  const [reached, setReached] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [broken, setBroken] = useState(-1);
  const [caption, setCaption] = useState(BARN_STOPS[0].line);
  const [mood, setMood] = useState<BossMood>('appear');
  const [replay, setReplay] = useState(0);
  const [line, setLine] = useState<{ text: string; n: number } | null>(null);
  const [run, setRun] = useState(0);
  const busy = useRef(false);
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
    setCaption(BARN_STOPS[stop].line);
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
      setCaption('Grimhoot is beaten. Bronze is yours!');
      busy.current = false;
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
          setCaption('No hearts left: the run is over. You tumble all the way back to the farm gate.');
        } else {
          setPhase('climb');
          setReached(LAST - 1);
          setCaption(`You lost the fight and a heart. Grimhoot knocks you back onto the barn roof: win one more game to climb back up.`);
        }
      }, 900);
    }, 1500);
  };

  const restart = () => {
    setRun((n) => n + 1);
    setEncounter(0);
    setReached(0);
    setHearts(3);
    setBroken(-1);
    setLine(null);
    setPhase('climb');
    setCaption(BARN_STOPS[0].line);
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
      <h2>Bronze: the Old Barn</h2>
      <p className="muted">Each game is one move on the way up to Grimhoot's hayloft. Win a game, make the next move.</p>
      <div className="trail-head">
        <div className="trail-hearts">
          {[0, 1, 2].map((i) => (
            <span key={i} className={`trail-heart ${i < hearts ? '' : 'gone'} ${i === broken ? 'breaking' : ''}`}>
              ♥
            </span>
          ))}
        </div>
        <span className="muted">
          {reached < LAST ? `Move ${reached} of ${LAST - 1}` : 'Boss fight'}
        </span>
      </div>
      <div className="trail-wrap">
        <BarnTrail key={run} reached={reached} avatar={avatar} bossHere={phase === 'fight'} onArrive={arrive} />
      </div>
      <div className="trail-caption" key={caption}>
        {caption}
      </div>

      {showEnc && (
        <BossEncounter
          boss="owl"
          avatar={avatar}
          line={encounter > 1 ? 'Back again, little one? Hoo. This time you stay down.' : undefined}
          onFight={() => {
            setShowEnc(false);
            setLine(null);
            setPhase('fight');
            boss('taunt');
          }}
        />
      )}
      {(phase === 'fight' || phase === 'won') && (
        <div className="lab-boss-stage fight" style={{ '--boss': owl.glow } as React.CSSProperties}>
          <BossRig id="owl" mood={mood} replay={replay} size={200} />
          {line && <BossSays key={line.n} text={line.text} voice={owl.voice} color={owl.glow} onDone={() => mood === 'talk' && boss('idle')} />}
        </div>
      )}

      <div className="lab-row">
        {phase === 'climb' && reached < LAST && (
          <button
            className="btn primary"
            data-sfx="off"
            onClick={() => {
              if (busy.current) return;
              busy.current = true;
              setReached((r) => r + 1);
            }}
          >
            Win a game: make the next move
          </button>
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

      {phase === 'won' && (
        <div className="segue" style={{ '--boss': fox.glow } as React.CSSProperties}>
          <div className="segue-note">A note flutters down from the hayloft, sealed in green wax…</div>
          <BossRig id="fox" mood="appear" size={120} />
          <BossSays text={'"So, you beat the old owl. Cute. Come to my Clocktower, darling, if you dare." — Madame Renard'} voice={fox.voice} color={fox.glow} />
          <div className="segue-next">Next: Silver · The Clocktower</div>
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
