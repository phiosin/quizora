import { Icon } from '../components/Icon';
import { FREE_RUN_KEY, loadRun } from '../lib/arcade';
import { t } from '../lib/i18n';
import { go } from '../lib/router';
import { Logo } from './Home';

/** Single player: the Adventure (lairs and bosses), the Arcade (just play) or Practice. */
export default function Solo() {
  const free = loadRun(FREE_RUN_KEY);
  const unfinished = free && free.results.some((r) => !r);
  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/')}>
        {t('← Menu')}
      </button>
      <h2>{t('Single player')}</h2>
      <div className="menu">
        <button className="menu-btn pink" onClick={() => go('/adventure')}>
          <span className="menu-emoji"><Icon name="trophy" size={34} /></span>
          <span>
            <strong>{t('Adventure')}</strong>
            <small>{t('Climb through the lairs and beat the six bosses')}</small>
          </span>
        </button>
        <button className="menu-btn teal" onClick={() => go('/arcade')}>
          <span className="menu-emoji"><Icon name="gaming" size={34} /></span>
          <span>
            <strong>{t('Arcade')}</strong>
            <small>{unfinished ? t('Continue your game') : t('4 random games. Beat your best score!')}</small>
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
      <button className="link center" onClick={() => go("/review")}>
        {t('Review questions: keep, remove, add notes')}
      </button>
    </div>
  );
}
