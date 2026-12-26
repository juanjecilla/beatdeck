import { Arrow, CodeBlock, NodeBox, Reveal, Scene, Terminal, useScene, type Rect } from 'beatdeck';
import theme from './theme';

/*
 * The gallery's eight screens. They use the theme contract and nothing else: the five type roles (.t-statement
 * .t-editorial .t-numeral .t-meta .t-eyebrow), the furniture (.panel .chip .rule .mark), the engine components that
 * read the tokens (CodeBlock, Terminal, NodeBox, Arrow) and the status colours. If a screen looks wrong in a theme,
 * the theme is wrong, not the screen.
 */

const name = theme.name;

// 01 · the title: eyebrow, statement, editorial, meta
function Open_() {
  const { here } = useScene();
  return (
    <>
      <Reveal on={here} x={168} y={200}><div className="t-eyebrow">// {name} · theme gallery</div></Reveal>
      <Reveal on={here} x={150} y={280} delay={120} ms={1100}>
        <h1 className="t-statement" style={{ fontSize: 200, margin: 0 }}>{theme.title}</h1>
      </Reveal>
      <Reveal on={here} x={168} y={590} delay={260} style={{ width: 1320 }}>
        <p className="t-editorial" style={{ fontSize: 46, margin: 0 }}>{theme.summary}</p>
      </Reveal>
      <Reveal on={here} x={168} y={880} delay={400}>
        <div className="t-meta" style={{ fontSize: 26 }}>{theme.room === 'both' ? 'bright and dark rooms' : `${theme.room} room`}</div>
      </Reveal>
    </>
  );
}
export const Open = () => <Scene index={0}><Open_ /></Scene>;

// 02 · a section: numeral, rule, statement
function Section_() {
  const { here } = useScene();
  return (
    <>
      <Reveal on={here} x={150} y={235}><div className="t-numeral" style={{ fontSize: 440 }}>02</div></Reveal>
      <Reveal on={here} x={168} y={710} delay={150}><div className="rule" /></Reveal>
      <Reveal on={here} x={150} y={750} delay={220}><h2 className="t-statement" style={{ fontSize: 120, margin: 0 }}>Section</h2></Reveal>
      <Reveal on={here} x={168} y={910} delay={320}><div className="t-meta" style={{ fontSize: 26 }}>numeral · rule · statement</div></Reveal>
    </>
  );
}
export const Section = () => <Scene index={1}><Section_ /></Scene>;

// 03 · one sentence: editorial, with the mark
function Quote_() {
  const { here } = useScene();
  return (
    <>
      <Reveal on={here} x={168} y={220} style={{ width: 1500 }}>
        <p className="t-editorial" style={{ fontSize: 96, margin: 0 }}>A theme is an art direction, not a <span className="mark">colour swap</span>.</p>
      </Reveal>
      <Reveal on={here} x={168} y={820} delay={260}><div className="t-meta" style={{ fontSize: 26 }}>editorial · mark</div></Reveal>
    </>
  );
}
export const Quote = () => <Scene index={2}><Quote_ /></Scene>;

// 04 · code: three frames, between them every token kind (kw str num com doc dtag ann fn type prop tag attr prompt flag var err dim)
const KOTLIN = [
  '/**',
  ' * Greets someone by name.',
  ' * @param name who to greet',
  ' */',
  '@Composable',
  'fun Greeting(name: String, times: Int = 3) {',
  '    val message = "Hello, $name"',
  '    // say it a few times',
  '    repeat(times) {',
  '        Text(text = message, maxLines = 1)',
  '    }',
  '}',
];
const XML = [
  '<!-- one screen, two rows -->',
  '<Column gap="24" align="start">',
  '    <Text id="title" size="48">Hello</Text>',
  '    <Button label="Next" primary="true" />',
  '</Column>',
];
const SHELL = [
  `$ npm run gallery -- ${name} --verify \\`,
  '    --strict',
  `name: "${name}"`,
  'pairs: 456',
  'passing: true',
  '$ echo "theme: $HOME/themes"',
  `$ BEATDECK_THEME=${name} node scripts/gallery.mjs`,
  'Error: font "Anton" has no weight 700',
  '  at themes/anton/index.ts',
];
function Code_() {
  const { here, b } = useScene();
  return (
    <>
      <Reveal on={here && b === 0} out={here && b > 0} x={150} y={150}>
        <CodeBlock lang="kotlin" file="Greeting.kt" size={40} fit={{ x: 150, y: 150 }} lines={KOTLIN} />
      </Reveal>
      <Reveal on={here && b === 1} out={here && b > 1} x={150} y={150}>
        <CodeBlock lang="xml" file="greeting.xml" size={58} fit={{ x: 150, y: 150 }} lines={XML} />
      </Reveal>
      <Reveal on={here && b === 2} x={150} y={150}>
        <CodeBlock lang="term" file="terminal" size={46} fit={{ x: 150, y: 150 }} lines={SHELL} />
      </Reveal>
    </>
  );
}
export const Code = () => <Scene index={3}><Code_ /></Scene>;

// 05 · terminal text on the ground itself, with a mark and its label
function Terminal_() {
  const { here, b } = useScene();
  return (
    <>
      <Reveal on={here} x={168} y={110}><div className="t-eyebrow">terminal</div></Reveal>
      <Reveal on={here} x={150} y={200}>
        <Terminal size={48} lines={[
          `$ npm run theme:check -- ${name}`,
          { t: `✓ ${name} · every text pair at 4.5:1 or better`, marks: [{ text: '4.5:1', on: b >= 1, label: 'AA' }], labels: 1 },
          `$ npm run gallery -- ${name}`,
          { t: 'building 8 scenes …', dim: true },
          '✓ no remote references',
          '$ npm run verify',
        ]} />
      </Reveal>
    </>
  );
}
export const TerminalScene = () => <Scene index={4}><Terminal_ /></Scene>;

// 06 · a diagram: nodes (normal, hot, ghost) and arrows (normal, hot with a label, dim)
const SRC: Rect = { x: 170, y: 230, w: 400, h: 190 };
const CHECK: Rect = { x: 760, y: 230, w: 400, h: 190 };
const BUILD: Rect = { x: 1350, y: 230, w: 400, h: 190 };
const VERIFY: Rect = { x: 760, y: 660, w: 400, h: 190 };
function Diagram_() {
  const { here } = useScene();
  return (
    <>
      <Reveal on={here} x={168} y={110}><div className="t-eyebrow">diagram</div></Reveal>
      <NodeBox rect={SRC} on={here} kind="source" value={`${name}.css`} />
      <NodeBox rect={CHECK} on={here} kind="check" value="theme:check" tone="hot" delay={120} />
      <NodeBox rect={BUILD} on={here} kind="build" value="gallery" tone="dim" delay={240} />
      <NodeBox rect={VERIFY} on={here} kind="planned" value="verify" tone="ghost" delay={360} />
      <Arrow from={SRC} to={CHECK} on={here} label="tokens" delay={300} />
      <Arrow from={CHECK} to={BUILD} on={here} tone="hot" label="0 failures" flow delay={420} />
      <Arrow from={CHECK} to={VERIFY} on={here} tone="dim" delay={540} />
    </>
  );
}
export const Diagram = () => <Scene index={5}><Diagram_ /></Scene>;

// 07 · the furniture: panel, chips, rules, mark, and the three inks
function Furniture_() {
  const { here } = useScene();
  return (
    <>
      <Reveal on={here} x={168} y={110}><div className="t-eyebrow">furniture</div></Reveal>
      <Reveal on={here} x={150} y={200}>
        <div className="panel" style={{ width: 880 }}>
          <div className="t-meta" style={{ fontSize: 24 }}>panel</div>
          <div className="rule" style={{ margin: '20px 0 26px' }} />
          <p className="t-editorial" style={{ fontSize: 46, margin: 0 }}>Grouped content on the <span className="mark">surface</span> colour.</p>
          <p style={{ fontSize: 30, margin: '24px 0 0', color: 'var(--ink-2)' }}>Secondary text, in ink-2.</p>
          <p style={{ fontSize: 26, margin: '10px 0 0', color: 'var(--ink-3)' }}>Tertiary text, in ink-3.</p>
        </div>
      </Reveal>
      <Reveal on={here} x={1090} y={200} delay={140} style={{ width: 680 }}>
        <div className="t-meta" style={{ fontSize: 24 }}>chip</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, margin: '18px 0 48px' }}>
          <span className="chip">chip</span>
          <span className="chip on">chip on</span>
          <span className="chip">tone</span>
          <span className="chip">variant</span>
        </div>
        <div className="t-meta" style={{ fontSize: 24 }}>rule</div>
        <div style={{ margin: '18px 0 48px', display: 'grid', gap: 22 }}>
          <div className="rule" />
          <div className="rule accent" />
          <div className="rule full" />
        </div>
        <div className="t-meta" style={{ fontSize: 24 }}>mark</div>
        <p className="t-editorial" style={{ fontSize: 42, margin: '14px 0 0' }}>Emphasis is <span className="mark">one colour</span>.</p>
      </Reveal>
    </>
  );
}
export const Furniture = () => <Scene index={6}><Furniture_ /></Scene>;

// 08 · status: ok, warning, fault
const STATUS = [
  { k: 'ok', label: 'ok', value: '456', note: 'pairs at 4.5:1 or better' },
  { k: 'warning', label: 'warning', value: '3', note: 'close to the line' },
  { k: 'fault', label: 'fault', value: '0', note: 'pairs below it' },
] as const;
function Status_() {
  const { here } = useScene();
  return (
    <>
      <Reveal on={here} x={168} y={110}><div className="t-eyebrow">status</div></Reveal>
      {STATUS.map((s, i) => (
        <Reveal key={s.k} on={here} x={150 + i * 560} y={220} delay={i * 140}>
          <div className="panel" style={{ width: 510 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span style={{ width: 26, height: 26, borderRadius: '50%', background: `var(--${s.k})` }} />
              <span className="t-meta" style={{ fontSize: 26 }}>{s.label}</span>
            </div>
            <div className="t-numeral" style={{ fontSize: 190, margin: '34px 0 22px', color: `var(--${s.k})` }}>{s.value}</div>
            <div style={{ fontSize: 28, color: 'var(--ink-2)' }}>{s.note}</div>
          </div>
        </Reveal>
      ))}
    </>
  );
}
export const Status = () => <Scene index={7}><Status_ /></Scene>;
