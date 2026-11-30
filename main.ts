// LASTLIGHT VALE hand-in program (Node 22, standard library only).
// Copies the static game and its screenshots into the output folder
// and writes dossier.json with the vendored make.fun library, so the
// grader receives exactly the files the judge will read.
//
// Run locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The copy is deterministic: the same repository always writes the
// same dossier bytes, which the grader checks by running it twice.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Create the output tree without ever deleting the output dir itself.
mkdirSync(outputDir, { recursive: true });
mkdirSync(join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossierBytes = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(outputDir, caps, err));
  process.exitCode = 1;
}

// When buildDossier refuses, list every problem found in one pass so a
// local run shows the full fix list instead of only the first refusal.
function refusalReport(dir: string, capsIn: DossierCaps, err: Error): string {
  const found: string[] = [];
  try { collectRefusals(dir, capsIn, found); } catch { /* keep the original error */ }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const lines = found.map((line) => `  ${line}`);
  return [`main.ts: no dossier.json written (${found.length} problem(s)):`, ...lines, `(first refusal: ${err.message})`].join('\n');
}

function collectRefusals(dir: string, capsIn: DossierCaps, found: string[]): void {
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const isDir = (path: string): boolean => { try { return lstatSync(path).isDirectory(); } catch { return false; } };
  const list = (path: string, shown: string) => {
    try { return readdirSync(path, { withFileTypes: true }); }
    catch { found.push(`dossier: ${shown} cannot be read`); return []; }
  };
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    let entries = 0; let totalBytes = 0; let indexBytes = -1;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const entry of list(rel === '' ? gameDir : join(gameDir, rel), 'game/')) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) found.push(`dossier cap: game/${path} path too long`);
        entries += 1;
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) { totalBytes += st.size; if (path === 'index.html') indexBytes = st.size; }
        else found.push(`dossier: game/${path} is a link or special file`);
      }
    }
    if (entries > 993) found.push(`dossier cap: game/ has ${fmt(entries)} entries (max 993)`);
    if (totalBytes > 50331648) found.push(`dossier cap: game/ totals ${fmt(totalBytes)} bytes (max 50,331,648)`);
    if (indexBytes < 0) found.push('dossier: game/index.html is missing');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) { found.push('dossier: screenshots/ is missing'); return; }
  const names = list(shotsDir, 'screenshots/').filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
  const maxShots = Math.min(capsIn.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxBytes = Math.min(capsIn.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (names.length === 0) found.push('dossier: screenshots/ holds no image');
  if (names.length > maxShots) found.push(`dossier cap: screenshots/ has ${names.length} files (max ${maxShots})`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: bad file name`);
    const full = join(shotsDir, name);
    const size = lstatSync(full).size;
    if (size > maxBytes) found.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxBytes)})`);
    const head = Buffer.alloc(8);
    const fd = openSync(full, 'r');
    try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
  }
}
