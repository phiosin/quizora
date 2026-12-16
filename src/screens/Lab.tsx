import { useState } from 'react';
import Mountain from '../components/Mountain';
import Hoot, { type BossMood } from '../components/rigs/Hoot';
import { go } from '../lib/router';
import { SOUNDS, isMuted, setMuted, type SoundInfo } from '../lib/sound';

/**
 * The studio (#/lab): every sound, the boss animations and the mountain in one place, to look, listen and
 * talk about them without playing the game. English only on purpose: it is a tool for us, not for players.
 */
export default function Lab() {
  const [mood, setMood] = useState<BossMood>('idle');
  const [reached, setReached] = useState(0);
  const [, force] = useState(0);
  const STOPS = 4;
  const groups = [...new Set(SOUNDS.map((s) => s.group))];
  const moods: { m: BossMood; label: string; sound?: string }[] = [
    { m: 'idle', label: 'Idle' },
    { m: 'taunt', label: 'Taunt', sound: 'bosslaugh' },
    { m: 'hit', label: 'Hit', sound: 'bosshit' },
    { m: 'gloat', label: 'Gloat', sound: 'bosslaugh' },
    { m: 'defeated', label: 'Defeated', sound: 'victory' },
  ];
  const play = (id: string) => SOUNDS.find((s) => s.id === id)?.play();
  const [k, setK] = useState(0);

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

      <section className="card lab-sec">
        <h2>Boss: Professor Hoot</h2>
        <p className="muted">Drawn as one SVG with named parts (head, wings, lids, brows, beak, hat), moved by clips. Blinks and glances come at random while idle.</p>
        <div className="lab-stage">
          <Hoot key={k} mood={mood} size={220} />
        </div>
        <div className="lab-row">
          {moods.map((x) => (
            <button
              key={x.m}
              className={`btn small ${mood === x.m ? 'primary' : ''}`}
              data-sfx="off"
              onClick={() => {
                if (mood === x.m) setK((n) => n + 1);
                setMood(x.m);
                if (x.sound) play(x.sound);
              }}
            >
              {x.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card lab-sec">
        <h2>The climb</h2>
        <p className="muted">Games are camps on a winding trail; the boss waits on the summit. Each game you finish, you climb to the next camp.</p>
        <Mountain stops={STOPS} reached={reached} boss={reached > STOPS ? 'taunt' : 'idle'} />
        <div className="lab-row">
          <button className="btn small primary" data-sfx="off" disabled={reached > STOPS} onClick={() => setReached((r) => r + 1)}>
            Finish a game
          </button>
          <button className="btn small" onClick={() => setReached(0)}>
            Back to the foot
          </button>
        </div>
      </section>

      <section className="card lab-sec">
        <h2>Soundboard</h2>
        <p className="muted">All sounds are made in the browser: nothing to download. Tap to listen.</p>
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
      </section>
    </div>
  );
}
