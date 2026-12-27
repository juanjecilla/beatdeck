// The gallery shows one theme per build. This file names the default one so editors and tsc see real types;
// BEATDECK_THEME=<name> (scripts/gallery.mjs → vite.gallery.config.ts) swaps it for themes/<name>/index.ts at build time.
export { default, fonts, variants, darkVariant } from '../../themes/poster';
