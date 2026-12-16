import { GENS, getGen, hasGen, setGen } from '../lib/era';
import { t } from '../lib/i18n';
import { go } from '../lib/router';
import { Logo } from './Home';

/** "When were you born?": asked once, changeable from the home screen. Questions from your years come up more. */
export default function Generation() {
  const first = !hasGen();
  const cur = getGen();
  return (
    <div className="screen">
      <Logo />
      {!first && (
        <button className="back" onClick={() => go('/')}>
          {t('← Back')}
        </button>
      )}
      <h2>{t('When were you born?')}</h2>
      <p className="muted">{t('Questions about your years come up more often. Everything else still comes up, just less.')}</p>
      <div className="gen-list">
        {GENS.map((g) => (
          <button
            key={g.id}
            className={`gen-btn ${cur === g.id ? 'on' : ''}`}
            onClick={() => {
              setGen(g.id);
              // The first time, the app was showing this instead of home: start it fresh
              if (first) {
                window.location.hash = '#/';
                window.location.reload();
              } else go('/');
            }}
          >
            <strong>{g.name}</strong>
            {g.years && <small>{g.years}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
