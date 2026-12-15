import { Icon } from '../components/Icon';
import { hasLang, lang, LANGS, setLang } from '../lib/i18n';
import { go } from '../lib/router';
import Flag from '../components/Flag';

/** Language choice: the very first screen, and reachable later from the flag in the header. */
export default function Language() {
  const first = !hasLang();
  return (
    <div className="screen lang-screen">
      <div className="logo center-logo">
        <Icon name="path" size={34} className="logo-q" /> Quiz<span>ora</span>
      </div>
      {!first && (
        <button className="back" onClick={() => go('/')}>
          ←
        </button>
      )}
      <h2 className="center">Language · Sprache · Idioma</h2>
      <div className="lang-list">
        {LANGS.map((l) => (
          <button
            key={l.id}
            className={`lang-btn ${!first && lang() === l.id ? 'on' : ''}`}
            onClick={() => {
              if (!first && lang() === l.id) return go('/');
              window.location.hash = '#/';
              setLang(l.id);
            }}
          >
            <Flag lang={l.id} size={48} />
            <strong>{l.name}</strong>
          </button>
        ))}
      </div>
    </div>
  );
}
