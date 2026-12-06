import { useState } from 'react';
import { parseCode } from '../lib/codes';
import { go } from '../lib/router';
import { Logo } from './Home';
import { t } from '../lib/i18n';

export default function Join() {
  const [code, setCode] = useState('');
  const parsed = parseCode(code);
  return (
    <div className="screen">
      <Logo />
      <button className="back" onClick={() => go('/')}>
        {t('← Back')}
      </button>
      <h2>{t('Join a duel')}</h2>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          if (parsed) go(`/m/${parsed}`);
        }}
      >
        <p className="muted">{t('Enter the code your friend sent you (e.g. {code}), or paste the link.', { code: 'brave-otter-37' })}</p>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="brave-otter-37"
          autoFocus
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <button className="btn primary wide" disabled={!parsed}>
          {t('Join')}
        </button>
      </form>
    </div>
  );
}
