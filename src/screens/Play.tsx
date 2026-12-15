import { useRef } from 'react';
import type { RoundSpec } from '../lib/types';
import { backend } from '../lib/backend';
import { getProfile } from '../lib/profile';
import { go } from '../lib/router';
import type { Results, RoundResult } from '../lib/types';
import RoundPlayer from '../rounds/RoundPlayer';
import { useGame } from './Match';
import { matchStatus } from './matchStatus';
import { t } from '../lib/i18n';
import { clearResume, hasResume } from '../lib/resume';

export default function Play({ code, round }: { code: string; round: number }) {
  const { g } = useGame(code);
  const me = getProfile();
  const local = useRef<Results | null>(null);
  // Keep the round we started with, so later updates can never pull it away mid-round
  const fixed = useRef<{ spec: RoundSpec; count: number; role: 'host' | 'guest'; resume: boolean } | null>(null);
  const key = `${code}:${round}`;
  const back = () => go(`/m/${code}`);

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
  const { spec, count, role, resume } = fixed.current;

  const save = (r: RoundResult) => {
    local.current = { ...local.current!, [round]: r };
    if (r.status === 'done') clearResume(key);
    backend.saveResults(code, role, local.current).catch((e) => alert(t('Could not save your score: {error}', { error: e.message })));
  };

  return (
    <RoundPlayer
      spec={spec}
      title={t('Round {n} of {total}', { n: round + 1, total: count })}
      onStart={() => save({ status: 'started', score: 0, correct: 0, total: 0, errors: 0, timeUsed: 0 })}
      onEnd={save}
      onContinue={() => {
        // Ask the scoreboard to show the boat race for this round
        try {
          sessionStorage.setItem('quizora:race', `${code}:${round}`);
        } catch {
          /* ignore */
        }
        back();
      }}
      onBack={back}
      resumeKey={key}
      resume={resume}
    />
  );
}
