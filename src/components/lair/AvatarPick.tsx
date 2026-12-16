import { useState } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../../lib/i18n';
import { sfx } from '../../lib/sound';
import { AVATARS, AvatarIcon, type AvatarId } from '../rigs/avatars';

/** "Choose your avatar": a grid of climbers; the one you tap pops to the middle with "This one?". */
export default function AvatarPick({ onPick }: { onPick: (a: AvatarId) => void }) {
  const [picking, setPicking] = useState<AvatarId | null>(null);
  return (
    <div className="card avatar-pick">
      <h2>{t('Choose your avatar')}</h2>
      <div className="lab-avatars">
        {AVATARS.map((a) => (
          <button
            key={a.id}
            className="lab-avatar"
            data-sfx="off"
            onClick={() => {
              sfx.toggle();
              setPicking(a.id);
            }}
          >
            <AvatarIcon id={a.id} size={58} />
          </button>
        ))}
      </div>
      {picking &&
        createPortal(
          <div className="av-confirm" onClick={() => setPicking(null)}>
            <div className="av-confirm-card" onClick={(e) => e.stopPropagation()}>
              <div className="av-confirm-rays" />
              <div className="av-confirm-hero">
                <AvatarIcon id={picking} size={150} />
              </div>
              <div className="av-confirm-q">{t('This one?')}</div>
              <div className="lab-row">
                <button
                  className="btn primary"
                  onClick={() => {
                    sfx.start();
                    onPick(picking);
                  }}
                >
                  {t('Let’s go!')}
                </button>
                <button className="btn" onClick={() => setPicking(null)}>
                  {t('Pick another')}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
