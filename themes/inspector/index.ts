// The Inspector theme as a module: `import { fonts, variants } from '../themes/inspector'` in deck/index.tsx, after `beatdeck`.
// Order matters: neutral.css (tokens, base type roles) → the kit (furniture, code frame, sr-nav) → the theme.
import '../neutral.css';
import '../kit/kit.css';
import './inspector.css';
import theme from './theme.json';

export const fonts: string[] = theme.fonts;
export const variants = theme.variants;
export const darkVariant: string | undefined = theme.darkVariant;
export default theme;
