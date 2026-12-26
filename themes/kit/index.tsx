import { useEffect, useLayoutEffect } from 'react';
import { deck, usePos } from 'beatdeck';

/*
 * The theme kit's components. They work with any theme (and with none): a deck that uses a theme of the collection
 * gets them from here.
 *
 *   Stage = (
 *     <>
 *       <VariantToggle variant={variants.look} dark={darkVariant} />   // only when the theme declares a variant
 *       <ToneTheme tones={TONES} />                                      // only for themes with tones
 *       <LiveRegion summaries={SR} />
 *       <SrNav />
 *       <StagePicture> …every scene layer… </StagePicture>
 *     </>
 *   )
 *
 * Why the accessibility parts exist: a beatdeck keeps every scene layer mounted and hides the others with `opacity`,
 * which hides nothing from assistive technology. A screen reader on the raw deck reads every scene at once, and
 * nothing can be focused, so a keyboard- or switch-only visitor cannot advance. The kit gives it one live announcement
 * per beat, real Previous/Next buttons, and hides the pictures.
 */

/** One live-switchable look of a theme: the same shape as an entry of `variants` in defineDeck. */
export type Variant = { attr: string; values: string[]; default: string };

const html = () => document.documentElement;
const key = (v: Variant) => `beatdeck:${v.attr}`;
const stored = (v: Variant): string | null => {
  try { const s = localStorage.getItem(key(v)); return s && v.values.includes(s) ? s : null; } catch { return null; }
};
const prefersDark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

/**
 * Key T moves a variant to its next value (day → night → day). Remembered per browser; works without storage
 * (private windows, blocked storage). Ignored while an input has focus.
 *
 * At start it applies, in this order: a value already on <html> (an export pins it), the remembered one, `dark` when
 * the system prefers a dark colour scheme, the variant's default. Pass `dark` only for a variant that is a dark twin.
 */
export function VariantToggle({ variant, dark }: { variant: Variant; dark?: string }) {
  useLayoutEffect(() => {
    const now = html().getAttribute(variant.attr);
    if (now && variant.values.includes(now)) return;
    html().setAttribute(variant.attr, stored(variant) ?? (dark && prefersDark() ? dark : variant.default));
  }, [variant, dark]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== 't' && e.key !== 'T') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement | null)?.tagName ?? '')) return;
      const i = variant.values.indexOf(html().getAttribute(variant.attr) ?? variant.default);
      const next = variant.values[(i + 1) % variant.values.length];
      html().setAttribute(variant.attr, next);
      try { localStorage.setItem(key(variant), next); } catch { /* storage may be blocked: the toggle still works */ }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [variant]);
  return null;
}

/**
 * Gives every scene its tone: sets <html data-tone="…"> from the scene's id.
 * `tones` maps scene ids ('01', '02'…) to tone names defined by the theme. A scene that is not listed gets `fallback`,
 * or no tone at all (the theme's base ground) when there is none.
 */
export function ToneTheme({ tones, fallback }: { tones: Record<string, string>; fallback?: string }) {
  const { s } = usePos();
  const id = deck.scenes[s]?.id;
  const tone = (id && tones[id]) || fallback;
  useEffect(() => {
    if (tone) html().dataset.tone = tone; else delete html().dataset.tone;
  }, [tone]);
  return null;
}

const hidden = {
  position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden',
  clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0, fontSize: 18,
} as const;

/** Hides the stage's pictures from assistive tech. `display: contents` leaves the layers' absolute layout untouched. */
export function StagePicture({ children }: { children: React.ReactNode }) {
  return <div aria-hidden="true" style={{ display: 'contents' }}>{children}</div>;
}

/**
 * Announces each beat. `summaries` maps `<scene id>.<beat name>` to a short text equivalent of what is on screen:
 * the words, numbers and what a picture shows, never the speaker notes (those are private). A beat without an entry
 * falls back to "<scene title>, <beat name>" and is marked data-source="fallback", so a test can fail on it.
 */
export function LiveRegion({ summaries }: { summaries: Record<string, string> }) {
  const { s, b } = usePos();
  const scene = deck.scenes[s];
  const beat = scene?.beats[b];
  const authored = scene && beat ? summaries[`${scene.id}.${beat.name}`] : undefined;
  const text = scene && beat ? (authored ?? `${scene.title}, ${beat.name}`) : '';
  const where = scene && beat ? ` Scene ${scene.id}, step ${b + 1} of ${scene.beats.length}.` : '';
  return (
    <div role="status" aria-live="polite" aria-atomic="true" data-audit="off" data-source={authored ? 'sr' : 'fallback'} style={hidden}>
      {text}
      {where}
    </div>
  );
}

/**
 * Previous/Next as real buttons: invisible until they have keyboard focus (then they appear bottom-left).
 *  - `stopPropagation` on click: the stage advances on any click, and one press must be one step.
 *  - Space is stopped before it reaches the stage's key handler, which would turn it into "next step" (and cancel the
 *    button's own click): on a focused button, Space presses that button and does nothing else.
 */
export function SrNav() {
  const press = (go: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); go(); };
  const ownSpace = (e: React.KeyboardEvent) => { if (e.key === ' ') e.stopPropagation(); };
  return (
    <div className="sr-nav" data-audit="off">
      <button type="button" onKeyDown={ownSpace} onClick={press(() => deck.prev())}>Previous step</button>
      <button type="button" onKeyDown={ownSpace} onClick={press(() => deck.next())}>Next step</button>
    </div>
  );
}
