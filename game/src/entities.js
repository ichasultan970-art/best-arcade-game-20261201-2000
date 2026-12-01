import { PLAYER_CONFIG } from './constants.js';

export const ENEMY_ARCHETYPES = {
  DRIFTER: {
    key: 'DRIFTER',
    label: 'Drifter Prism',
    hp: 2,
    radius: 17,
    speed: 128,
    score: 140,
    fireRate: 2.3,
  },
  LANCER: {
    key: 'LANCER',
    label: 'Rail Lancer',
    hp: 3,
    radius: 19,
    speed: 78,
    score: 270,
    lockDuration: 1.15,
    fireDuration: 0.34,
    cooldown: 2.55,
  },
  SPLITTER: {
    key: 'SPLITTER',
    label: 'Prism Splitter',
    hp: 4,
    radius: 24,
    speed: 96,
    score: 340,
    fireRate: 2.6,
  },
  MINISHARD: {
    key: 'MINISHARD',
    label: 'Splitter Shard',
    hp: 1,
    radius: 11,
    speed: 235,
    score: 120,
    fireRate: 0,
  },
  CHASER: {
    key: 'CHASER',
    label: 'Dart Chaser',
    hp: 2,
    radius: 15,
    speed: 225,
    score: 210,
    fireRate: 0,
  },
  SENTINEL: {
    key: 'SENTINEL',
    label: 'Sentinel Orb',
    hp: 3,
    radius: 19,
    speed: 82,
    score: 250,
    fireRate: 1.85,
  },
  WARDEN_BOSS: {
    key: 'WARDEN_BOSS',
    label: 'Apex Solar Warden',
    hp: 36,
    radius: 46,
    speed: 70,
    score: 2600,
    fireRate: 1.25,
  },
};

let nextEntityId = 1;

export function resetEntityIds() {
  nextEntityId = 1;
}

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    aimAngle: -Math.PI / 2,
    radius: PLAYER_CONFIG.radius,
    grazeRadius: PLAYER_CONFIG.grazeRadius,
    fireCooldown: 0,
    dashCooldown: 0,
    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
    invulnTimer: 0,
    grazeFlash: 0,
    muzzleFlash: 0,
  };
}

export function createEnemy(typeKey, x, y, options = {}) {
  const spec = ENEMY_ARCHETYPES[typeKey] ?? ENEMY_ARCHETYPES.DRIFTER;
  const hp = options.hp ?? spec.hp;
  return {
    id: nextEntityId++,
    type: spec.key,
    label: options.label ?? spec.label,
    x,
    y,
    vx: options.vx ?? 0,
    vy: options.vy ?? 0,
    angle: options.angle ?? 0,
    spin: options.spin ?? 0,
    radius: spec.radius,
    hp,
    maxHp: hp,
    scoreValue: spec.score,
    spawnTimer: options.spawnTimer ?? 0.55,
    fireTimer: options.fireTimer ?? 0.9,
    phaseTimer: options.phaseTimer ?? 0,
    flashTimer: 0,
    grazeCooldown: 0,
    petals: spec.key === 'WARDEN_BOSS' ? [true, true, true, true] : null,
    spokeTimer: spec.key === 'WARDEN_BOSS' ? 2.1 : 0,
  };
}

export function createProjectile(owner, x, y, vx, vy, options = {}) {
  return {
    id: nextEntityId++,
    owner,
    x,
    y,
    vx,
    vy,
    angle: Math.atan2(vy, vx),
    radius: options.radius ?? (owner === 'player' ? 5 : 6),
    damage: options.damage ?? 1,
    life: options.life ?? 3.8,
    sourceName: options.sourceName ?? 'Threat Bolt',
    kind: options.kind ?? (owner === 'player' ? 'solar' : 'orb'),
    grazeCooldown: 0,
  };
}

export function createLaserBeam(ownerId, x, y, angle, sourceName, options = {}) {
  return {
    id: nextEntityId++,
    ownerId,
    x,
    y,
    angle,
    sourceName,
    chargeDuration: options.chargeDuration ?? 1.15,
    fireDuration: options.fireDuration ?? 0.34,
    elapsed: 0,
    width: options.width ?? 14,
    length: options.length ?? 1450,
    grazeCooldown: 0,
    firedAudio: false,
  };
}

export function createShard(x, y, vx, vy, value) {
  return {
    id: nextEntityId++,
    x,
    y,
    vx,
    vy,
    value,
    life: 9.5,
    age: 0,
  };
}

export function createOverdriveRing(x, y, radius = 34, ttl = 8.5) {
  return {
    id: nextEntityId++,
    x,
    y,
    radius,
    ttl,
    maxTtl: ttl,
    pulse: 0,
  };
}
