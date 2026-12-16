import { Icon } from '../components/Icon';
import { t } from '../lib/i18n';
import { go } from '../lib/router';
import { Logo } from './Home';

/** Two players: the same three modes, together (co-op) or against each other (duel). */
export default function Duo() {
  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/')}>
        {t('← Menu')}
      </button>
      <h2>{t('Two players')}</h2>
      <div className="menu">
        <div className="menu-btn pink duo-mode">
          <span className="menu-emoji"><Icon name="trophy" size={34} /></span>
          <span>
            <strong>{t('Adventure')}</strong>
            <small>{t('Together against the bosses')}</small>
            <span className="duo-picks">
              <button className="btn small primary" onClick={() => go('/new/adventure/coop')}>
                {t('Co-op')}
              </button>
            </span>
          </span>
        </div>
        <div className="menu-btn teal duo-mode">
          <span className="menu-emoji"><Icon name="gaming" size={34} /></span>
          <span>
            <strong>{t('Arcade')}</strong>
            <small>{t('4 random games')}</small>
            <span className="duo-picks">
              <button className="btn small primary" onClick={() => go('/new/arcade')}>
                {t('Duel')}
              </button>
              <button className="btn small primary" onClick={() => go('/new/arcade/coop')}>
                {t('Co-op')}
              </button>
            </span>
          </span>
        </div>
        <div className="menu-btn purple duo-mode">
          <span className="menu-emoji"><Icon name="hint" size={34} /></span>
          <span>
            <strong>{t('Practice')}</strong>
            <small>{t('You pick the categories')}</small>
            <span className="duo-picks">
              <button className="btn small primary" onClick={() => go('/new/custom')}>
                {t('Duel')}
              </button>
              <button className="btn small primary" onClick={() => go('/new/custom/coop')}>
                {t('Co-op')}
              </button>
            </span>
          </span>
        </div>
      </div>
      <p className="center small">
        <button className="link" onClick={() => go('/join')}>
          {t('Got a code from a friend?')}
        </button>
      </p>
    </div>
  );
}
