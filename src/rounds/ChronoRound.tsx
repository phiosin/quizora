import { Icon } from '../components/Icon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useKept } from '../lib/resume';
import { t } from '../lib/i18n';
import { sfx } from '../lib/sound';
import type { ChronoEvent, ChronoSpec, RoundResult } from '../lib/types';
import { useCountdown } from '../lib/useCountdown';

interface Props {
  spec: ChronoSpec;
  events: ChronoEvent[];
  onEnd: (r: RoundResult) => void;
  onContinue: () => void;
}

/** Points per card placed in the right spot. */
export const CHRONO_POINTS = 100;

interface Placed {
  ev: ChronoEvent;
  /** null for the starting card */
  ok: boolean | null;
}

export const fmtYear = (e: Pick<ChronoEvent, 'year' | 'approx'>) => {
  const y = e.year < 0 ? t('{n} BC', { n: -e.year }) : String(e.year);
  return e.approx ? t('c. {year}', { year: y }) : y;
};

/** Can `ev` go into gap `g` (before placed[g])? Equal years fit either way. */
const fits = (line: Placed[], g: number, ev: ChronoEvent) =>
  (g === 0 || line[g - 1].ev.year <= ev.year) && (g === line.length || ev.year <= line[g].ev.year);

/** Where a card really belongs: the allowed gap closest to where it was dropped. */
function rightGap(line: Placed[], ev: ChronoEvent, near: number) {
  let best = -1;
  for (let g = 0; g <= line.length; g++) {
    if (fits(line, g, ev) && (best < 0 || Math.abs(g - near) < Math.abs(best - near))) best = g;
  }
  return Math.max(0, best);
}

/** Drag each event onto the timeline. One point (100) for every card in the right place. */
export default function ChronoRound({ spec, events, onEnd, onContinue }: Props) {
  const deck = useMemo(() => spec.events.map((id) => events.find((e) => e.id === id)!).filter(Boolean), [spec, events]);
  // Kept on the phone in duels, so a reload picks up at the next card
  const [line, setLine] = useKept<Placed[]>('line', () => [{ ev: deck[0], ok: null }]);
  const [idx, setIdx] = useState(line.length);
  const [chosen, setChosen] = useState<number | null>(null); // gap picked by tapping
  const [hover, setHover] = useState<number | null>(null); // gap under a dragged card
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [flash, setFlash] = useState<{ id: string; ok: boolean } | null>(null);
  const [open, setOpen] = useState<string | null>(null); // timeline item showing its subtitle
  const [result, setResult] = useState<RoundResult | null>(null);
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const scrollVel = useRef(0);

  const card = deck[idx];
  const placedCount = line.filter((p) => p.ok !== null).length;
  const correct = line.filter((p) => p.ok).length;
  const totalCards = deck.length - 1;

  const finish = (final: Placed[]) => {
    const c = final.filter((p) => p.ok).length;
    const r: RoundResult = {
      status: 'done',
      score: c * CHRONO_POINTS,
      correct: c,
      total: totalCards,
      errors: final.filter((p) => p.ok === false).length,
      timeUsed: 0,
    };
    setResult(r);
    sfx.finish();
    onEnd(r);
  };

  const place = (gap: number | null) => {
    if (!card || busy || result) return;
    const ok = gap !== null && fits(line, gap, card);
    const at = ok ? gap! : rightGap(line, card, gap ?? line.length);
    const next = [...line.slice(0, at), { ev: card, ok }, ...line.slice(at)];
    sfx.drop();
    if (ok) window.setTimeout(sfx.correct, 90);
    else window.setTimeout(sfx.wrong, 90);
    setLine(next);
    setChosen(null);
    setHover(null);
    setFlash({ id: card.id, ok });
    setBusy(true);
    // Make sure the new card is in view
    requestAnimationFrame(() =>
      listRef.current?.querySelector(`[data-ev="${card.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
    );
    setTimeout(
      () => {
        setBusy(false);
        setFlash(null);
        if (idx + 1 >= deck.length) finish(next);
        else setIdx(idx + 1);
      },
      ok ? 900 : 1800,
    );
  };

  // Picked up after a reload with every card placed: wrap up
  useEffect(() => {
    if (line.length >= deck.length) finish(line);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const left = useCountdown(spec.perCard, !result && !busy && !!card, () => place(null), idx);

  // ---- dragging the card onto the timeline ----
  const gapAt = (x: number, y: number): number | null => {
    const list = listRef.current;
    if (!list) return null;
    const box = list.getBoundingClientRect();
    if (x < box.left - 60 || y < box.top - 40 || y > box.bottom + 40) return null;
    const items = [...list.querySelectorAll<HTMLElement>('[data-ev]')];
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) return i;
    }
    return items.length;
  };

  // While a card is dragged, follow the finger on the whole window, so the drag
  // always ends, even if the finger leaves the card or the card goes away.
  const dragging = !!drag && !!card && !busy && !result;
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const placeRef = useRef(place);
  placeRef.current = place;
  useEffect(() => {
    if (!dragging) {
      // Timer ran out or the card changed mid-drag: drop the drag quietly
      if (drag) setDrag(null);
      setHover(null);
      scrollVel.current = 0;
      return;
    }
    let raf = 0;
    const tick = () => {
      if (scrollVel.current && listRef.current) listRef.current.scrollTop += scrollVel.current;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const move = (e: PointerEvent) => {
      setDrag({ x: e.clientX, y: e.clientY });
      setHover(gapAt(e.clientX, e.clientY));
      const box = listRef.current?.getBoundingClientRect();
      if (box) {
        const edge = 56;
        scrollVel.current =
          e.clientY < box.top + edge ? -Math.ceil((box.top + edge - e.clientY) / 6) : e.clientY > box.bottom - edge ? Math.ceil((e.clientY - box.bottom + edge) / 6) : 0;
      }
    };
    const end = (e: PointerEvent, drop: boolean) => {
      const g = drop ? gapAt(e.clientX, e.clientY) : null;
      setDrag(null);
      setHover(null);
      scrollVel.current = 0;
      startRef.current = null;
      if (g !== null) placeRef.current(g);
    };
    const up = (e: PointerEvent) => end(e, true);
    const cancel = (e: PointerEvent) => end(e, false);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  }, [dragging]); // eslint-disable-line react-hooks/exhaustive-deps

  const onDown = (e: React.PointerEvent) => {
    if (busy || result || !e.isPrimary) return;
    e.preventDefault();
    startRef.current = { x: e.clientX, y: e.clientY };
    setDrag({ x: e.clientX, y: e.clientY });
    setChosen(null);
  };

  if (result) {
    return (
      <div className="round chrono">
        <div className="card center chrono-result">
          <div className="big-score">{result.score}</div>
          <div className="muted">{t('points')}</div>
          <p>{t('{correct} of {total} in the right place', { correct: result.correct, total: result.total })}</p>
          <button className="btn primary wide" onClick={onContinue}>
            {t('Continue')}
          </button>
        </div>
        <div className="tl tl-final">
          {line.map((p) => (
            <TimelineItem key={p.ev.id} p={p} open={open === p.ev.id} onToggle={() => setOpen(open === p.ev.id ? null : p.ev.id)} />
          ))}
        </div>
      </div>
    );
  }

  const activeGap = dragging ? hover : chosen;

  return (
    <div className="round chrono">
      <div className="round-bar">
        <span className="pill">{t('Card {n}/{total}', { n: Math.min(idx, totalCards), total: totalCards })}</span>
        <span className="pill">{t('{correct}/{total} right', { correct, total: placedCount })}</span>
        <span className={`timer ${left <= 5 && !busy ? 'low' : ''}`}>{Math.ceil(left)}s</span>
      </div>
      <div className="qbar">
        <div className="qbar-fill" style={{ width: `${(left / spec.perCard) * 100}%` }} />
      </div>

      <div className="chrono-body">
        <div className="chrono-left">
          {card && !busy ? (
            <>
              <div
                className={`ev-card ${dragging ? 'lifted' : ''}`}
                onPointerDown={onDown}
              >
                <EvImage ev={card} />
                <div className="ev-text">
                  <strong>{card.title}</strong>
                  <span>{card.sub}</span>
                </div>
                <div className="ev-hint">{t('✋ Drag onto the timeline')}</div>
              </div>
              <button
                className="btn primary wide"
                disabled={chosen === null}
                data-sfx="off"
                onClick={() => place(chosen)}
              >
                {chosen === null ? t('Or tap a gap ➜') : t('Place it here ✓')}
              </button>
            </>
          ) : (
            <div className={`ev-verdict ${flash?.ok ? 'ok' : 'bad'}`}>
              {flash && (
                <>
                  <div className="ev-verdict-big">{flash.ok ? '✓' : '✗'}</div>
                  <div>{flash.ok ? t('Right!') : t('Not quite: it goes here')}</div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="tl" ref={listRef}>
          <div className="tl-end">{t('older ▲')}</div>
          {line.map((p, i) => (
            <Gapped key={p.ev.id} gap={i} active={activeGap} canTap={!busy && !dragging} onTap={setChosen}>
              <TimelineItem
                p={p}
                flash={flash?.id === p.ev.id ? flash.ok : undefined}
                open={open === p.ev.id}
                onToggle={() => setOpen(open === p.ev.id ? null : p.ev.id)}
              />
            </Gapped>
          ))}
          <GapSlot gap={line.length} active={activeGap} canTap={!busy && !dragging} onTap={setChosen} />
          <div className="tl-end">{t('▼ newer')}</div>
        </div>
      </div>

      {dragging && drag && (
        <div className="ev-ghost" style={{ left: drag.x, top: drag.y }}>
          <strong>{card.title}</strong>
        </div>
      )}
    </div>
  );
}

function Gapped({ gap, active, canTap, onTap, children }: { gap: number; active: number | null; canTap: boolean; onTap: (g: number) => void; children: React.ReactNode }) {
  return (
    <>
      <GapSlot gap={gap} active={active} canTap={canTap} onTap={onTap} />
      {children}
    </>
  );
}

function GapSlot({ gap, active, canTap, onTap }: { gap: number; active: number | null; canTap: boolean; onTap: (g: number) => void }) {
  return (
    <button
      type="button"
      className={`tl-gap ${active === gap ? 'on' : ''}`}
      disabled={!canTap}
      data-sfx="off"
      onClick={() => onTap(gap)}
      aria-label={t('Put it here')}
    >
      <span />
    </button>
  );
}

function TimelineItem({ p, flash, open, onToggle }: { p: Placed; flash?: boolean; open: boolean; onToggle: () => void }) {
  const cls = p.ok === null ? 'start' : p.ok ? 'ok' : 'bad';
  return (
    <div data-ev={p.ev.id} className={`tl-item ${cls} ${flash !== undefined ? 'pop' : ''}`} onClick={onToggle}>
      <div className="tl-year">{fmtYear(p.ev)}</div>
      {p.ev.img && <img className="tl-thumb" src={p.ev.img} alt="" loading="lazy" />}
      <div className="tl-text">
        <strong>{p.ev.title}</strong>
        {open && <span>{p.ev.sub}</span>}
      </div>
      <div className="tl-mark">{p.ok === null ? '★' : p.ok ? '✓' : '✗'}</div>
    </div>
  );
}

export function EvImage({ ev }: { ev: ChronoEvent }) {
  const [broken, setBroken] = useState(false);
  if (!ev.img || broken) return <div className="ev-img ev-img-none"><Icon name="history" size={40} /></div>;
  return <img className="ev-img" src={ev.img} alt="" draggable={false} onError={() => setBroken(true)} />;
}
