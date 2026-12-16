import { useEffect, useRef, useState } from 'react';
import type { ChoiceQuestion, RoundSpec } from '../lib/types';
import { backend, supa } from '../lib/backend';
import { getProfile } from '../lib/profile';
import { go } from '../lib/router';
import type { Results, RoundResult } from '../lib/types';
import RoundPlayer from '../rounds/RoundPlayer';
import { useGame } from './Match';
import { matchStatus } from './matchStatus';
import { t } from '../lib/i18n';
import { clearResume, hasResume } from '../lib/resume';
import { LiveCtx, useLive, type LiveState } from '../lib/live';
import { localizeChoice } from '../lib/generate';
import { sfx } from '../lib/sound';

export default function Play({ code, round }: { code: string; round: number }) {
  const { g } = useGame(code);
  const me = getProfile();
  const local = useRef<Results | null>(null);
  // Keep the round we started with, so later updates can never pull it away mid-round
  const fixed = useRef<{ spec: RoundSpec; count: number; role: 'host' | 'guest'; resume: boolean } | null>(null);
  const key = `${code}:${round}`;
  const back = () => go(`/m/${code}`);
  const role = g ? matchStatus(g, me.id).role : 'none';
  const myName = g ? (role === 'host' ? g.host_name : g.guest_name ?? '') : '';
  const live = useLive(code, role, myName);
  // gate: waiting for the other player · solo: playing alone · live: playing together · watch: done, watching them
  const [stage, setStage] = useState<'gate' | 'solo' | 'live' | 'watch'>('gate');
  const [mine, setMine] = useState<RoundResult | null>(null);

  const them = live.them;
  const theirDone = !!g && !!(role === 'host' ? g.guest_results : g.host_results)?.[round] && (role === 'host' ? g.guest_results : g.host_results)[round].status === 'done';
  const themHere = !!them && them.phase !== 'left' && !theirDone && (them.round === round || them.phase === 'match');
  const bothInLobby = !!them && them.round === round && (them.phase === 'lobby' || them.phase === 'playing');

  useEffect(() => {
    if (role !== 'none') live.update({ round, phase: 'lobby', answered: 0, picks: [], score: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, round]);
  // Back in a round we left (reload): if the other player is still in it, carry on together
  const resumed = !!fixed.current?.resume;
  useEffect(() => {
    if (stage === 'gate' && resumed && them && them.round === round && them.phase === 'playing') {
      setStage('live');
      live.update({ phase: 'playing' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, resumed, them, round]);
  // Both here: start together after a short count-in
  useEffect(() => {
    if (stage !== 'gate' || !bothInLobby) return;
    sfx.countdown();
    const id = setTimeout(() => setStage('live'), 2400);
    return () => clearTimeout(id);
  }, [stage, bothInLobby]);

  if (!fixed.current) {
    if (!g) return <div className="screen"><p className="muted center">{t('Loading…')}</p></div>;
    const st = matchStatus(g, me.id);
    const spec = g.rounds?.[round];
    if (st.role === 'none' || !spec) {
      back();
      return null;
    }
    const existing = st.mine[round];
    // Left mid-round (reload, app closed): pick it up again if this phone kept the progress
    const resume = existing?.status === 'started' && hasResume(key);
    if (existing && !resume) {
      // Already played: no replays
      back();
      return null;
    }
    local.current = { ...st.mine };
    fixed.current = { spec, count: g.rounds!.length, role: st.role, resume };
  }
  const { spec, count, role: fixedRole, resume } = fixed.current;
  const otherName = g ? (fixedRole === 'host' ? g.guest_name : g.host_name) ?? t('your opponent') : '';

  const save = (r: RoundResult) => {
    local.current = { ...local.current!, [round]: r };
    if (r.status === 'done') {
      clearResume(key);
      setMine(r);
      live.update({ phase: 'done', score: r.score });
    }
    backend.saveResults(code, fixedRole, local.current).catch((e) => alert(t('Could not save your score: {error}', { error: e.message })));
  };
  const toBoard = () => {
    // Ask the scoreboard to show the boat race for this round
    try {
      sessionStorage.setItem('quizora:race', `${code}:${round}`);
    } catch {
      /* ignore */
    }
    back();
  };

  // Waiting room: only when the other player is online and hasn't played this round yet
  if (stage === 'gate' && !resume && supa && themHere)
    return (
      <div className="screen">
        <button className="back" onClick={back}>
          {t('← Back')}
        </button>
        <div className="card center live-gate">
          <div className="muted">{t('Round {n} of {total}', { n: round + 1, total: count })}</div>
          <h2>{t('Live with {name}', { name: otherName })}</h2>
          <div className="live-dots">
            <span className="on">{myName}</span>
            <span className={bothInLobby ? 'on' : 'pulse'}>{otherName}</span>
          </div>
          <p>{bothInLobby ? t('Both here. Get ready!') : t('{name} is online. Waiting for them to open this round…', { name: otherName })}</p>
          <p className="muted small">{t('You answer each question at the same time and move on together.')}</p>
          {!bothInLobby && (
            <button className="btn ghost wide" onClick={() => setStage('solo')}>
              {t('Play on my own')}
            </button>
          )}
        </div>
      </div>
    );

  if (stage === 'watch' && mine)
    return <Watch spec={spec} them={them && them.round === round ? them : null} name={otherName} mine={mine} theirResult={(fixedRole === 'host' ? g?.guest_results : g?.host_results)?.[round] ?? null} onDone={toBoard} />;

  const player = (
    <RoundPlayer
      spec={spec}
      title={t('Round {n} of {total}', { n: round + 1, total: count })}
      onStart={() => {
        save({ status: 'started', score: 0, correct: 0, total: 0, errors: 0, timeUsed: 0 });
        live.update({ phase: 'playing' });
      }}
      onEnd={save}
      onContinue={() => (stage === 'live' && them && them.round === round && them.phase === 'playing' ? setStage('watch') : toBoard())}
      onBack={back}
      resumeKey={key}
      resume={resume}
      autoStart={stage === 'live'}
    />
  );
  if (stage !== 'live') return player;
  return <LiveCtx.Provider value={{ round, coop: !!g?.settings.coop, them, report: (answered, picks, score) => live.update({ answered, picks, score }) }}>{player}</LiveCtx.Provider>;
}

/** Done first in a live round: follow the other player's answers until they finish too. */
function Watch({ spec, them, name, mine, theirResult, onDone }: { spec: RoundSpec; them: LiveState | null; name: string; mine: RoundResult; theirResult: RoundResult | null; onDone: () => void }) {
  const [qs, setQs] = useState<ChoiceQuestion[] | null>(null);
  useEffect(() => {
    if (spec.type === 'choice') localizeChoice(spec.questions).then(setQs);
  }, [spec]);
  const playing = !!them && them.phase === 'playing';
  const finished = theirResult?.status === 'done' ? theirResult.score : them?.phase === 'done' ? them.score : null;
  const wasPlaying = useRef(playing);
  useEffect(() => {
    if (wasPlaying.current && !playing && finished !== null) sfx.finish();
    wasPlaying.current = playing;
  }, [playing, finished]);
  const at = them?.answered ?? 0;
  const q = qs?.[Math.min(at, qs.length - 1)];
  const lastPick = them?.picks[at - 1];
  const lastQ = qs?.[at - 1];
  return (
    <div className="screen">
      <div className="card center live-watch">
        {playing ? (
          <>
            <div className="muted">{t('Watching {name}', { name })}</div>
            <div className="live-scores">
              <span>{t('You')}: <strong>{mine.score}</strong></span>
              <span>{name}: <strong>{them!.score}</strong></span>
            </div>
            {qs && q ? (
              <>
                <div className="live-trail">
                  {qs.map((x, k) => (
                    <span key={k} className={k < at ? (them!.picks[k] === x.answer ? 'ok' : 'bad') : k === at ? 'now' : ''} />
                  ))}
                </div>
                {lastQ && lastPick !== undefined && (
                  <div className={`feedback ${lastPick === lastQ.answer ? 'ok' : 'bad'} center`}>
                    {lastPick === -1 ? t('Out of time') : lastPick === lastQ.answer ? t('Right!') : t('Wrong: {a}', { a: lastQ.options[lastPick] })}
                  </div>
                )}
                {at < qs.length && (
                  <>
                    <div className="question">{q.text}</div>
                    <div className="options watch">
                      {q.options.map((o, k) => (
                        <div key={k} className="option dim">{o}</div>
                      ))}
                    </div>
                    <div className="live-wait">{t('{name} is thinking…', { name })}</div>
                  </>
                )}
              </>
            ) : (
              <div className="live-wait">{t('{name} is still playing…', { name })}</div>
            )}
          </>
        ) : (
          <>
            <h2>{t('Round over')}</h2>
            <div className="live-scores big">
              <span>{t('You')}<strong>{mine.score}</strong></span>
              <span>{name}<strong>{finished ?? '…'}</strong></span>
            </div>
            {finished === null && <p className="muted">{t('{name} left the round. Their score shows on the board when they finish.', { name })}</p>}
            <button className="btn primary wide" onClick={onDone}>
              {t('Continue')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
