import { t } from '../lib/i18n';
import { powerInfo, type PowerUp } from '../lib/powerups';

/**
 * The power-ups you can use on this question (boss fights only). Swap and 50:50 are buttons; Second chance waits
 * quietly and kicks in by itself on your first wrong answer.
 */
export default function PowerBar({ can, onUse, disabled }: { can: PowerUp[]; onUse: (p: PowerUp) => void; disabled?: boolean }) {
  if (!can.length) return null;
  return (
    <div className="power-bar">
      {can.map((p) => {
        const info = powerInfo(p);
        if (p === 'second')
          return (
            <span key={p} className="powerup small on passive" title={info.what}>
              <span className="pu-icon">{info.icon}</span> {t('Second chance ready')}
            </span>
          );
        return (
          <button key={p} className="powerup small" disabled={disabled} data-sfx="off" onClick={() => onUse(p)} title={info.what}>
            <span className="pu-icon">{info.icon}</span> {info.name}
          </button>
        );
      })}
    </div>
  );
}
