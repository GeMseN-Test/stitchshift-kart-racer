// main.ts — hand-in program for STITCHSHIFT, the stitched kart racer.
// Copies the playable game and its screenshots into the output directory and
// writes dossier.json with the kit's buildDossier library, so the judge sees
// exactly the files in this repository.
import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ in repository`);
  cpSync(from, to, { recursive: true });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(outputDir, { text_max_bytes: 163840 });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const shots = ['1-drift.jpg', '2-grid.jpg', '3-needle.jpg', '4-finish.jpg']
    .filter((name) => existsSync(join(outputDir, 'screenshots', name)));
  console.log(`STITCHSHIFT handed in: game + ${shots.length} screenshots + dossier (${dossier.length} bytes) -> ${outputDir}`);
}

main();
