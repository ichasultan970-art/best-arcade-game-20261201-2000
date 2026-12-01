import { PALETTE } from './constants.js';

export function createEffectsState() {
  return {
    particles: [],
    rings: [],
    popups: [],
    afterimages: [],
    tethers: [],
    shakeAmount: 0,
    shakeX: 0,
    shakeY: 0,
  };
}

export function addScreenShake(effects, amount) {
  effects.shakeAmount = Math.min(18, Math.max(effects.shakeAmount, amount));
}

export function spawnExplosion(effects, x, y, color, count = 14, speedScale = 1, rng = null) {
  for (let i = 0; i < count; i += 1) {
    const randA = rng ? rng.next() : Math.random();
    const randB = rng ? rng.next() : Math.random();
    const angle = (i / count) * Math.PI * 2 + (randA - 0.5) * 0.5;
    const speed = (95 + randB * 240) * speedScale;
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.28 + randA * 0.28,
      maxLife: 0.56,
      size: 2.2 + randB * 3.4,
      color,
    });
  }
}

export function spawnGrazeSpark(effects, x, y, tx, ty, rng = null) {
  const midX = (x + tx) * 0.5;
  const midY = (y + ty) * 0.5;
  for (let i = 0; i < 2; i += 1) {
    const randA = rng ? rng.next() : Math.random();
    const randB = rng ? rng.next() : Math.random();
    const angle = randA * Math.PI * 2;
    const speed = 75 + randB * 110;
    effects.particles.push({
      x: midX,
      y: midY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.24,
      maxLife: 0.24,
      size: 2.4,
      color: PALETTE.grazeSpark,
    });
  }
}

export function spawnParryRing(effects, x, y, maxRadius = 96, color = PALETTE.gold) {
  effects.rings.push({
    x,
    y,
    radius: 14,
    maxRadius,
    life: 0.34,
    maxLife: 0.34,
    color,
    lineWidth: 5,
  });
}

export function spawnHitWave(effects, x, y, color = PALETTE.threatRed, maxRadius = 180) {
  effects.rings.push({
    x,
    y,
    radius: 12,
    maxRadius,
    life: 0.42,
    maxLife: 0.42,
    color,
    lineWidth: 6,
  });
}

export function spawnDashAfterimage(effects, x, y, angle, chain = 0) {
  effects.afterimages.push({
    x,
    y,
    angle,
    life: 0.24,
    maxLife: 0.24,
    color: chain > 0 ? PALETTE.gold : PALETTE.playerCyan,
  });
}

export function spawnScorePopup(effects, x, y, text, color = PALETTE.gold, scale = 1, meta = {}) {
  let spawnY = y;
  for (let i = 0; i < effects.popups.length; i += 1) {
    const existing = effects.popups[i];
    if (Math.abs(existing.x - x) < 145 && Math.abs(existing.y - spawnY) < 28) {
      spawnY = existing.y - 28;
    }
  }
  effects.popups.push({
    x,
    y: spawnY,
    vy: -44,
    text,
    color,
    scale,
    life: 0.92,
    maxLife: 0.92,
    kind: meta.kind || 'score',
    count: meta.count || 1,
    gained: meta.gained || 0,
  });
}

export function updateEffects(effects, dt, rng) {
  if (effects.shakeAmount > 0.1) {
    const r1 = rng ? rng.next() * 2 - 1 : Math.random() * 2 - 1;
    const r2 = rng ? rng.next() * 2 - 1 : Math.random() * 2 - 1;
    effects.shakeX = r1 * effects.shakeAmount;
    effects.shakeY = r2 * effects.shakeAmount;
    effects.shakeAmount *= Math.pow(0.04, dt);
  } else {
    effects.shakeAmount = 0;
    effects.shakeX = 0;
    effects.shakeY = 0;
  }

  for (let i = effects.particles.length - 1; i >= 0; i -= 1) {
    const p = effects.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.08, dt);
    p.vy *= Math.pow(0.08, dt);
    p.life -= dt;
    if (p.life <= 0) effects.particles.splice(i, 1);
  }

  for (let i = effects.rings.length - 1; i >= 0; i -= 1) {
    const r = effects.rings[i];
    r.life -= dt;
    const t = 1 - Math.max(0, r.life / r.maxLife);
    r.radius = 12 + (r.maxRadius - 12) * (1 - Math.pow(1 - t, 3));
    if (r.life <= 0) effects.rings.splice(i, 1);
  }

  for (let i = effects.afterimages.length - 1; i >= 0; i -= 1) {
    const a = effects.afterimages[i];
    a.life -= dt;
    if (a.life <= 0) effects.afterimages.splice(i, 1);
  }

  for (let i = effects.popups.length - 1; i >= 0; i -= 1) {
    const pop = effects.popups[i];
    pop.y += pop.vy * dt;
    pop.vy *= Math.pow(0.25, dt);
    pop.life -= dt;
    if (pop.life <= 0) effects.popups.splice(i, 1);
  }
}
