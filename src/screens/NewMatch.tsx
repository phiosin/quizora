import { coopAdventureRounds } from './Coop';
import { LAIRS } from '../components/lair/lairs';
import type { GameRow } from '../lib/types';
import { CatIcon, Icon } from '../components/Icon';
import { useState } from 'react';
import { backend } from '../lib/backend';
import { catById, FORMATS, LEVEL_NAMES, LEVELS, randomPresets, roundsFor } from '../lib/categories';
import { newCode } from '../lib/codes';
import { getProfile, rememberGame } from '../lib/profile';
import { go } from '../lib/router';
import type { DifficultySetting, Level } from '../lib/types';
import { ARCADE_ROUNDS } from '../lib/arcade';
import { LevelPicker } from './Arcade';
import { cannotOpen } from '../lib/limits';
import { Logo } from './Home';
import { t, tn } from '../lib/i18n';

export const DIFFICULTY_OPTIONS: { label: string; value: DifficultySetting }[] = [
  ...LEVELS.map((l) => ({ label: LEVEL_NAMES[l], value: { kind: 'fixed', level: l } as DifficultySetting })),
  ...([1, 3, 4] as Level[]).map((start) => ({
    label: t('Rising ↗ {a}→{b}', { a: LEVEL_NAMES[start], b: LEVEL_NAMES[(start + 2) as Level] }),
    value: { kind: 'rising', start } as DifficultySetting,
  })),
];

export function CategoryChip({ id, vetoed, onClick, note, locked }: { id: string; vetoed?: boolean; onClick?: () => void; note?: string; locked?: boolean }) {
  const c = catById(id);
  return (
    <button type="button" className={`cat-chip k-${c.kind} ${vetoed ? 'vetoed' : ''} ${locked ? 'locked' : ''}`} onClick={onClick} disabled={!onClick}>
      <span className="cat-emoji"><CatIcon c={c} /></span>
      <span className="cat-name">{c.name}</span>
      {vetoed && <span className="veto-mark">✕</span>}
      {note && <span className="cat-note">{note}</span>}
    </button>
  );
}

export default function NewMatch({ mode: mode0 = 'arcade', coop = false }: { mode?: 'arcade' | 'custom' | 'adventure'; coop?: boolean }) {
  const [mode, setMode] = useState<'arcade' | 'custom' | 'adventure'>(mode0);
  const adv = mode === 'adventure' ? coopAdventureRounds() : null;
  const [level, setLevel] = useState<Level>(1);
  const [diff, setDiff] = useState(0);
  const [format, setFormat] = useState(FORMATS[0]);
  const [offer, setOffer] = useState(() => randomPresets(FORMATS[0].presets));
  const [rerolls, setRerolls] = useState(2);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const create = async () => {
    setBusy(true);
    setErr('');
    const p = getProfile();
    const why = await cannotOpen(p.id);
    if (why) {
      setErr(why);
      setBusy(false);
      return;
    }
    for (let attempt = 0; attempt < 4; attempt++) {
      const code = newCode();
      try {
        await backend.createGame({
          id: code,
          host_id: p.id,
          host_name: p.name || t('Player'),
          guest_id: null,
          guest_name: null,
          settings: {
            ...(adv
              ? { mode, difficulty: { kind: 'fixed', level: adv.level }, seenAt: Date.now(), presets: adv.rounds, picks: 0, adv: { level: adv.level } }
              : mode === 'arcade'
                ? { mode, difficulty: { kind: 'fixed', level }, seenAt: Date.now(), presets: ARCADE_ROUNDS, picks: 0 }
                : { mode, difficulty: DIFFICULTY_OPTIONS[diff].value, seenAt: Date.now(), presets: format.presets, picks: format.picks }),
            ...(coop || adv ? { coop: true } : {}),
          } as GameRow['settings'],
          offered: mode === 'custom' ? offer : [],
          host_veto: null,
          guest_veto: null,
          rounds: null,
          host_results: {},
          guest_results: {},
        });
        rememberGame(code);
        go(`/m/${code}`);
        return;
      } catch (e) {
        setErr(String((e as Error).message));
      }
    }
    setBusy(false);
  };

  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/')}>
        {t('← Back')}
      </button>
      <h2>{coop || adv ? t('Co-op game') : t('Online game')}</h2>
      <p className="muted small">
        {coop || adv ? t('Play as a team: share the code with a friend. One of you right scores, both right scores a bonus.') : t('Your game shows up under Open games for everyone. The first to join plays you.')}
      </p>
      {adv ? (
        <>
          <div className="card center">
            <h3>{LAIRS[adv.level] ? t(LAIRS[adv.level]!.title) : LEVEL_NAMES[adv.level]}</h3>
            <p>{tn(adv.rounds, 'Your next {n} lair round, together.', 'Your next {n} lair rounds, together.')}</p>
            <p className="muted small">{t('They count for your journey. If your friend is in the same lair, for theirs too.')}</p>
          </div>
          {err && <p className="error">{err}</p>}
          <button className="btn primary wide big" disabled={busy} onClick={create}>
            {t('Open the co-op game')}
          </button>
        </>
      ) : (
      <>

      <div className="mode-pick">
        <button className={`mode-tile ${mode === 'arcade' ? 'on' : ''}`} onClick={() => setMode('arcade')}>
          <span className="menu-emoji"><Icon name="gaming" size={34} /></span>
          <strong>{t('Arcade')}</strong>
          <small>{t('A random mix of {n} games. Just pick a level.', { n: ARCADE_ROUNDS })}</small>
        </button>
        <button className={`mode-tile ${mode === 'custom' ? 'on' : ''}`} onClick={() => setMode('custom')}>
          <span className="menu-emoji"><Icon name="settings" size={34} /></span>
          <strong>{t('Custom')}</strong>
          <small>{t('You and your opponent pick the categories.')}</small>
        </button>
      </div>

      {mode === 'arcade' ? (
        <div className="card">
          <h3>{t('Level')}</h3>
          <LevelPicker value={level} onChange={setLevel} />
        </div>
      ) : (
      <>
      <div className="card">
        <h3>{t('1 · Length')}</h3>
        <div className="seg">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              className={f.id === format.id ? 'on' : ''}
              onClick={() => {
                setFormat(f);
                setOffer(randomPresets(f.presets));
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="muted small">
          {format.presets === 0
            ? t('Fair: nothing random. You each pick 2 categories, taking turns.')
            : tn(format.presets, '{n} random category, then you each pick 1.', '{n} random categories, then you each pick 1.')}
        </p>
      </div>

      <div className="card">
        <h3>{t('2 · Difficulty')}</h3>
        <div className="seg">
          {DIFFICULTY_OPTIONS.map((o, i) => (
            <button key={o.label} className={i === diff ? 'on' : ''} onClick={() => setDiff(i)}>
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {format.presets > 0 && (
      <div className="card">
        <div className="row-between">
          <h3>{format.presets === 1 ? t('3 · Starting category') : t('3 · Starting categories')}</h3>
          <button
            className="btn small ghost"
            disabled={rerolls === 0}
            onClick={() => {
              setOffer(randomPresets(format.presets));
              setRerolls(rerolls - 1);
            }}
          >
            {t('🎲 Reroll ({n})', { n: rerolls })}
          </button>
        </div>
        <p className="muted">
          {t('Picked at random. Once your opponent joins, you each add one category of your choice, so the match has {n} rounds.', {
            n: roundsFor(format.presets, format.picks),
          })}
        </p>
        <div className="cat-list">
          {offer.map((id) => (
            <CategoryChip key={id} id={id} />
          ))}
        </div>
      </div>
      )}
      </>
      )}

      {err && <p className="error">{err}</p>}
      <button className="btn primary wide big" disabled={busy} onClick={create}>
        {busy ? t('Creating…') : t('Open game')}
      </button>
      </>
      )}
    </div>
  );
}
