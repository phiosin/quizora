import { useState } from 'react';
import { CATEGORIES, CATEGORY_GROUPS, LEVEL_NAMES, LEVELS } from '../lib/categories';
import { generateRound } from '../lib/generate';
import { t } from '../lib/i18n';
import { go } from '../lib/router';
import type { Level, RoundSpec } from '../lib/types';
import RoundPlayer from '../rounds/RoundPlayer';
import { Logo } from './Home';
import { CategoryChip } from './NewMatch';

/** Everything pickable, plus the themed timelines and the quiz mix (hidden from duel offers). */
const PRACTICE = CATEGORIES.filter((c) => !c.hidden || (c.kind === 'chrono' && !!c.chrono) || c.id === 'tr-mix' || c.kind === 'cascade' || c.kind === 'music' || c.kind === 'odd');


const GROUPS = CATEGORY_GROUPS;

export default function Practice() {
  const [level, setLevel] = useState<Level>(1);
  const [mode, setMode] = useState<'random' | 'map-type' | 'map-locate'>('random');
  const [spec, setSpec] = useState<RoundSpec | null>(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [run, setRun] = useState(0);

  const start = async (catId: string) => {
    setBusy(catId);
    setErr('');
    try {
      setSpec(await generateRound(catId, level, mode === 'random' ? undefined : mode));
      setRun((r) => r + 1);
    } catch (e) {
      setErr(String((e as Error).message));
    }
    setBusy('');
  };

  if (spec)
    return (
      <RoundPlayer
        key={run}
        spec={spec}
        title={t('Practice')}
        onEnd={() => {}}
        onContinue={() => setSpec(null)}
        onBack={() => setSpec(null)}
      />
    );

  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/')}>
        {t('← Back')}
      </button>
      <h2>{t('Practice')}</h2>
      <div className="card">
        <h3>{t('Difficulty')}</h3>
        <div className="seg">
          {LEVELS.map((l) => (
            <button key={l} className={l === level ? 'on' : ''} onClick={() => setLevel(l)}>
              {LEVEL_NAMES[l]}
            </button>
          ))}
        </div>
        <h3>{t('Map mode')}</h3>
        <div className="seg">
          {(
            [
              ['random', t('Mixed')],
              ['map-type', t('Name the red ones')],
              ['map-locate', t('Find on map')],
            ] as const
          ).map(([v, label]) => (
            <button key={v} className={v === mode ? 'on' : ''} onClick={() => setMode(v)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {err && <p className="error">{err}</p>}
      {GROUPS.map((gr) => (
        <div key={gr.kind}>
          <h3 className="section-title">{gr.title}</h3>
          <div className="cat-grid">
            {PRACTICE.filter((c) => c.kind === gr.kind).map((c) => (
              <CategoryChip key={c.id} id={c.id} onClick={() => start(c.id)} note={busy === c.id ? t('loading…') : undefined} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
