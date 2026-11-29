// Gobble Dash hand-in: copies game/ and screenshots/ from beside this file
// into the output directory and writes dossier.json with the vendored make.fun
// library. Run locally with MAKEFUN_OUTPUT_DIR=out node main.ts.
import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalLines(out, caps).join('\n'));
  console.error(`(buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}

// A small local mirror of the gate's caps, only so a refusal prints every
// reason instead of just the first: it counts game/ entries and bytes, checks
// index.html, and checks each screenshot's name, size and magic bytes.
function refusalLines(dir, caps) {
  const found = [];
  const n = (v) => v.toLocaleString('en-US');
  const treeDir = join(dir, 'game');
  let entries = 0;
  let total = 0;
  const stack = [''];
  try {
    while (stack.length > 0) {
      const rel = stack.pop();
      for (const e of readdirSync(rel === '' ? treeDir : join(treeDir, rel), { withFileTypes: true })) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > caps.game_path_max_bytes) found.push(`dossier cap: game/${path} is a path of ${n(Buffer.byteLength(path))} bytes (max ${n(caps.game_path_max_bytes)})`);
        entries++;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) total += st.size;
        else found.push(`dossier: game/${path} is a symbolic link or special file`);
      }
    }
  } catch {
    found.push('dossier: game/ cannot be read');
  }
  if (entries > caps.game_max_files) found.push(`dossier cap: game/ has ${n(entries)} files and directories (max ${n(caps.game_max_files)})`);
  if (total > caps.game_max_bytes) found.push(`dossier cap: game/'s files come to ${n(total)} bytes (max ${n(caps.game_max_bytes)})`);
  const indexPath = join(treeDir, 'index.html');
  try {
    const size = lstatSync(indexPath).size;
    if (size > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${n(size)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  } catch {
    found.push('dossier: game/index.html is missing');
  }
  const shotsDir = join(dir, 'screenshots');
  let shots = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
  } catch {
    found.push('dossier: screenshots/ cannot be read');
  }
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
  if (shots.length > Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES))})`);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    const bytes = lstatSync(path).size;
    const maxShot = Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES);
    if (bytes > maxShot) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShot)})`);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
  }
  if (found.length === 0) found.push('main.ts: no dossier.json written, no local reason found');
  return [`main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):`, ...found.map((line) => `  ${line}`)];
}
