// main.ts — entry program for The Tidebound Lighthouse, a make.fun
// escape-room bounty entry. Node 22, standard library only.
//
// What it does, and nothing else: copy this repository's game/ and
// screenshots/ into the output directory (/output in the grader,
// MAKEFUN_OUTPUT_DIR when run locally), then write dossier.json there
// with the vendored make.fun library so the judge reads exactly the
// game and screenshots that were handed in. It is deterministic: two
// runs over the same repository write byte-identical output, because
// it copies files verbatim and the dossier builder is a pure function
// of those files. No network, no clock, no randomness.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces, mirrored so a local run refuses the
// same entries the gate would: dossier text capped at 160 KiB, at most
// four screenshots of 256 KiB each, game/ within 993 entries / 48 MiB,
// and no game path longer than 1000 UTF-8 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyInto(sourceDir: string, targetDir: string): void {
  if (!existsSync(sourceDir)) {
    throw new Error(`main.ts: ${sourceDir} is missing — the entry is incomplete`);
  }
  mkdirSync(targetDir, { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true });
}

function handIn(): void {
  mkdirSync(out, { recursive: true });
  copyInto(join(here, 'game'), join(out, 'game'));
  copyInto(join(here, 'screenshots'), join(out, 'screenshots'));
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(
    `main.ts: handed in game/ + screenshots/ and wrote dossier.json ` +
    `(${Buffer.byteLength(dossier)} bytes) to ${out}`,
  );
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: the dossier builder refused this entry: ${err.message}`);
    console.error('main.ts: check screenshot count/size and game/ file caps, then re-run locally.');
  } else {
    console.error(`main.ts: hand-in failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exitCode = 1;
}
