// Lullock's hand-in program (Node 22, standard library only). The game is this directory's
// game/ folder — plain static files a desktop browser loads offline (game/index.html and its
// ES modules, no library and no network request) — and this program hands it in: it copies
// game/ and screenshots/ from beside this file to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the
// others refuse an entry the scorer would refuse — more than 4 screenshots or one over
// 256 KiB; more than 993 files in game/ or 48 MiB of game files in all, or a path under
// game/ over 1000 bytes. game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function collectTree(root: string, rel: string, found: { path: string; bytes: number; isDir: boolean }[]): void {
  let entries;
  try {
    entries = readdirSync(join(root, rel), { withFileTypes: true });
  } catch {
    fail(`${rel === '' ? 'game/' : `game/${rel}/`} cannot be read`);
  }
  for (const entry of entries) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    const full = join(root, path);
    if (entry.isDirectory()) {
      found.push({ path, bytes: 0, isDir: true });
      collectTree(root, path, found);
    } else if (entry.isFile()) {
      found.push({ path, bytes: statSync(full).size, isDir: false });
    } else {
      fail(`game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  }
}

/** Every cap the entry breaks, in plain words, so a local run can be fixed before submitting. */
function checkCaps(): string[] {
  const problems: string[] = [];
  const gameRoot = join(here, 'game');
  if (!existsSync(gameRoot) || !lstatSync(gameRoot).isDirectory()) {
    problems.push('game/ is missing or not a directory');
    return problems;
  }
  const tree: { path: string; bytes: number; isDir: boolean }[] = [];
  collectTree(gameRoot, '', tree);
  const tooLong = tree.filter((f) => Buffer.byteLength(f.path) > GAME_PATH_MAX_BYTES);
  for (const f of tooLong.slice(0, 5)) problems.push(`game/${f.path} is a path of ${Buffer.byteLength(f.path)} bytes (max ${GAME_PATH_MAX_BYTES})`);
  if (tooLong.length > 5) problems.push(`... and ${tooLong.length - 5} more paths over ${GAME_PATH_MAX_BYTES} bytes`);
  if (tree.length > caps.game_max_files) problems.push(`game/ has ${tree.length} files and directories (max ${caps.game_max_files})`);
  const totalBytes = tree.reduce((sum, f) => sum + f.bytes, 0);
  if (totalBytes > caps.game_max_bytes) problems.push(`game/'s files come to ${totalBytes.toLocaleString('en-US')} bytes (max ${caps.game_max_bytes.toLocaleString('en-US')})`);
  const index = tree.find((f) => f.path === 'index.html');
  if (tree.some((f) => f.path === 'index.html' && f.isDir)) problems.push('game/index.html is a directory, not the page');
  else if (!index) problems.push('game/index.html is missing');
  else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`game/index.html is ${index.bytes.toLocaleString('en-US')} bytes (max ${INDEX_HTML_MAX_BYTES.toLocaleString('en-US')})`);

  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing or not a directory');
    return problems;
  }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > DOSSIER_MAX_IMAGES) problems.push(`screenshots/ has ${shots.length} files (max ${DOSSIER_MAX_IMAGES})`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > DOSSIER_MAX_BYTES) problems.push(`screenshots/${name} is ${bytes.toLocaleString('en-US')} bytes (max ${DOSSIER_MAX_BYTES.toLocaleString('en-US')})`);
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  // The dossier itself has a cap of its own: refuse loudly rather than hand in an oversize one.
  const dossierBytes = statSync(join(outDir, 'dossier.json')).size;
  if (dossierBytes > 1572864) fail(`dossier.json is ${dossierBytes.toLocaleString('en-US')} bytes (max 1,572,864)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one this entry breaks, then its words.
  const problems = checkCaps();
  const lines = ['main.ts: no dossier.json written: buildDossier refuses this entry:'];
  for (const problem of problems) lines.push(`  ${problem}`);
  lines.push(`(buildDossier stopped at the first it met: ${err.message})`);
  fail(lines.join('\n'));
}

console.log(`main.ts: wrote ${join(outDir, 'dossier.json')}`);
