// EMBER BANNER entrypoint — Node 22, standard library only.
//
// The playable game is the static site in game/. This program is the
// hand-in step: it stages game/ plus screenshots/ into the output
// folder and asks the vendored make.fun library to describe them in
// dossier.json.
//
// Locally, point MAKEFUN_OUTPUT_DIR at a scratch folder:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// One hard rule shapes the code below: in the grader the output folder
// is a mounted volume, so deleting the folder itself fails with EBUSY
// and sinks the entry. Only its children are ever removed, one by one,
// before the fresh files are copied in.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
for (const childName of readdirSync(outputDir)) {
  rmSync(join(outputDir, childName), { recursive: true, force: true });
}

cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
const shotsSource = join(repoRoot, 'screenshots');
if (existsSync(shotsSource)) {
  cpSync(shotsSource, join(outputDir, 'screenshots'), { recursive: true });
}

// The caps mirror the scorer's: the text budget shapes dossier.json,
// the rest refuse locally what the scorer would refuse anyway (a fifth
// screenshot, one over 256 KiB, an oversized game/ tree).
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossierText = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossierText);
  console.log('EMBER BANNER: output staged with dossier.json');
} catch (problem) {
  if (!(problem instanceof DossierError)) throw problem;
  console.error(`EMBER BANNER: dossier refused: ${problem.message}`);
  process.exitCode = 1;
}
