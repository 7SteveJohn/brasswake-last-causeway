import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = resolve(fileURLToPath(new URL('.', import.meta.url)));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const isInside = (directory: string, path: string) => {
  const pathFromDirectory = relative(directory, path);
  return pathFromDirectory === ''
    || (pathFromDirectory !== '..' && !pathFromDirectory.startsWith(`..${sep}`)
      && !isAbsolute(pathFromDirectory));
};
if (output === here || isInside(output, here)
    || isInside(join(here, 'game'), output)
    || isInside(join(here, 'screenshots'), output)) {
  throw new Error('MAKEFUN_OUTPUT_DIR must not overlap the source game or its parent directories');
}
mkdirSync(output, { recursive: true });
// Clean only the contents: the output directory itself may be a mounted hand-in volume.
for (const entry of readdirSync(output)) rmSync(join(output, entry), { recursive: true, force: true });
cpSync(join(here, 'game'), join(output, 'game'), { recursive: true });
mkdirSync(join(output, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(output, 'screenshots'), { recursive: true });
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
