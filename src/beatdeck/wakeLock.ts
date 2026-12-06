import { flags } from './flags';

/**
 * Keep-awake: while the stage is fullscreen the screen must not dim, lock or sleep.
 * Holds a Screen Wake Lock for as long as `document.fullscreenElement` is set, so F, Esc and the browser's own exit
 * all release it. The browser drops the lock when the tab is hidden (a live demo in another app), so it is taken
 * again when the tab is visible and still fullscreen. Silent on stage; a refusal is one `console.warn`.
 * Not in the presenter window or in `?capture=1` (verify turns console warnings into failures).
 */
export function startKeepAwake(): () => void {
  if (flags.presenter || flags.capture) return () => {};
  let lock: WakeLockSentinel | null = null;
  let pending = false;
  let warned = false;
  let disposed = false;
  let again = false; // an event arrived while a request was pending
  const warn = (why: string) => {
    if (warned) return;
    warned = true;
    console.warn(`[beatdeck] keep-awake unavailable: ${why}`);
  };
  const release = () => {
    const s = lock;
    lock = null;
    s?.release().catch(() => {});
  };
  const acquire = async () => {
    if (pending) again = true;
    if (disposed || lock || pending || !document.fullscreenElement || document.visibilityState !== 'visible') return;
    if (!('wakeLock' in navigator)) return warn('no Screen Wake Lock API (needs https or localhost)');
    pending = true;
    try {
      const s = await navigator.wakeLock.request('screen');
      if (disposed || !document.fullscreenElement) { s.release().catch(() => {}); return; } // stopped or left fullscreen while asking
      lock = s;
      s.addEventListener('release', () => { if (lock === s) lock = null; });
    } catch (e) {
      warn(e instanceof Error ? e.message : String(e));
    } finally {
      pending = false;
      if (again && !lock) { again = false; void acquire(); }
      again = false;
    }
  };
  const onFullscreen = () => { if (document.fullscreenElement) void acquire(); else release(); };
  const onVisible = () => { if (document.visibilityState === 'visible') void acquire(); };
  document.addEventListener('fullscreenchange', onFullscreen);
  document.addEventListener('visibilitychange', onVisible);
  void acquire(); // already fullscreen when started (a hot reload of the stage)
  return () => {
    disposed = true;
    document.removeEventListener('fullscreenchange', onFullscreen);
    document.removeEventListener('visibilitychange', onVisible);
    release();
  };
}
