import { CodeBlock, Reveal, Scene, useScene } from 'beatdeck';
import { Mono, Say, Stamp } from '../../../themes/poster/components';

function Code_() {
  const { here, b } = useScene();
  return (
    <>
      <Stamp on={here} text="code on a sheet" />
      <Say on={here && b === 0} out={here && b > 0} text="Sheets read the same on every tone." />
      <Mono on={here && b === 0} out={here && b > 0} x={150} y={420} size={32} lines={[
        '$ node scripts/theme-check.mjs poster',
        'all text pairs ≥ 4.5:1 (2 variants × 9 tones)',
      ]} />
      <Reveal on={here && b === 1} out={here && b > 1} x={150} y={330}>
        <CodeBlock lang="kotlin" file="Greeter.kt" size={34} fit={{ x: 150, y: 330 }} lines={[
          '// a CodeBlock is a sheet too',
          'fun greet(name: String): String {',
          { t: '    return "Hello, $name"', marks: [{ text: 'name', nth: 2, on: b >= 1, label: 'argument' }], labels: 1 },
          '}',
        ]} />
      </Reveal>
      <Say on={here && b === 2} text="One sentence carries the beat." size={120} y={380} />
    </>
  );
}
export const Code = () => <Scene index={2}><Code_ /></Scene>;
