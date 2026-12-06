import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { STAGE_H, STAGE_W, StageScale } from './stage';
import { deck, useDeck } from '../engine';
import { bindKeys, localTarget, startCursorAutoHide } from '../navigation';
import { startStageSync } from '../presenter';
import { startKeepAwake } from '../wakeLock';
import { parseHash } from '../persistence';
import { flags } from '../flags';
import { LOCALE } from '../locale';
import type { DeckDefinition, DeckState } from '../types';
import { DefaultChrome } from './DefaultChrome';
import { qrConfigured } from '../components/QR';
import { isBusy } from '../busy';
import { Overview } from './Overview';
import { DebugPanel } from './DebugPanel';

// development only: `import.meta.env.DEV` is false in a build, so the badge and the audit are not bundled
const AuditBadge = import.meta.env.DEV ? lazy(() => import('./AuditBadge')) : null;

/** Fit the fixed 1920×1080 stage into the viewport, preserving aspect ratio (black letterbox). */
function useStageFit() {
  const [fit, setFit] = useState({ scale: 1, ox: 0, oy: 0 });
  useLayoutEffect(() => {
    const onResize = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const scale = Math.min(w / STAGE_W, h / STAGE_H);
      setFit({ scale, ox: (w - STAGE_W * scale) / 2, oy: (h - STAGE_H * scale) / 2 });
    };
    onResize();
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onResize);
    };
  }, []);
  return fit;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function App({ def }: { def: DeckDefinition<any> }) {
  const fit = useStageFit();
  const d = useDeck((st: DeckState<unknown>) => ({
    black: !!def.isBlack?.(st as never) || st.blackout,
    cut: !!def.isCut?.(st as never) || st.blackout,
  }));
  const [overview, setOverview] = useState(false);
  const overviewRef = useRef(overview);
  overviewRef.current = overview;

  useEffect(() => {
    deck.start();
    // test hook for scripts/verify.mjs (capture mode) and the dev audit badge
    if (flags.capture || import.meta.env.DEV) {
      (window as unknown as { __beatdeck: unknown }).__beatdeck = {
        beats: deck.scenes.map((s) => s.beats.map((b) => !!b.auto)),
        tolerance: deck.scenes.map((s) => s.beats.map((b) => b.tolerance ?? null)),
        locale: LOCALE,
        meta: { id: def.id, title: def.title, lang: def.lang ?? null },
        scenes: deck.scenes.map((s) => ({ id: s.id, title: s.title, beats: s.beats.map((b) => ({ name: b.name, note: b.note ?? '' })) })),
        variants: def.variants ?? {},
        qrUrl: qrConfigured(def.qrUrl) ? def.qrUrl : null,
        audit: {
          safeMargin: def.audit?.safeMargin === false ? null : { x: def.audit?.safeMargin?.x ?? 120, y: def.audit?.safeMargin?.y ?? 100 },
        },
        busy: isBusy,
      };
    }
    const offKeys = bindKeys(localTarget, {
      toggleOverview: () => setOverview((o) => !o),
      closeOverview: () => {
        if (!overviewRef.current) return false;
        setOverview(false);
        return true;
      },
    });
    const offCursor = startCursorAutoHide(def.cursorHideMs ?? 2000);
    const offSync = startStageSync();
    const offAwake = startKeepAwake();
    const onHash = () => {
      const p = parseHash(location.hash);
      const st = deck.getState();
      if (p && (p.scene !== st.scene || p.beat !== st.beat)) deck.go(p);
    };
    window.addEventListener('hashchange', onHash);
    // no scrolling, ever (wheel / touch)
    const block = (e: Event) => e.preventDefault();
    window.addEventListener('wheel', block, { passive: false });
    window.addEventListener('touchmove', block, { passive: false });
    return () => {
      offKeys(); offCursor(); offSync(); offAwake();
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('wheel', block);
      window.removeEventListener('touchmove', block);
    };
  }, [def]);

  const onStageClick = useCallback(() => {
    if (!overviewRef.current) deck.next();
  }, []);

  const { Stage, Overlay } = def;
  const Chrome = def.Chrome === undefined ? DefaultChrome : def.Chrome;

  return (
    <div className={`viewport${flags.capture ? ' capture' : ''}`} onClick={onStageClick}>
      <div
        className={`stage${d.black ? ' abs-black' : ''}`}
        style={{ transform: `translate(${fit.ox}px,${fit.oy}px) scale(${fit.scale})` }}
      >
        <StageScale.Provider value={fit.scale}>
          <Stage />
        </StageScale.Provider>
        {/* marker so the layout audit skips system chrome (default or the deck's own) */}
        <div data-bd-chrome style={{ display: 'contents' }}>{Chrome && <Chrome black={d.black} />}</div>
        {/* cut to black (and operator blackout): instant, nothing on top except the Overlay */}
        <div className="layer" data-bd-cut style={{ background: '#000', opacity: d.cut ? 1 : 0 }} />
        {Overlay && <Overlay />}
      </div>
      {overview && <Overview onClose={() => setOverview(false)} />}
      {flags.debug && <DebugPanel />}
      {AuditBadge && !flags.capture && <Suspense fallback={null}><AuditBadge /></Suspense>}
    </div>
  );
}
