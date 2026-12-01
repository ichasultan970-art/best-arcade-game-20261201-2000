import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageDeliverables(srcRoot: string, destRoot: string): void {
  mkdirSync(destRoot, { recursive: true });
  const srcGame = join(srcRoot, 'game');
  const destGame = join(destRoot, 'game');
  cpSync(srcGame, destGame, { recursive: true });

  const srcShots = join(srcRoot, 'screenshots');
  const destShots = join(destRoot, 'screenshots');
  mkdirSync(destShots, { recursive: true });
  if (existsSync(srcShots)) {
    cpSync(srcShots, destShots, { recursive: true });
  }
}

function handIn(): void {
  stageDeliverables(ROOT_DIR, OUTPUT_DIR);
  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, SCORER_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: buildDossier rejected entry (${err.limit ?? 'rule'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handIn();
