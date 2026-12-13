import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const game = join(root, 'game');

async function walk(directory) {
  const paths = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    paths.push(...(entry.isDirectory() ? await walk(path) : [path]));
  }
  return paths;
}

test('shot manifest is exact and game sources stay offline and within dossier limits', async () => {
  const shots = JSON.parse(await readFile(join(root, 'shots.json'), 'utf8'));
  assert.deepEqual(shots, [
    { name: '1-deploy.jpg', query: '?shot=deploy' },
    { name: '2-shove.jpg', query: '?shot=shove' },
    { name: '3-last.jpg', query: '?shot=last' },
    { name: '4-win.jpg', query: '?shot=win' },
  ]);

  const files = await walk(game);
  let totalBytes = 0;
  assert.ok(files.length <= 993);
  for (const path of files) {
    const bytes = await readFile(path);
    const gamePath = relative(game, path);
    totalBytes += bytes.length;
    assert.ok(Buffer.byteLength(gamePath) <= 1000, `${gamePath} path is too long`);
    assert.ok(!/https?:\/\//i.test(bytes.toString('utf8')), `${path} contains an external URL`);
    assert.ok(!/\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/.test(bytes.toString('utf8')), `${path} uses a network API`);
  }
  assert.ok(totalBytes <= 50331648);
  assert.ok((await stat(join(game, 'index.html'))).size <= 1024 * 1024);
  const html = await readFile(join(game, 'index.html'), 'utf8');
  assert.ok(html.includes('<link rel="icon" href="data:,">'));

  const owner = JSON.parse(await readFile(join(root, '.makefun/owner.json'), 'utf8'));
  assert.deepEqual(owner, { wallet: '9cZ7CMrpDCSpi8CsYi3hKmAqikGHfZPyFbCEm3sx3EUP' });
});

test('packager imports dossier helper and preserves the requested caps', async () => {
  const source = await readFile(join(root, 'main.ts'), 'utf8');
  for (const fragment of [
    "'./vendor/makefun-game.ts'",
    'text_max_bytes: 163840',
    'max: 4, max_bytes: 262144',
    'game_max_files: 993',
    'game_max_bytes: 50331648',
    'game_path_max_bytes: 1000',
    'buildDossier(output, caps)',
    'rmSync(join(output, entry)',
  ]) {
    assert.ok(source.includes(fragment), fragment);
  }
  assert.ok(!source.includes('rmSync(output'));
});
