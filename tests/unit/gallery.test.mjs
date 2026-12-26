// The gallery's own plumbing (R45): the server guard and the preview publishing. The rest of it is covered by running it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishPreviews, startServer } from '../../scripts/lib.mjs';

const scratch = () => mkdtempSync(join(realpathSync(tmpdir()), 'bd-gallery-'));

test('startServer refuses a port that already answers: it would serve another build and call it ours', async () => {
  const other = createServer((_, res) => res.end('someone else')).listen(0, '127.0.0.1');
  await new Promise((r) => other.once('listening', r));
  try {
    await assert.rejects(startServer({ dist: 'dist', port: other.address().port }), /already (answers|in use)/);
  } finally { other.close(); }
});

test('publishPreviews: a passing run replaces the previews', () => {
  const dir = scratch();
  try {
    const [staged, out, kept] = ['staged', 'out', 'kept'].map((d) => join(dir, d));
    mkdirSync(staged); mkdirSync(out);
    writeFileSync(join(staged, 'a.png'), 'new'); writeFileSync(join(staged, 'a-thumb.png'), 'new thumb');
    writeFileSync(join(out, 'a.png'), 'old');
    const r = publishPreviews({ staged, out, kept, ok: true });
    assert.equal(r.dir, out);
    assert.equal(readFileSync(join(out, 'a.png'), 'utf8'), 'new');
    assert.equal(readFileSync(join(out, 'a-thumb.png'), 'utf8'), 'new thumb');
    assert.ok(!existsSync(kept));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('publishPreviews: a failed run leaves the previews as they were and keeps its own frames apart', () => {
  const dir = scratch();
  try {
    const [staged, out, kept] = ['staged', 'out', 'kept'].map((d) => join(dir, d));
    mkdirSync(staged); mkdirSync(out);
    writeFileSync(join(staged, 'a.png'), 'half a run');
    writeFileSync(join(out, 'a.png'), 'old'); writeFileSync(join(out, 'b.png'), 'untouched');
    const r = publishPreviews({ staged, out, kept, ok: false });
    assert.equal(r.dir, kept);
    assert.equal(readFileSync(join(out, 'a.png'), 'utf8'), 'old');
    assert.deepEqual(readdirSync(out).sort(), ['a.png', 'b.png']);
    assert.equal(readFileSync(join(kept, 'a.png'), 'utf8'), 'half a run');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
