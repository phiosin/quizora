import { useEffect, useState } from 'react';
import { voiceBlip, type Voice } from '../../lib/sound';

/** A boss speaks: the line types itself out, one voice blip per syllable. */
export default function BossSays({ text, voice, color, onDone }: { text: string; voice: Voice; color: string; onDone?: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setN(i);
      const ch = text[i - 1] ?? '';
      if (i % 2 === 1 && /[a-z!?]/i.test(ch)) voiceBlip(voice, ch);
      if (i >= text.length) {
        window.clearInterval(id);
        onDone?.();
      }
    }, 34);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return (
    <div className="boss-says" style={{ '--boss': color } as React.CSSProperties}>
      <span>{text.slice(0, n)}</span>
      <span className="boss-says-rest">{text.slice(n)}</span>
    </div>
  );
}
