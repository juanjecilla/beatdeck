/**
 * What a screen reader announces at each beat: `<scene id>.<beat name>` → a text equivalent of the screen. It says what the
 * screen says (the words, the numbers, what a picture shows), not that "a code sample is on screen".
 */
export const SR: Record<string, string> = {
  '01.title': 'Poster theme. A colour per scene. Your name.',
  '02.title': 'Section. Every scene owns a full-bleed colour.',
  '03.terminal': 'Sheets read the same on every tone. A terminal on a sheet shows the command "node scripts/theme-check.mjs poster" and its result: all text pairs at 4.5 to 1 or better (2 variants × 9 tones).',
  '03.code': 'A code block on a sheet, a file Greeter.kt. A comment says a CodeBlock is a sheet too. A function greet takes a name and returns the text "Hello, " followed by the name. The word name in the return line is highlighted and labelled "argument".',
  '03.say': 'One sentence carries the beat.',
  '04.screen': 'Images get the same sheet. A wireframe of a phone screen with four coloured tiles. Caption: always write the alt text.',
  '05.quote': 'Close your eyes.',
  '06.end': 'Questions?',
};
