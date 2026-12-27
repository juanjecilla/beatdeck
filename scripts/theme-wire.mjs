// Wiring a theme of the collection into a talk. Used by `npm run init -- --theme <name>`; pure functions on text, so
// tests/unit/init-theme.test.mjs can run them against the real deck files. Repo-only: init deletes this file.
import { rootBlocks } from './theme-check.mjs';

/**
 * deck/index.tsx (the blank starter or the demo) → the same file using the theme's module. Returns null when the file does
 * not have the shape init knows, so the caller can say so instead of writing something half-wired.
 *   import '../themes/neutral.css';        →  import { fonts, variants, darkVariant } from '../themes/<name>';
 *   fonts: [ …three specs… ],              →  fonts, variants,
 *   <>  (first line of Stage)              →  + <VariantToggle …/> and <ToneTheme …/> when the theme has them
 */
export function wireTheme(src, { name, variants, tones, darkVariant }) {
  const look = !!variants && Object.keys(variants).length > 0;
  const toned = !!tones && typeof tones === 'object';
  if (!src.includes("import '../themes/neutral.css';") || !/fonts: \[[^\]]*\],/.test(src) || /\bvariants\b/.test(src)) return null;
  const stage = /(function Stage\(\) \{\n {2}return \(\n {4}<>\n)/;
  if ((look || toned) && !stage.test(src)) return null;

  const names = ['fonts', ...(look ? ['variants'] : []), ...(look && darkVariant ? ['darkVariant'] : [])];
  let s = src.replace("import '../themes/neutral.css';", `import { ${names.join(', ')} } from '../themes/${name}';`);
  const kit = [...(toned ? ['ToneTheme'] : []), ...(look ? ['VariantToggle'] : [])];
  if (kit.length) s = s.replace(`from '../themes/${name}';\n`, `from '../themes/${name}';\nimport { ${kit.join(', ')} } from '../themes/kit';\n${toned ? "import { TONES } from './tones';\n" : ''}`);
  s = s.replace(/fonts: \[[^\]]*\],/, look ? 'fonts,\n  variants,' : 'fonts,');
  const lines = [
    ...(look ? [`      <VariantToggle variant={variants.look}${darkVariant ? ' dark={darkVariant}' : ''} />`] : []),
    ...(toned ? ['      <ToneTheme tones={TONES} />'] : []),
  ];
  if (lines.length) s = s.replace(stage, `$1${lines.join('\n')}\n`);
  return s;
}

/** deck/tones.ts for a theme with tones: empty, with the tones the theme defines listed so nobody has to open its CSS. */
export function tonesFile({ name, css }) {
  const tones = [...new Set(rootBlocks(css).map((b) => b.conds['data-tone']).filter(Boolean))];
  return `/**
 * Scene id → tone. The ${name} theme defines: ${tones.join(', ')}.
 * A scene that is not listed keeps the theme's base ground. Example: '03': '${tones[0] ?? 'tone'}'.
 */
export const TONES: Record<string, string> = {
};
`;
}

/** The value of <meta name="color-scheme"> that fits a theme: light, dark, or (a theme for both rooms) its default look's. */
export function colorScheme(manifest) {
  if (manifest.room === 'bright') return 'light';
  if (manifest.room === 'dark') return 'dark';
  const look = Object.values(manifest.variants ?? {})[0];
  return look && manifest.darkVariant && look.default === manifest.darkVariant ? 'dark' : 'light';
}

/**
 * Removes from `deps` the font packages of every theme but `keep` (null keeps none). A package another theme (or the one
 * kept) lists too stays. Returns the names removed.
 */
export function pruneDeps(deps, themes, keep) {
  const kept = new Set(keep && Object.hasOwn(themes, keep) ? themes[keep].packages ?? [] : []);
  const removed = [];
  for (const t of Object.values(themes)) {
    for (const p of t.packages ?? []) {
      if (!kept.has(p) && p in deps) { delete deps[p]; removed.push(p); }
    }
  }
  return removed;
}

/** package-lock.json (v2/v3) without `removed`, so `npm ci` still finds package.json and the lock in step. */
export function pruneLock(lock, removed) {
  for (const p of removed) {
    delete lock.packages?.[`node_modules/${p}`];
    delete lock.packages?.['']?.dependencies?.[p];
    delete lock.dependencies?.[p];
  }
  return lock;
}
