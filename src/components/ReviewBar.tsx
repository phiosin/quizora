import { useState } from 'react';
import { t } from '../lib/i18n';
import { sendVote } from '../lib/review';

/** Keep or remove this question, with an optional note. Calls onDone after the vote (or a skip). */
export default function ReviewBar({ game, category, item, question, onDone, last }: { game: string; category?: string; item: string; question?: unknown; onDone: () => void; last?: boolean }) {
  const [verdict, setVerdict] = useState<'keep' | 'remove' | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!verdict) return onDone();
    setBusy(true);
    await sendVote({ game, category, item, verdict, note, question });
    setBusy(false);
    onDone();
  };
  return (
    <div className="review-bar">
      <div className="review-votes">
        <button className={`btn small ${verdict === 'keep' ? 'on keep' : 'ghost'}`} onClick={() => setVerdict('keep')}>
          {t('Keep')}
        </button>
        <button className={`btn small ${verdict === 'remove' ? 'on remove' : 'ghost'}`} onClick={() => setVerdict('remove')}>
          {t('Remove')}
        </button>
      </div>
      <textarea className="review-note" rows={2} maxLength={500} placeholder={t('Note (optional), e.g. “the picture is cut off”')} value={note} onChange={(e) => setNote(e.target.value)} />
      <button className="btn primary wide" disabled={busy} onClick={send}>
        {verdict ? (last ? t('Save and see results') : t('Save and next →')) : last ? t('See results') : t('Skip →')}
      </button>
    </div>
  );
}
