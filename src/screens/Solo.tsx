import { Icon } from '../components/Icon';
import { loadRun } from '../lib/arcade';
import { t } from '../lib/i18n';
import { go } from '../lib/router';
import { Logo } from './Home';

/** Solo: arcade (a random mix) or practice (any single category). */
export default function Solo() {
  const running = loadRun();
  const unfinished = running && running.results.some((r) => !r);
  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/')}>
        {t('← Menu')}
      </button>
      <h2>{t('Solo')}</h2>
      <div className="menu">
        <button className="menu-btn teal" onClick={() => go('/arcade')}>
          <span className="menu-emoji"><Icon name="gaming" size={34} /></span>
          <span>
            <strong>{t('Arcade')}</strong>
            <small>{unfinished ? t('Continue your game') : t('A random mix of games. Beat your best score!')}</small>
          </span>
        </button>
        <button className="menu-btn purple" onClick={() => go('/practice')}>
          <span className="menu-emoji"><Icon name="hint" size={34} /></span>
          <span>
            <strong>{t('Practice')}</strong>
            <small>{t('Pick any single category and level')}</small>
          </span>
        </button>
      </div>
    </div>
  );
}
