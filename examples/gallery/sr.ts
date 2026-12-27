import theme from './theme';

/**
 * What a screen reader announces at each beat: `<scene id>.<beat name>` → a text equivalent of the screen. It says what the
 * screen says (the words, the numbers, what a picture shows), not that "a code sample is on screen".
 */
export const SR: Record<string, string> = {
  '01.title': `${theme.title}. ${theme.summary}`,
  '02.title': 'Section 02. A numeral, a short rule and the word Section.',
  '03.quote': 'A theme is an art direction, not a colour swap.',
  '04.kotlin': 'A Kotlin file, Greeting.kt: a Compose function Greeting takes a name and a count, builds the message "Hello, name" and shows it that many times. It has a doc comment, an annotation, a comment, a string and a number.',
  '04.xml': 'A layout file, greeting.xml: a Column holding a Text that says Hello and a Button labelled Next.',
  '04.shell': 'A terminal session: the command npm run gallery with the theme name and the flags verify and strict, its output (name, pairs 456, passing true), an echo with an environment variable, and an error: font Anton has no weight 700.',
  '05.run': `A terminal on the slide: npm run theme:check for ${theme.name}, which reports every text pair at 4.5 to 1 or better, then npm run gallery, building 8 scenes with no remote references, then npm run verify.`,
  '05.marks': 'The same terminal, with the ratio 4.5 to 1 marked and labelled AA.',
  '06.flow': 'A diagram. A source node, the theme stylesheet, sends tokens to the check node theme:check, which reports zero failures to the gallery node. A planned verify node hangs off the check.',
  '07.furniture': 'The furniture: a panel with secondary and tertiary text, chips (one highlighted), three rules, and an emphasised phrase.',
  '08.status': 'Three status cards: ok 456 pairs at 4.5 to 1 or better, warning 3 close to the line, fault 0 below it.',
};
