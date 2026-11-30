// Hand-in program for LASTLIGHT VALE (Node 22, standard library only).
//
// What a run does, in order:
//   1. pick the destination: MAKEFUN_OUTPUT_DIR, or /output when unset
//   2. mirror game/ and screenshots/ from this repository into it
//   3. ask the vendored make.fun library to describe that tree as a
//      dossier and store the bytes as dossier.json next to the copies
//
// The destination folder is only ever created and filled, never wiped:
// whatever the grader placed there beforehand stays put. Re-running
// with unchanged inputs yields byte-identical output, which is how the
// grader confirms the hand-in is reproducible.

import {
  cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps,
} from './vendor/makefun-game.ts';

// The caps this bounty grades against. buildDossier also enforces its
// own built-in ceilings, so these act as the tighter, local contract.
const LIMITS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const here = fileURLToPath(new URL('.', import.meta.url));
const dest = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

stageFiles();
const failure = writeDossier();
if (failure) {
  console.error(failure);
  process.exitCode = 1;
}

// Copy phase: create the two output subfolders (recursive mkdir is a
// no-op when they already exist) and mirror the repository trees in.
function stageFiles(): void {
  for (const sub of ['', 'game', 'screenshots']) {
    mkdirSync(sub === '' ? dest : join(dest, sub), { recursive: true });
  }
  cpSync(join(here, 'game'), join(dest, 'game'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(dest, 'screenshots'), { recursive: true });
  }
}

// Dossier phase: returns null on success, or a printable explanation of
// every refusal reason found when the library declines to write one.
function writeDossier(): string | null {
  try {
    writeFileSync(join(dest, 'dossier.json'), buildDossier(dest, LIMITS));
    return null;
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const problems = auditTree();
    if (problems.length === 0) return `main.ts: dossier refused: ${err.message}`;
    const body = problems.map((p) => `  - ${p}`).join('\n');
    return `main.ts: dossier refused, ${problems.length} problem(s) found:\n${body}\n  (library said: ${err.message})`;
  }
}

// Walk the staged tree once and note each way it breaks the caps, so a
// refused run reports the whole fix list rather than the first breach.
function auditTree(): string[] {
  const notes: string[] = [];
  const num = (v: number): string => v.toLocaleString('en-US');
  const statOrNull = (p: string) => { try { return lstatSync(p); } catch { return null; } };

  auditGame(notes, num, statOrNull);
  auditShots(notes, num, statOrNull);
  return notes;
}

function auditGame(notes: string[], num: (v: number) => string, statOrNull: (p: string) => ReturnType<typeof lstatSync> | null): void {
  const root = join(dest, 'game');
  const rootStat = statOrNull(root);
  if (!rootStat || !rootStat.isDirectory()) { notes.push('game/ is missing or not a directory'); return; }

  let entries = 0;
  let bytes = 0;
  let indexBytes = -1;
  const visit = (rel: string): void => {
    let dirents;
    try { dirents = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true }); }
    catch { notes.push('game/ cannot be read'); return; }
    for (const d of dirents) {
      const relPath = rel === '' ? d.name : `${rel}/${d.name}`;
      entries += 1;
      if (Buffer.byteLength(relPath) > GAME_PATH_MAX_BYTES) {
        notes.push(`game/${relPath}: path over ${GAME_PATH_MAX_BYTES} bytes`);
      }
      if (d.isDirectory()) { visit(relPath); continue; }
      const st = statOrNull(join(root, relPath));
      if (!st || !st.isFile()) { notes.push(`game/${relPath}: not a plain file`); continue; }
      bytes += st.size;
      if (relPath === 'index.html') indexBytes = st.size;
    }
  };
  visit('');

  if (entries > 993) notes.push(`game/ holds ${num(entries)} entries, over the 993 cap`);
  if (bytes > 50331648) notes.push(`game/ totals ${num(bytes)} bytes, over the 50,331,648 cap`);
  if (indexBytes < 0) notes.push('game/index.html is missing');
  else if (indexBytes > INDEX_HTML_MAX_BYTES) notes.push(`game/index.html is ${num(indexBytes)} bytes, over its cap`);
}

function auditShots(notes: string[], num: (v: number) => string, statOrNull: (p: string) => ReturnType<typeof lstatSync> | null): void {
  const root = join(dest, 'screenshots');
  const rootStat = statOrNull(root);
  if (!rootStat || !rootStat.isDirectory()) { notes.push('screenshots/ is missing'); return; }

  let names: string[];
  try {
    names = readdirSync(root, { withFileTypes: true })
      .filter((d) => d.isFile() && !d.name.startsWith('.'))
      .map((d) => d.name)
      .sort();
  } catch { notes.push('screenshots/ cannot be read'); return; }

  const maxCount = Math.min(LIMITS.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxBytes = Math.min(LIMITS.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (names.length === 0) notes.push('screenshots/ holds no image');
  if (names.length > maxCount) notes.push(`screenshots/ holds ${names.length} files, over the ${maxCount} cap`);

  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) notes.push(`screenshots/${name}: bad file name`);
    const full = join(root, name);
    const st = statOrNull(full);
    if (!st) continue;
    if (st.size > maxBytes) notes.push(`screenshots/${name} is ${num(st.size)} bytes, over the ${num(maxBytes)} cap`);
    const head = readFileSync(full).subarray(0, 8);
    const looksPng = pngSignature.every((b, i) => head[i] === b);
    const looksJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!looksPng && !looksJpeg) notes.push(`screenshots/${name}: neither PNG nor JPEG`);
  }
}
