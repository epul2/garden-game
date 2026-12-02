// Sprout & Seasons — the entrypoint (Node 22, standard library only).
// It hands the game in: copy game/ and screenshots/ from beside this file to
// /output and write /output/dossier.json with the vendored make.fun library.
// The game itself is plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library and no network request).
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for a game entry: at most 4 screenshots of 256 KiB
// each, game/ at most 993 files and 48 MiB, paths at most 1000 bytes, and
// the dossier text capped at 160 KiB. Anything over a cap refuses the entry,
// so a local run is where you read that before you submit.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const dossierBytes = statSync(join(out, 'dossier.json')).size;
  console.log(`Sprout & Seasons handed in: ${out}/dossier.json written (${dossierBytes} bytes).`);
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; its message names the file and
    // the cap it is over. Fix that, then run again.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
