import { defineDeck } from 'beatdeck';
import { LiveRegion, SrNav, StagePicture, ToneTheme, VariantToggle, type Variant } from '../../themes/kit';
import theme, { darkVariant, fonts, variants } from './theme';
import { config } from './deck.config';
import { SCENES } from './scenes';
import { Code, Diagram, Furniture, Open, Quote, Section, Status, TerminalScene } from './screens';
import { SR } from './sr';

/** theme.json → tones: a map of this gallery's scene ids to the theme's tones (or true/false when it has none to show). */
const tones = typeof theme.tones === 'object' && theme.tones ? (theme.tones as Record<string, string>) : null;
const [look] = Object.values(variants) as Variant[];

/** Every layer of the stage, back to front. */
function Stage() {
  return (
    <>
      {look && <VariantToggle variant={look} dark={darkVariant} />}
      {tones && <ToneTheme tones={tones} />}
      <LiveRegion summaries={SR} />
      <SrNav />
      <StagePicture>
        <Open />
        <Section />
        <Quote />
        <Code />
        <TerminalScene />
        <Diagram />
        <Furniture />
        <Status />
      </StagePicture>
    </>
  );
}

export default defineDeck({
  id: 'theme-gallery',
  title: config.title,
  lang: 'en',
  scenes: SCENES,
  Stage,
  fonts,
  variants,
  qrUrl: config.qrUrl,
});
