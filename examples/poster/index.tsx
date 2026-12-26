import { defineDeck } from 'beatdeck';
import { darkVariant, fonts, variants } from '../../themes/poster';
import { LiveRegion, SrNav, StagePicture, ToneTheme, VariantToggle } from '../../themes/kit';
import { Numeral } from '../../themes/poster/components';
import { config } from './deck.config';
import { SCENES } from './scenes';
import { Open } from './scenes/01-Open';
import { Section } from './scenes/02-Section';
import { Code } from './scenes/03-Code';
import { Screens } from './scenes/04-Screens';
import { Night } from './scenes/05-Night';
import { End } from './scenes/06-End';
import { SR } from './sr';
import { TONES } from './tones';

/** Every layer of the stage, back to front. */
function Stage() {
  return (
    <>
      <VariantToggle variant={variants.look} dark={darkVariant} />
      <ToneTheme tones={TONES} />
      <LiveRegion summaries={SR} />
      <SrNav />
      <StagePicture>
        <Numeral hideOn={[0, 4]} />
        <Open />
        <Section />
        <Code />
        <Screens />
        <Night />
        <End />
      </StagePicture>
    </>
  );
}

export default defineDeck({
  id: 'poster-theme-example',
  title: config.title,
  lang: 'en',
  scenes: SCENES,
  Stage,
  fonts,
  variants,
  qrUrl: config.qrUrl,
});
