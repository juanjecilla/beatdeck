// The gallery's own plumbing (R45, R46): the server guard and the preview publishing. The rest of it is covered by running it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertPortFree, publishPreviews, startServer } from '../../scripts/lib.mjs';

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

// R46: a failed run keeps its beat frames as well as its contact sheets (the sheets show a beat too small to see a few pixels of overflow)
test('publishPreviews: a failed run keeps the beat frames next to its contact sheets; a passing run publishes only the sheets', () => {
  const dir = scratch();
  try {
    const [staged, out, kept, frames] = ['staged', 'out', 'kept', 'frames'].map((d) => join(dir, d));
    mkdirSync(staged); mkdirSync(out); mkdirSync(frames);
    writeFileSync(join(staged, 'a.png'), 'sheet');
    writeFileSync(join(frames, 'a-4.2.png'), 'beat'); mkdirSync(join(frames, 'previews'));   // the staged dir lives inside the frames dir
    publishPreviews({ staged, out, kept, ok: true, frames });
    assert.deepEqual(readdirSync(out), ['a.png']);
    assert.ok(!existsSync(kept));
    const r = publishPreviews({ staged, out, kept, ok: false, frames });
    assert.deepEqual(readdirSync(r.dir).sort(), ['a-4.2.png', 'a.png']);
    assert.deepEqual(r.files, ['a.png'], 'files lists the previews, not every frame');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// R46: with --out=artifacts/gallery-<name> the output and the failure archive were the same directory: a failed run deleted the
// previous previews, copied its own over them, and then said the output was as it was.
test('publishPreviews: an output directory that is, holds or sits inside the failure archive is refused before anything is deleted', () => {
  const dir = scratch();
  try {
    const staged = join(dir, 'staged'), kept = join(dir, 'artifacts/gallery-x');
    mkdirSync(staged); mkdirSync(kept, { recursive: true });
    writeFileSync(join(staged, 'a.png'), 'new'); writeFileSync(join(kept, 'a.png'), 'old');
    for (const out of [kept, join(kept, 'sub'), join(dir, 'artifacts'), dir]) {
      for (const ok of [false, true]) assert.throws(() => publishPreviews({ staged, out, kept, ok }), /overlap|apart|same/, `out=${out} ok=${ok}`);
    }
    assert.equal(readFileSync(join(kept, 'a.png'), 'utf8'), 'old', 'nothing was deleted or replaced');
    const sibling = join(dir, 'artifacts/gallery-xy');   // a longer name that merely starts the same is a different directory
    assert.equal(publishPreviews({ staged, out: sibling, kept, ok: true }).dir, sibling);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// R46: export and verify delete their previous output and then ask for the preview port; startServer refuses a port that already
// answers, so a busy port cost the user the previous run's evidence. The check is its own function, and runs first.
test('assertPortFree: refuses a port that answers, passes one that does not', async () => {
  const other = createServer((_, res) => res.end('someone else')).listen(0, '127.0.0.1');
  await new Promise((r) => other.once('listening', r));
  const port = other.address().port;
  try { await assert.rejects(assertPortFree(port), /already answers/); } finally { await new Promise((r) => other.close(r)); }
  await assertPortFree(port);
});
