import { defineConfig, mergeConfig, type Plugin } from 'vite';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import base from './vite.config';

const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const slash = (p: string) => p.replace(/\\/g, '/');

const VIRTUAL = '\0beatdeck-gallery-theme';

/**
 * The theme gallery (examples/gallery) shows one theme per build. `examples/gallery/theme.ts` re-exports a default theme
 * (so editors and tsc see real types); with BEATDECK_THEME=poster, every import that resolves to that file is redirected
 * to a generated module, so a build bundles one theme only. The module asks of a theme only what the contract promises:
 *   · `fonts` and `variants` (and anything else it exports) come from themes/poster/index.ts
 *   · the default export (the manifest) and `darkVariant` come from themes/poster/theme.json, so a theme's index.ts may
 *     leave them out (init imports `darkVariant` only when theme.json names one, and theme:check lints that)
 * Same trick as the locale table in vite.config.ts. scripts/gallery.mjs sets the variable; never edit this file for a talk
 * (it belongs to the beatdeck repo).
 */
function galleryTheme(theme: string | null): Plugin {
  const entry = slash(root('./examples/gallery/theme.ts'));
  return {
    name: 'beatdeck-gallery-theme',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!theme || !importer || !/theme/.test(source)) return null;
      const r = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!r || slash(r.id) !== entry) return null;
      if (!existsSync(root(`./themes/${theme}/index.ts`))) this.error(`gallery: themes/${theme}/index.ts does not exist`);
      if (!existsSync(root(`./themes/${theme}/theme.json`))) this.error(`gallery: themes/${theme}/theme.json does not exist`);
      return VIRTUAL;
    },
    load(id) {
      if (id !== VIRTUAL || !theme) return null;
      const dir = slash(root(`./themes/${theme}`));
      // a path goes into generated source through JSON.stringify: hand-typed quotes end early on an apostrophe in the checkout's path
      return [
        `export * from ${JSON.stringify(`${dir}/index.ts`)};`,
        `import manifest from ${JSON.stringify(`${dir}/theme.json`)};`,
        'export default manifest;',
        'export const darkVariant = manifest.darkVariant;',
      ].join('\n');
    },
  };
}

export default defineConfig((env) => mergeConfig(base(env), { plugins: [galleryTheme(process.env.BEATDECK_THEME || null)] }));
