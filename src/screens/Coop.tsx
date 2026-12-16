import { useEffect, useRef, useState } from 'react';
import { CatIcon } from '../components/Icon';
import { LAIRS } from '../components/lair/lairs';
import { backend } from '../lib/backend';
import { catById, LEVEL_NAMES } from '../lib/categories';
import { applyCoopRounds, coopCounts, teamScores } from '../lib/coop';
import { withGens } from '../lib/era';
import { t } from '../lib/i18n';
import { buildJourneyArcade, currentLevel, loadJourney, STEPS, stepsAt } from '../lib/journey';
import { useLive } from '../lib/live';
import { getProfile } from '../lib/profile';
import { go } from '../lib/router';
import { sfx } from '../lib/sound';
import type { GameRow, Level } from '../lib/types';
import { Shell, TYPE_LABEL } from './Match';
import { matchStatus } from './matchStatus';

const lairName = (level: Level) => (LAIRS[level] ? t(LAIRS[level]!.title) : LEVEL_NAMES[level]);

/** How many lair rounds a new co-op Adventure game gets: what's left before the host's door (at least one). */
export function coopAdventureRounds(): { level: Level; rounds: number } {
  const j = loadJourney();
  const level = currentLevel(j);
  return { level, rounds: Math.max(1, STEPS - stepsAt(j, level)) };
}

/** Co-op Adventure: both ready, the host builds the lair rounds from their own journey. */
export function AdventureBuild({ g, refresh }: { g: GameRow; refresh: () => Promise<void> }) {
  const me = getProfile();
  const st = matchStatus(g, me.id);
  const [err, setErr] = useState('');
  const started = useRef(false);
  useEffect(() => {
    if (st.role !== 'host' || g.rounds || started.current) return;
    started.current = true;
    (async () => {
      try {
        const level = g.settings.adv!.level;
        const all = await withGens([g.host_results.ready?.gen, g.guest_results.ready?.gen], () => buildJourneyArcade(level, [], undefined, false));
        await backend.setRounds(g.id, all.slice(0, g.settings.presets ?? 4));
        sfx.start();
        await refresh();
      } catch (e) {
        setErr(String((e as Error).message));
        started.current = false;
      }
    })();
  }, [st.role, g, refresh]);
  return (
    <Shell>
      <div className="card center">
        <h3>{lairName(g.settings.adv!.level)}</h3>
        <p className="waiting center">
          <span className="pulse" /> {st.role === 'host' ? t('Getting your lair rounds ready…') : t('{name} is getting the lair rounds ready…', { name: g.host_name })}
        </p>
        {err && <p className="error">{err}</p>}
      </div>
    </Shell>
  );
}

/** The co-op board: one team score, and each round as you · partner · team. */
export function CoopBoard({ g }: { g: GameRow }) {
  const me = getProfile();
  const st = matchStatus(g, me.id);
  const spectator = st.role === 'none';
  const rounds = g.rounds ?? [];
  const team = teamScores(g);
  const teamTotal = team.reduce((s, r) => s + (r?.score ?? 0), 0);
  const nextRound = rounds.findIndex((_, i) => !st.mine[i]);
  const partner = st.opponent ?? t('your partner');
  const adv = g.settings.adv?.level;

  // Live: show when the partner is online, and say we're on the board
  const live = useLive(g.id, st.role, st.role === 'host' ? g.host_name : g.guest_name ?? '');
  useEffect(() => {
    live.update({ round: -1, phase: 'match' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const online = !!live.them && live.them.phase !== 'left';

  // Co-op Adventure: finished team rounds move this phone's journey on (host always; guest in the same lair)
  const [gained, setGained] = useState(0);
  useEffect(() => {
    if (!adv) return;
    const n = applyCoopRounds(g, st.role);
    if (n) setGained((x) => x + n);
  }, [g, adv, st.role]);
  const counts = adv ? coopCounts(g, st.role) : false;

  return (
    <Shell>
      {online && !spectator && (
        <div className="live-online">
          <span className="live-dot" />{' '}
          {live.them!.phase === 'lobby' ? t('{name} is waiting in round {n}: join them!', { name: partner, n: live.them!.round + 1 }) : t('{name} is online', { name: partner })}
        </div>
      )}
      <div className="card center coop-head">
        <div className="muted">{adv ? `${t('Co-op Adventure')} · ${lairName(adv)}` : t('Co-op')}</div>
        <div className="coop-names">
          {st.role === 'guest' ? g.host_name : t('You')} &amp; {st.role === 'guest' ? t('You') : g.guest_name}
        </div>
        <div className="big-score">{teamTotal}</div>
        <div className="muted small">{t('team points · one of you right: 100 · both: +25')}</div>
        {adv && !spectator && (
          <p className="small">
            {counts
              ? gained
                ? t('{n} round(s) added to your journey.', { n: gained })
                : t('Every round you finish together counts for your journey in {lair}.', { lair: lairName(adv) })
              : t('You are in another lair, so this helps {name} only.', { name: g.host_name })}
          </p>
        )}
      </div>

      <div className="rounds">
        {rounds.map((r, i) => {
          const c = catById(r.category);
          const a = st.mine[i];
          const b = st.theirs[i];
          return (
            <div key={i} className={`round-row ${i === nextRound ? 'next' : ''}`}>
              <div className="round-cat">
                <span className="cat-emoji">
                  <CatIcon c={c} />
                </span>
                <div>
                  <strong>{c.name}</strong>
                  <small>
                    {t('Round {n}', { n: i + 1 })} · {LEVEL_NAMES[r.level]} · {TYPE_LABEL[r.type]}
                  </small>
                </div>
              </div>
              <div className="round-scores coop">
                <span>{a?.status === 'done' ? a.score : '–'}</span>
                <span>{b?.status === 'done' ? b.score : '–'}</span>
                <span className="lead">{team[i] ? team[i]!.score : '…'}</span>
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
          <span className="pulse" /> {t("You're done! Waiting for {name}…", { name: partner })}
        </p>
      )}
      {st.finished && (
        <>
          <div className="banner win">{t('Done together: {n} points', { n: teamTotal })}</div>
          {adv ? (
            <button className="btn primary wide" onClick={() => go('/adventure')}>
              {t('Back to the lair')}
            </button>
          ) : (
            <button className="btn ghost wide" onClick={() => go('/duo')}>
              {t('Play again together')}
            </button>
          )}
        </>
      )}
      <p className="muted center small">{t('Code: {code}', { code: g.id })}</p>
    </Shell>
  );
}
