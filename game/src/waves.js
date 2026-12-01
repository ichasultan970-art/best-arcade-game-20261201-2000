import { ARENA, SCORING } from './constants.js';
import { createEnemy, createOverdriveRing } from './entities.js';

export const WAVE_TITLES = [
  'FIRST SPARK',
  'LANCE LOCK',
  'SHARD SPLIT',
  'EMBER HUNT',
  'APEX FORGE',
  'SOLAR STORM',
  'CRIMSON ECLIPSE',
  'SINGULARITY',
];

export function getWaveTitle(wave) {
  if (wave <= WAVE_TITLES.length) {
    return WAVE_TITLES[wave - 1];
  }
  return `OVERDRIVE ${wave}`;
}

function pickSpawnSpot(rng, playerX, playerY, minPlayerDist = 200) {
  const pad = 56;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const edge = rng.int(0, 3);
    let x = ARENA.centerX;
    let y = ARENA.centerY;
    if (edge === 0) {
      x = rng.range(ARENA.playLeft + pad, ARENA.playRight - pad);
      y = rng.range(ARENA.playTop + pad, ARENA.playTop + 145);
    } else if (edge === 1) {
      x = rng.range(ARENA.playRight - 165, ARENA.playRight - pad);
      y = rng.range(ARENA.playTop + pad, ARENA.playBottom - pad);
    } else if (edge === 2) {
      x = rng.range(ARENA.playLeft + pad, ARENA.playRight - pad);
      y = rng.range(ARENA.playBottom - 145, ARENA.playBottom - pad);
    } else {
      x = rng.range(ARENA.playLeft + pad, ARENA.playLeft + 165);
      y = rng.range(ARENA.playTop + pad, ARENA.playBottom - pad);
    }
    const dx = x - playerX;
    const dy = y - playerY;
    if (dx * dx + dy * dy >= minPlayerDist * minPlayerDist) {
      return { x, y };
    }
  }
  return {
    x: playerX < ARENA.centerX ? ARENA.playRight - 90 : ARENA.playLeft + 90,
    y: playerY < ARENA.centerY ? ARENA.playBottom - 90 : ARENA.playTop + 90,
  };
}

function queueUnit(queue, delay, type, x, y, options = {}) {
  queue.push({ delay, type, x, y, options });
}

export function buildWavePlan(wave, state, rng) {
  const px = state.player.x;
  const py = state.player.y;
  const queue = [];
  const rings = [];

  if (wave % 5 === 0) {
    const tier = Math.floor(wave / 5);
    const bossHp = 34 + (tier - 1) * 14;
    queueUnit(queue, 0.05, 'WARDEN_BOSS', ARENA.centerX, ARENA.playTop + 132, {
      hp: bossHp,
      spawnTimer: 0.75,
    });
    const escorts = 2 + Math.min(3, tier);
    for (let i = 0; i < escorts; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 210);
      queueUnit(queue, 1.3 + i * 0.9, i % 2 === 0 ? 'LANCER' : 'SENTINEL', spot.x, spot.y, {});
    }
    rings.push(createOverdriveRing(ARENA.centerX - 240, ARENA.centerY + 70, 36, 10));
    rings.push(createOverdriveRing(ARENA.centerX + 240, ARENA.centerY + 70, 36, 10));
    return { queue, rings };
  }

  if (wave === 1) {
    for (let i = 0; i < 4; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 200);
      queueUnit(queue, i * 0.28, 'DRIFTER', spot.x, spot.y);
    }
    for (let i = 0; i < 2; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 220);
      queueUnit(queue, 1.8 + i * 0.45, 'SENTINEL', spot.x, spot.y);
    }
    for (let i = 0; i < 3; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 200);
      queueUnit(queue, 2.5 + i * 0.3, 'DRIFTER', spot.x, spot.y);
    }
    return { queue, rings };
  }

  if (wave === 2) {
    for (let i = 0; i < 2; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 230);
      queueUnit(queue, 0.1 + i * 0.35, 'LANCER', spot.x, spot.y);
    }
    for (let i = 0; i < 4; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 195);
      queueUnit(queue, 0.4 + i * 0.3, 'DRIFTER', spot.x, spot.y);
    }
    for (let i = 0; i < 2; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 225);
      queueUnit(queue, 2.1 + i * 0.4, 'SENTINEL', spot.x, spot.y);
    }
    const extraLancer = pickSpawnSpot(rng, px, py, 235);
    queueUnit(queue, 2.9, 'LANCER', extraLancer.x, extraLancer.y);
    rings.push(createOverdriveRing(ARENA.centerX + rng.range(-160, 160), ARENA.centerY + rng.range(-90, 90), 34, 9));
    return { queue, rings };
  }

  if (wave === 3) {
    for (let i = 0; i < 3; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 220);
      queueUnit(queue, 0.1 + i * 0.3, 'SPLITTER', spot.x, spot.y);
    }
    for (let i = 0; i < 2; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 240);
      queueUnit(queue, 0.6 + i * 0.4, 'LANCER', spot.x, spot.y);
    }
    for (let i = 0; i < 4; i += 1) {
      const spot = pickSpawnSpot(rng, px, py, 200);
      queueUnit(queue, 1.8 + i * 0.25, i % 2 === 0 ? 'DRIFTER' : 'SENTINEL', spot.x, spot.y);
    }
    const fourthSplitter = pickSpawnSpot(rng, px, py, 220);
    queueUnit(queue, 2.8, 'SPLITTER', fourthSplitter.x, fourthSplitter.y);
    rings.push(createOverdriveRing(ARENA.centerX + rng.range(-190, 190), ARENA.centerY + rng.range(-100, 100), 34, 9));
    return { queue, rings };
  }

  // Wave 4 and waves 6+
  const totalCount = 9 + Math.min(11, Math.floor(wave * 1.4));
  const pool =
    wave === 4
      ? ['CHASER', 'SPLITTER', 'LANCER', 'SENTINEL', 'CHASER', 'DRIFTER']
      : ['CHASER', 'SPLITTER', 'LANCER', 'SENTINEL', 'DRIFTER'];

  for (let i = 0; i < totalCount; i += 1) {
    const type = pool[(i + wave) % pool.length];
    const spot = pickSpawnSpot(rng, px, py, 210);
    const delay = Math.floor(i / 4) * 1.35 + (i % 4) * 0.26;
    queueUnit(queue, delay, type, spot.x, spot.y);
  }
  const ringCount = wave >= 6 ? 2 : 1;
  for (let r = 0; r < ringCount; r += 1) {
    rings.push(
      createOverdriveRing(
        rng.range(ARENA.playLeft + 180, ARENA.playRight - 180),
        rng.range(ARENA.playTop + 130, ARENA.playBottom - 130),
        34,
        9.5
      )
    );
  }
  return { queue, rings };
}

export function startWave(state, wave, rng, audio) {
  state.wave = wave;
  state.waveTitle = getWaveTitle(wave);
  state.waveBannerTimer = 1.65;
  state.waveClock = 0;
  state.lasers.length = 0;

  const { queue, rings } = buildWavePlan(wave, state, rng);
  queue.sort((a, b) => a.delay - b.delay);
  state.spawnQueue = queue;
  state.waveTotalEnemies = queue.length;
  state.waveClearedEnemies = 0;

  for (let i = 0; i < rings.length; i += 1) {
    state.rings.push(rings[i]);
  }
  if (audio) audio.playWaveStart(wave);
}

export function stepWaveDirector(state, dt, rng, audio) {
  state.waveClock += dt;
  if (state.waveBannerTimer > 0) {
    state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
  }

  while (state.spawnQueue.length > 0 && state.spawnQueue[0].delay <= state.waveClock) {
    const item = state.spawnQueue.shift();
    const enemy = createEnemy(item.type, item.x, item.y, item.options);
    state.enemies.push(enemy);
  }

  if (state.spawnQueue.length === 0 && state.enemies.length === 0) {
    const waveClearBonus = Math.round((250 + state.wave * 100) * Math.max(1, state.multiplier * 0.5));
    state.score += waveClearBonus;
    state.highScore = Math.max(state.highScore, state.score);
    state.waveTransitionTimer += dt;
    if (state.waveTransitionTimer >= 0.45) {
      state.waveTransitionTimer = 0;
      startWave(state, state.wave + 1, rng, audio);
    }
  } else {
    state.waveTransitionTimer = 0;
  }

  // Keep high-score persisted during wave progress
  if (state.score > state.highScore) {
    state.highScore = state.score;
  }
  if (state.multiplier > state.maxMultiplier) {
    state.maxMultiplier = Math.min(SCORING.maxMultiplier, state.multiplier);
  }
}
