import { defineConfig, mergeConfig, type Plugin } from 'vite';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import base from './vite.config';

const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const slash = (p: string) => p.replace(/\\/g, '/');

/**
 * The theme gallery (examples/gallery) shows one theme per build. `examples/gallery/theme.ts` re-exports a default theme
 * (so editors and tsc see real types); with BEATDECK_THEME=poster, every import that resolves to that file is redirected
 * to `themes/poster/index.ts`, so a build bundles one theme only. Same trick as the locale table in vite.config.ts.
 * scripts/gallery.mjs sets the variable; never edit this file for a talk (it belongs to the beatdeck repo).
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
      const target = root(`./themes/${theme}/index.ts`);
      if (!existsSync(target)) this.error(`gallery: themes/${theme}/index.ts does not exist`);
      return target;
    },
  };
}

export default defineConfig((env) => mergeConfig(base(env), { plugins: [galleryTheme(process.env.BEATDECK_THEME || null)] }));
