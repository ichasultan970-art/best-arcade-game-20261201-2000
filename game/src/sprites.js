import { ARENA, PALETTE, PLAYER_CONFIG, SCORING } from './constants.js';

function strokeShapeWithInk(ctx, fillStyle, inkWidth = 4.5, strokeStyle = PALETTE.ink) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (inkWidth > 0) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = inkWidth;
    ctx.stroke();
  }
  ctx.fillStyle = fillStyle;
  ctx.fill();
}

export function drawArenaBackdrop(ctx, state) {
  const grad = ctx.createRadialGradient(
    ARENA.centerX,
    ARENA.centerY,
    40,
    ARENA.centerX,
    ARENA.centerY,
    680
  );
  grad.addColorStop(0, PALETTE.bgCenter);
  grad.addColorStop(1, PALETTE.bgDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Subtle concentric tactical range rings
  ctx.save();
  ctx.strokeStyle = PALETTE.gridLine;
  ctx.lineWidth = 1.25;
  const radii = [120, 240, 360, 480];
  for (let i = 0; i < radii.length; i += 1) {
    ctx.beginPath();
    ctx.arc(ARENA.centerX, ARENA.centerY, radii[i], 0, Math.PI * 2);
    ctx.stroke();
  }

  // Orthogonal radar axes
  ctx.beginPath();
  ctx.moveTo(ARENA.playLeft, ARENA.centerY);
  ctx.lineTo(ARENA.playRight, ARENA.centerY);
  ctx.moveTo(ARENA.centerX, ARENA.playTop);
  ctx.lineTo(ARENA.centerX, ARENA.playBottom);
  ctx.stroke();

  // Subtle tick marks along axes
  ctx.strokeStyle = PALETTE.gridAccent;
  for (let x = ARENA.playLeft + 64; x < ARENA.playRight - 30; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.centerY - 5);
    ctx.lineTo(x, ARENA.centerY + 5);
    ctx.stroke();
  }
  for (let y = ARENA.playTop + 64; y < ARENA.playBottom - 30; y += 64) {
    ctx.beginPath();
    ctx.moveTo(ARENA.centerX - 5, y);
    ctx.lineTo(ARENA.centerX + 5, y);
    ctx.stroke();
  }

  // Chamfered cabinet bezel border around playfield
  const l = ARENA.playLeft;
  const r = ARENA.playRight;
  const t = ARENA.playTop;
  const b = ARENA.playBottom;
  const c = 16;

  ctx.beginPath();
  ctx.moveTo(l + c, t);
  ctx.lineTo(r - c, t);
  ctx.lineTo(r, t + c);
  ctx.lineTo(r, b - c);
  ctx.lineTo(r - c, b);
  ctx.lineTo(l + c, b);
  ctx.lineTo(l, b - c);
  ctx.lineTo(l, t + c);
  ctx.closePath();

  const threatGlow = state.multiplier >= 8 ? PALETTE.amber : PALETTE.bezelEdge;
  ctx.strokeStyle = threatGlow;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function drawOverdriveRing(ctx, ring, time) {
  const pulse = 1 + Math.sin(time * 7 + ring.id) * 0.08;
  const r = ring.radius * pulse;
  const fade = Math.min(1, ring.ttl / 1.5);

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(ring.x, ring.y);

  ctx.beginPath();
  ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([7, 7]);
  ctx.rotate(time * 2.2);
  ctx.arc(0, 0, r - 9, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.ivory;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '900 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RISK', 0, -6);
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText(`+${SCORING.ringBonusPoints}`, 0, 7);
  ctx.restore();
}

export function drawShard(ctx, shard, time) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(time * 4.5 + shard.id);
  const s = 7;

  ctx.beginPath();
  ctx.moveTo(0, -s * 1.25);
  ctx.lineTo(s * 0.85, 0);
  ctx.lineTo(0, s * 1.25);
  ctx.lineTo(-s * 0.85, 0);
  ctx.closePath();

  strokeShapeWithInk(ctx, PALETTE.gold, 3.5);

  ctx.beginPath();
  ctx.moveTo(0, -s * 0.55);
  ctx.lineTo(s * 0.35, 0);
  ctx.lineTo(0, s * 0.55);
  ctx.lineTo(-s * 0.35, 0);
  ctx.closePath();
  ctx.fillStyle = PALETTE.threatCore;
  ctx.fill();
  ctx.restore();
}

export function drawLaserBeam(ctx, beam, time) {
  const x2 = beam.x + Math.cos(beam.angle) * beam.length;
  const y2 = beam.y + Math.sin(beam.angle) * beam.length;
  const active = beam.elapsed >= beam.chargeDuration;

  ctx.save();
  ctx.lineCap = 'round';
  if (!active) {
    const progress = Math.min(1, beam.elapsed / beam.chargeDuration);
    const pulse = 0.45 + 0.55 * Math.sin(time * 28);
    ctx.beginPath();
    ctx.setLineDash([12, 10]);
    ctx.moveTo(beam.x, beam.y);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = progress > 0.72 ? PALETTE.threatCore : PALETTE.threatOrange;
    ctx.globalAlpha = 0.45 + progress * 0.5 * pulse;
    ctx.lineWidth = 2 + progress * 3.5;
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    const fireProg = Math.min(1, (beam.elapsed - beam.chargeDuration) / beam.fireDuration);
    const widthScale = Math.sin(fireProg * Math.PI);
    const w = Math.max(4, beam.width * (0.45 + 0.85 * widthScale));

    ctx.beginPath();
    ctx.moveTo(beam.x, beam.y);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = w + 7;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(beam.x, beam.y);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = PALETTE.threatRed;
    ctx.lineWidth = w + 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(beam.x, beam.y);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = PALETTE.threatCore;
    ctx.lineWidth = Math.max(2.5, w * 0.45);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEnemySprite(ctx, enemy, time) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  // Fair spawn portal ring before enemy becomes active
  if (enemy.spawnTimer > 0) {
    const t = enemy.spawnTimer / 0.55;
    ctx.beginPath();
    ctx.setLineDash([6, 6]);
    ctx.rotate(time * 5);
    ctx.arc(0, 0, enemy.radius + t * 22, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.threatOrange;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.85;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  const hitFlash = enemy.flashTimer > 0;
  const mainColor = hitFlash ? PALETTE.threatCore : PALETTE.threatRed;
  const trimColor = hitFlash ? PALETTE.gold : PALETTE.threatOrange;

  if (enemy.type === 'WARDEN_BOSS') {
    drawWardenBossBody(ctx, enemy, time, mainColor, trimColor);
    ctx.restore();
    return;
  }

  ctx.rotate(enemy.angle);
  const r = enemy.radius;

  if (enemy.type === 'DRIFTER') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.88, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.88, 0);
    ctx.closePath();
    strokeShapeWithInk(ctx, mainColor, 5);

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.threatCore;
    ctx.fill();
  } else if (enemy.type === 'LANCER') {
    // Twin rail-gun fork silhouette
    ctx.beginPath();
    ctx.moveTo(r * 1.15, -r * 0.5);
    ctx.lineTo(-r * 0.3, -r * 0.85);
    ctx.lineTo(-r * 1.0, 0);
    ctx.lineTo(-r * 0.3, r * 0.85);
    ctx.lineTo(r * 1.15, r * 0.5);
    ctx.lineTo(r * 0.25, r * 0.22);
    ctx.lineTo(r * 0.25, -r * 0.22);
    ctx.closePath();
    strokeShapeWithInk(ctx, mainColor, 5);

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = trimColor;
    ctx.fill();
  } else if (enemy.type === 'SPLITTER') {
    // Hexagon with clear amber fracture seams
    ctx.beginPath();
    for (let k = 0; k < 6; k += 1) {
      const a = (k * Math.PI) / 3;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (k === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    strokeShapeWithInk(ctx, mainColor, 5.5);

    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 3; k += 1) {
      const a = (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r * 0.85), Math.sin(a) * (r * 0.85));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.threatCore;
    ctx.fill();
  } else if (enemy.type === 'MINISHARD') {
    ctx.beginPath();
    ctx.moveTo(r * 1.2, 0);
    ctx.lineTo(-r * 0.8, -r * 0.72);
    ctx.lineTo(-r * 0.35, 0);
    ctx.lineTo(-r * 0.8, r * 0.72);
    ctx.closePath();
    strokeShapeWithInk(ctx, trimColor, 4);
  } else if (enemy.type === 'CHASER') {
    ctx.beginPath();
    ctx.moveTo(r * 1.25, 0);
    ctx.lineTo(-r * 0.85, -r * 0.9);
    ctx.lineTo(-r * 0.4, 0);
    ctx.lineTo(-r * 0.85, r * 0.9);
    ctx.closePath();
    strokeShapeWithInk(ctx, mainColor, 5);

    ctx.beginPath();
    ctx.moveTo(r * 0.55, 0);
    ctx.lineTo(-r * 0.2, -r * 0.3);
    ctx.lineTo(-r * 0.2, r * 0.3);
    ctx.closePath();
    ctx.fillStyle = PALETTE.threatCore;
    ctx.fill();
  } else {
    // SENTINEL spinning 4-blade turret
    ctx.beginPath();
    for (let k = 0; k < 8; k += 1) {
      const a = (k * Math.PI) / 4;
      const rad = k % 2 === 0 ? r * 1.08 : r * 0.56;
      const vx = Math.cos(a) * rad;
      const vy = Math.sin(a) * rad;
      if (k === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    strokeShapeWithInk(ctx, mainColor, 5);

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = trimColor;
    ctx.fill();
  }

  ctx.restore();
}

function drawWardenBossBody(ctx, boss, time, mainColor, trimColor) {
  const r = boss.radius;

  // Rotating solar corona blades
  ctx.save();
  ctx.rotate(boss.angle);
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(r * 0.65, -13);
    ctx.lineTo(r * 1.38, 0);
    ctx.lineTo(r * 0.65, 13);
    ctx.closePath();
    strokeShapeWithInk(ctx, trimColor, 5);
    ctx.restore();
  }
  ctx.restore();

  // 4 orbiting energy shield petals
  ctx.save();
  ctx.rotate(-boss.angle * 1.35);
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.arc(0, 0, r + 15, -0.28, 0.28);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r + 15, -0.26, 0.26);
    ctx.strokeStyle = PALETTE.threatOrange;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Heavy outer armor ring
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
  strokeShapeWithInk(ctx, mainColor, 6);

  // Dark inner iris + glowing eclipse core
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.ink;
  ctx.fill();

  const corePulse = 0.88 + Math.sin(time * 9) * 0.12;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42 * corePulse, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.threatCore;
  ctx.fill();

  // Boss circular HP arc around unit
  const hpFrac = Math.max(0, boss.hp / boss.maxHp);
  ctx.beginPath();
  ctx.arc(0, 0, r + 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpFrac);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  ctx.stroke();
}

export function drawProjectile(ctx, proj) {
  ctx.save();
  ctx.translate(proj.x, proj.y);
  ctx.rotate(proj.angle);

  if (proj.owner === 'player') {
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-7, -3.8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 3.8);
    ctx.closePath();
    strokeShapeWithInk(ctx, PALETTE.playerCyan, 3);

    ctx.beginPath();
    ctx.arc(2, 0, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.playerCore;
    ctx.fill();
  } else {
    // Unmistakable high-contrast dark-rimmed red threat orb with hot white core
    const r = proj.radius;
    ctx.beginPath();
    ctx.arc(0, 0, r + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.threatRed;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.threatCore;
    ctx.fill();
  }

  ctx.restore();
}

export function drawGrazeTethers(ctx, state) {
  const tethers = state.effects.tethers;
  if (!tethers || tethers.length === 0) return;

  ctx.save();
  for (let i = 0; i < tethers.length; i += 1) {
    const t = tethers[i];
    const mx = (t.x1 + t.x2) * 0.5 + (i % 2 === 0 ? 7 : -7);
    const my = (t.y1 + t.y2) * 0.5 + (i % 2 === 0 ? -7 : 7);

    ctx.beginPath();
    ctx.moveTo(t.x1, t.y1);
    ctx.quadraticCurveTo(mx, my, t.x2, t.y2);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(t.x1, t.y1);
    ctx.quadraticCurveTo(mx, my, t.x2, t.y2);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawNearestThreatCompass(ctx, state) {
  const threat = state.nearestThreat;
  if (!threat || threat.dist > 560) return;
  const p = state.player;
  const orbit = PLAYER_CONFIG.grazeRadius + 10;
  const cx = p.x + Math.cos(threat.angle) * orbit;
  const cy = p.y + Math.sin(threat.angle) * orbit;
  const urgent = threat.dist < 175;
  const color = urgent ? PALETTE.threatRed : PALETTE.amber;

  ctx.save();
  // Faint sightline toward imminent nearest threat so eye catches closest danger first
  if (threat.dist < 260) {
    ctx.beginPath();
    ctx.setLineDash([4, 6]);
    ctx.moveTo(p.x + Math.cos(threat.angle) * orbit, p.y + Math.sin(threat.angle) * orbit);
    ctx.lineTo(threat.x, threat.y);
    ctx.strokeStyle = urgent ? 'rgba(255, 43, 85, 0.42)' : 'rgba(255, 158, 27, 0.32)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Threat-facing arc on graze halo
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_CONFIG.grazeRadius + 2, threat.angle - 0.38, threat.angle + 0.38);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  ctx.translate(cx, cy);
  ctx.rotate(threat.angle);
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-6, -6.5);
  ctx.lineTo(-2.5, 0);
  ctx.lineTo(-6, 6.5);
  ctx.closePath();
  strokeShapeWithInk(ctx, color, 3.5);
  ctx.restore();
}

export function drawPlayerShip(ctx, player, state) {
  const blinking = player.invulnTimer > 0 && player.dashTimer <= 0 && Math.floor(state.elapsed * 20) % 2 === 0;
  const dashReady = player.dashCooldown <= 0;

  ctx.save();
  ctx.translate(player.x, player.y);

  // Visible dashed Graze Halo showing exact risk-reward perimeter
  ctx.beginPath();
  ctx.setLineDash([7, 7]);
  ctx.arc(0, 0, player.grazeRadius, state.elapsed * 1.4, state.elapsed * 1.4 + Math.PI * 2);
  ctx.strokeStyle =
    player.grazeFlash > 0 || state.effects.tethers.length > 0
      ? PALETTE.gold
      : dashReady
        ? 'rgba(24, 242, 214, 0.38)'
        : 'rgba(157, 176, 206, 0.24)';
  ctx.lineWidth = player.grazeFlash > 0 ? 2.8 : 1.8;
  ctx.stroke();
  ctx.setLineDash([]);

  if (!blinking) {
    ctx.rotate(player.aimAngle);

    // Ion thruster glow at stern when moving or dashing
    const speedMag = Math.hypot(player.vx, player.vy);
    if (speedMag > 40 || player.dashTimer > 0) {
      const plumeLen = player.dashTimer > 0 ? 26 : 11 + Math.sin(state.elapsed * 40) * 3;
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - plumeLen, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fillStyle = player.dashTimer > 0 ? PALETTE.gold : PALETTE.playerBlade;
      ctx.fill();
    }

    // Shear Blade crescent aura when dashing
    if (player.dashTimer > 0) {
      ctx.beginPath();
      ctx.arc(4, 0, 29, -1.25, 1.25);
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // Main Aegis Striker chevron hull
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-6, -4);
    ctx.lineTo(-15, 0);
    ctx.lineTo(-6, 4);
    ctx.lineTo(-12, 13);
    ctx.closePath();
    strokeShapeWithInk(ctx, player.dashTimer > 0 ? PALETTE.gold : PALETTE.playerCyan, 5);

    // Ivory dorsal canopy
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fillStyle = PALETTE.ivory;
    ctx.fill();

    // Shear Blade prow highlight when dash is ready
    if (dashReady && player.dashTimer <= 0) {
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(4, -8);
      ctx.moveTo(20, 0);
      ctx.lineTo(4, 8);
      ctx.strokeStyle = PALETTE.playerBlade;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Muzzle flash
    if (player.muzzleFlash > 0) {
      ctx.beginPath();
      ctx.arc(22, 0, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.playerCore;
      ctx.fill();
    }
  }

  // Invulnerability ring
  if (player.invulnTimer > 0 && player.dashTimer <= 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.playerCore;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  ctx.restore();
}

export function drawEffects(ctx, effects) {
  ctx.save();

  for (let i = 0; i < effects.afterimages.length; i += 1) {
    const a = effects.afterimages[i];
    const alpha = Math.max(0, a.life / a.maxLife) * 0.58;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(-12, -12);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fillStyle = a.color;
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < effects.rings.length; i += 1) {
    const r = effects.rings[i];
    const alpha = Math.max(0, r.life / r.maxLife);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1.5, r.lineWidth * alpha);
    ctx.stroke();
  }

  for (let i = 0; i < effects.particles.length; i += 1) {
    const p = effects.particles[i];
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
  }

  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < effects.popups.length; i += 1) {
    const pop = effects.popups[i];
    const lifeRatio = Math.max(0, pop.life / pop.maxLife);
    const alpha = lifeRatio > 0.35 ? 1 : lifeRatio / 0.35;
    ctx.save();
    ctx.globalAlpha = alpha;
    const fontSize = Math.round(15 * pop.scale);
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  ctx.restore();
}

export function drawAimReticle(ctx, aimX, aimY, dashReady) {
  ctx.save();
  ctx.translate(aimX, aimY);
  const color = dashReady ? PALETTE.playerCyan : PALETTE.amber;

  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  const ticks = 4;
  for (let i = 0; i < ticks; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
    ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}
