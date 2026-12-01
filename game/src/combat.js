import { ARENA, PALETTE, PLAYER_CONFIG, SCORING, SCREEN_STATE } from './constants.js';
import { createEnemy, createLaserBeam, createProjectile, createShard } from './entities.js';
import {
  addScreenShake,
  spawnDashAfterimage,
  spawnExplosion,
  spawnGrazeSpark,
  spawnHitWave,
  spawnParryRing,
  spawnScorePopup,
} from './particles.js';

export function distancePointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) {
    return { dist: Math.hypot(px - x1, py - y1), cx: x1, cy: y1 };
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const cx = x1 + dx * t;
  const cy = y1 + dy * t;
  return { dist: Math.hypot(px - cx, py - cy), cx, cy };
}

function awardPoints(state, basePoints, x, y, label, color = PALETTE.gold, scale = 1) {
  const mult = Math.max(1, Math.round(state.multiplier * 10) / 10);
  const gained = Math.round(basePoints * mult);
  state.score += gained;
  if (state.score > state.highScore) {
    state.highScore = state.score;
  }
  if (label !== null && label !== undefined) {
    const formatted = gained.toLocaleString('en-US');
    const text = label ? `${label} +${formatted}` : `+${formatted}`;
    spawnScorePopup(state.effects, x, y, text, color, scale);
  }
  return gained;
}

function boostMultiplier(state, gain) {
  state.multiplier = Math.min(SCORING.maxMultiplier, state.multiplier + gain);
  state.multiplierHoldTimer = SCORING.multiplierDecayDelay;
  if (state.multiplier > state.maxMultiplier) {
    state.maxMultiplier = state.multiplier;
  }
}

function clampPlayerToArena(player) {
  const r = player.radius;
  if (player.x < ARENA.playLeft + r) {
    player.x = ARENA.playLeft + r;
    if (player.vx < 0) player.vx = 0;
  } else if (player.x > ARENA.playRight - r) {
    player.x = ARENA.playRight - r;
    if (player.vx > 0) player.vx = 0;
  }
  if (player.y < ARENA.playTop + r) {
    player.y = ARENA.playTop + r;
    if (player.vy < 0) player.vy = 0;
  } else if (player.y > ARENA.playBottom - r) {
    player.y = ARENA.playBottom - r;
    if (player.vy > 0) player.vy = 0;
  }
}

function parryBulletsInRadius(state, x, y, radius, audio, rng) {
  let parried = 0;
  for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
    const p = state.projectiles[i];
    if (p.owner !== 'enemy') continue;
    const dist = Math.hypot(p.x - x, p.y - y);
    if (dist <= radius + p.radius) {
      state.projectiles.splice(i, 1);
      parried += 1;
      state.parryCount += 1;
      const sx = p.x;
      const sy = p.y;
      const randA = rng ? rng.angle() : Math.random() * Math.PI * 2;
      state.shards.push(
        createShard(sx, sy, Math.cos(randA) * 90, Math.sin(randA) * 90, SCORING.shardBasePoints)
      );
      spawnExplosion(state.effects, sx, sy, PALETTE.gold, 8, 0.85, rng);
    }
  }
  if (parried > 0) {
    boostMultiplier(state, Math.min(2.6, parried * SCORING.parryMultGain));
    const gained = awardPoints(state, parried * SCORING.parryBasePoints, x, y - 34, null);
    // Coalesce burst parries within the same Shear Dash into one crisp popup
    const recentParry = state.effects.popups.find(
      (pop) => pop.kind === 'parry' && pop.life > pop.maxLife * 0.65
    );
    if (recentParry) {
      recentParry.count += parried;
      recentParry.gained += gained;
      recentParry.text = `PARRY ×${recentParry.count}! +${recentParry.gained.toLocaleString('en-US')}`;
      recentParry.life = recentParry.maxLife;
      recentParry.x = x;
      recentParry.y = Math.min(recentParry.y, y - 42);
    } else {
      spawnScorePopup(
        state.effects,
        x,
        y - 42,
        parried > 1 ? `PARRY ×${parried}! +${gained.toLocaleString('en-US')}` : `PARRY! +${gained.toLocaleString('en-US')}`,
        PALETTE.gold,
        1.18,
        { kind: 'parry', count: parried, gained }
      );
    }
    spawnParryRing(state.effects, x, y, 108 + parried * 10, PALETTE.gold);
    addScreenShake(state.effects, Math.min(10, 4 + parried * 1.5));
    if (audio) audio.playParry(state.chainCount + parried);
  }
  return parried;
}

function executeShearDash(state, aimAngle, audio, rng) {
  const p = state.player;
  p.dashTimer = PLAYER_CONFIG.dashDuration;
  p.dashCooldown = PLAYER_CONFIG.dashCooldown;
  p.invulnTimer = Math.max(p.invulnTimer, PLAYER_CONFIG.dashDuration + 0.06);
  p.dashVx = Math.cos(aimAngle) * PLAYER_CONFIG.dashSpeed;
  p.dashVy = Math.sin(aimAngle) * PLAYER_CONFIG.dashSpeed;
  state.dashHitIds.clear();
  spawnParryRing(state.effects, p.x, p.y, 70, PALETTE.playerCyan);
  spawnExplosion(state.effects, p.x, p.y, PALETTE.playerCyan, 10, 0.9, rng);
  addScreenShake(state.effects, 4.5);
  if (audio) audio.playShearDash();
  parryBulletsInRadius(state, p.x, p.y, PLAYER_CONFIG.parryRadius, audio, rng);
}

function destroyEnemy(state, index, killedByDash, audio, rng) {
  const enemy = state.enemies[index];
  state.enemies.splice(index, 1);
  state.kills += 1;
  state.waveClearedEnemies += 1;

  const distToPlayer = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
  const closeCall = distToPlayer <= PLAYER_CONFIG.pointBlankRange;

  if (killedByDash) {
    state.player.dashCooldown = 0;
    state.chainCount += 1;
    boostMultiplier(state, 1.15);
  } else if (closeCall) {
    boostMultiplier(state, 0.7);
  } else {
    boostMultiplier(state, 0.25);
  }

  let factor = 1;
  let tag = '';
  if (killedByDash && state.chainCount >= 2) {
    factor = 2;
    tag = `SHEAR CHAIN ×${state.chainCount}!`;
  } else if (killedByDash) {
    factor = 1.6;
    tag = 'SHEAR SLICE!';
  } else if (closeCall) {
    factor = SCORING.closeCallFactor;
    tag = 'CLOSE ×2!';
  }

  awardPoints(
    state,
    Math.round(enemy.scoreValue * factor),
    enemy.x,
    enemy.y - 26,
    tag ? tag : null,
    killedByDash || closeCall ? PALETTE.gold : PALETTE.ivory,
    killedByDash || closeCall ? 1.12 : 0.95
  );

  // Splitters fracture into 3 mini-shards unless shattered cleanly by a Shear Dash!
  if (enemy.type === 'SPLITTER' && !killedByDash) {
    const baseAngle = rng ? rng.angle() : 0;
    for (let s = 0; s < 3; s += 1) {
      const a = baseAngle + (s * Math.PI * 2) / 3;
      const shardEnemy = createEnemy(
        'MINISHARD',
        enemy.x + Math.cos(a) * 14,
        enemy.y + Math.sin(a) * 14,
        {
          vx: Math.cos(a) * 210,
          vy: Math.sin(a) * 210,
          spawnTimer: 0.14,
        }
      );
      state.enemies.push(shardEnemy);
    }
  }

  const shardDrops = enemy.type === 'WARDEN_BOSS' ? 12 : killedByDash ? 3 : 2;
  for (let d = 0; d < shardDrops; d += 1) {
    const a = rng ? rng.angle() : (d / shardDrops) * Math.PI * 2;
    const spd = 75 + (rng ? rng.range(0, 95) : 45);
    state.shards.push(
      createShard(enemy.x, enemy.y, Math.cos(a) * spd, Math.sin(a) * spd, SCORING.shardBasePoints)
    );
  }

  // Cancel any active charging laser belonging to this enemy
  for (let l = state.lasers.length - 1; l >= 0; l -= 1) {
    if (state.lasers[l].ownerId === enemy.id && state.lasers[l].elapsed < state.lasers[l].chargeDuration) {
      state.lasers.splice(l, 1);
    }
  }

  const blastCount = enemy.type === 'WARDEN_BOSS' ? 42 : 16;
  spawnExplosion(state.effects, enemy.x, enemy.y, PALETTE.threatOrange, blastCount, enemy.type === 'WARDEN_BOSS' ? 1.6 : 1, rng);
  spawnParryRing(state.effects, enemy.x, enemy.y, enemy.type === 'WARDEN_BOSS' ? 220 : 62, killedByDash ? PALETTE.gold : PALETTE.threatOrange);
  addScreenShake(state.effects, enemy.type === 'WARDEN_BOSS' ? 14 : killedByDash ? 6 : 3.5);
  if (audio) audio.playEnemyDown(closeCall || killedByDash, state.multiplier);
}

export function stepPlayerCombat(state, input, dt, audio, rng, consumeDashBuffer) {
  const p = state.player;
  p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.grazeFlash = Math.max(0, p.grazeFlash - dt);
  p.muzzleFlash = Math.max(0, p.muzzleFlash - dt);

  if (state.multiplierHoldTimer > 0) {
    state.multiplierHoldTimer -= dt;
  } else if (state.multiplier > 1) {
    state.multiplier = Math.max(1, state.multiplier - SCORING.multiplierDecayRate * dt);
    if (state.multiplier <= 1.05) state.chainCount = 0;
  }

  // Aim calculation (mouse aim takes priority, with crisp keyboard/nearest fallback)
  if (input.hasPointerAim) {
    const dx = input.aimX - p.x;
    const dy = input.aimY - p.y;
    if (dx * dx + dy * dy > 9) {
      p.aimAngle = Math.atan2(dy, dx);
    }
  } else if (state.nearestThreat) {
    p.aimAngle = Math.atan2(state.nearestThreat.y - p.y, state.nearestThreat.x - p.x);
  } else if (input.moveX !== 0 || input.moveY !== 0) {
    p.aimAngle = Math.atan2(input.moveY, input.moveX);
  }

  // Shear Dash trigger (supports instant input buffer)
  if ((input.dashPressed || input.dashBuffered) && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    if (consumeDashBuffer) consumeDashBuffer();
    const dashAngle =
      !input.hasPointerAim && (input.moveX !== 0 || input.moveY !== 0)
        ? Math.atan2(input.moveY, input.moveX)
        : p.aimAngle;
    executeShearDash(state, dashAngle, audio, rng);
  }

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.x += p.dashVx * dt;
    p.y += p.dashVy * dt;
    clampPlayerToArena(p);
    spawnDashAfterimage(state.effects, p.x, p.y, Math.atan2(p.dashVy, p.dashVx), state.chainCount);
    parryBulletsInRadius(state, p.x, p.y, PLAYER_CONFIG.parryRadius, audio, rng);

    // Slice enemies along the Shear Dash path
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      if (e.spawnTimer > 0 || state.dashHitIds.has(e.id)) continue;
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist <= PLAYER_CONFIG.dashHitRadius + e.radius) {
        state.dashHitIds.add(e.id);
        e.hp -= 5;
        e.flashTimer = 0.14;
        if (e.hp <= 0) {
          destroyEnemy(state, i, true, audio, rng);
        } else {
          boostMultiplier(state, 0.8);
          awardPoints(state, 180, e.x, e.y - 20, 'SHEAR HIT!', PALETTE.gold, 1.05);
          spawnExplosion(state.effects, e.x, e.y, PALETTE.gold, 10, 1, rng);
          addScreenShake(state.effects, 5.5);
        }
      }
    }
  } else {
    // Responsive arcade thrust movement
    const targetVx = input.moveX * PLAYER_CONFIG.moveSpeed;
    const targetVy = input.moveY * PLAYER_CONFIG.moveSpeed;
    const blend = 1 - Math.exp(-PLAYER_CONFIG.drag * dt);
    p.vx += (targetVx - p.vx) * blend;
    p.vy += (targetVy - p.vy) * blend;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    clampPlayerToArena(p);
  }

  // Fire twin-offset Solar Bolts
  if ((input.fireHeld || input.firePressed) && p.fireCooldown <= 0) {
    p.fireCooldown = PLAYER_CONFIG.fireInterval;
    p.muzzleFlash = 0.06;
    const cos = Math.cos(p.aimAngle);
    const sin = Math.sin(p.aimAngle);
    const bx = p.x + cos * 18;
    const by = p.y + sin * 18;
    const speed = PLAYER_CONFIG.bulletSpeed;
    state.projectiles.push(
      createProjectile('player', bx, by, cos * speed, sin * speed, {
        radius: 5.5,
        damage: 1,
        life: 1.4,
        kind: 'solar',
      })
    );
    if (audio) audio.playShot();
  }
}

export function stepEnemies(state, dt, audio, rng) {
  const px = state.player.x;
  const py = state.player.y;

  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    e.flashTimer = Math.max(0, e.flashTimer - dt);
    e.grazeCooldown = Math.max(0, e.grazeCooldown - dt);

    if (e.spawnTimer > 0) {
      e.spawnTimer = Math.max(0, e.spawnTimer - dt);
      e.angle += dt * 4.5;
      continue;
    }

    const toPlayerAngle = Math.atan2(py - e.y, px - e.x);
    const distToPlayer = Math.hypot(px - e.x, py - e.y);

    if (e.type === 'DRIFTER') {
      e.angle += dt * 1.8;
      e.vx += (Math.cos(toPlayerAngle) * 124 - e.vx) * Math.min(1, dt * 2.2);
      e.vy += (Math.sin(toPlayerAngle) * 124 - e.vy) * Math.min(1, dt * 2.2);
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = 2.4;
        const speed = 225;
        state.projectiles.push(
          createProjectile('enemy', e.x, e.y, Math.cos(toPlayerAngle) * speed, Math.sin(toPlayerAngle) * speed, {
            sourceName: 'Drifter Plasma Orb',
            radius: 6.5,
          })
        );
      }
    } else if (e.type === 'LANCER') {
      e.angle = toPlayerAngle;
      const desiredDist = 330;
      const radial = distToPlayer < desiredDist ? -65 : 75;
      const tangent = (e.id % 2 === 0 ? 1 : -1) * 58;
      const tvx = Math.cos(toPlayerAngle) * radial - Math.sin(toPlayerAngle) * tangent;
      const tvy = Math.sin(toPlayerAngle) * radial + Math.cos(toPlayerAngle) * tangent;
      e.vx += (tvx - e.vx) * Math.min(1, dt * 3);
      e.vy += (tvy - e.vy) * Math.min(1, dt * 3);

      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = 2.9;
        state.lasers.push(
          createLaserBeam(e.id, e.x, e.y, toPlayerAngle, 'Rail Lancer Beam', {
            chargeDuration: 1.15,
            fireDuration: 0.34,
            width: 14,
          })
        );
        if (audio) audio.playLaserCharge();
      }
    } else if (e.type === 'SPLITTER') {
      e.angle += dt * 1.4;
      e.vx += (Math.cos(toPlayerAngle) * 95 - e.vx) * Math.min(1, dt * 1.9);
      e.vy += (Math.sin(toPlayerAngle) * 95 - e.vy) * Math.min(1, dt * 1.9);
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = 2.55;
        for (let k = -1; k <= 1; k += 2) {
          const a = toPlayerAngle + k * 0.28;
          state.projectiles.push(
            createProjectile('enemy', e.x, e.y, Math.cos(a) * 235, Math.sin(a) * 235, {
              sourceName: 'Prism Splitter Bolt',
              radius: 6.5,
            })
          );
        }
      }
    } else if (e.type === 'MINISHARD') {
      e.angle = Math.atan2(e.vy, e.vx);
      e.vx += (Math.cos(toPlayerAngle) * 225 - e.vx) * Math.min(1, dt * 2.5);
      e.vy += (Math.sin(toPlayerAngle) * 225 - e.vy) * Math.min(1, dt * 2.5);
    } else if (e.type === 'CHASER') {
      e.angle = toPlayerAngle;
      e.vx += (Math.cos(toPlayerAngle) * 232 - e.vx) * Math.min(1, dt * 3.8);
      e.vy += (Math.sin(toPlayerAngle) * 232 - e.vy) * Math.min(1, dt * 3.8);
    } else if (e.type === 'SENTINEL') {
      e.angle += dt * 2.2;
      e.vx += (Math.cos(toPlayerAngle) * 76 - e.vx) * Math.min(1, dt * 1.8);
      e.vy += (Math.sin(toPlayerAngle) * 76 - e.vy) * Math.min(1, dt * 1.8);
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = 1.95;
        for (let k = 0; k < 4; k += 1) {
          const a = e.angle + (k * Math.PI) / 2;
          state.projectiles.push(
            createProjectile('enemy', e.x, e.y, Math.cos(a) * 215, Math.sin(a) * 215, {
              sourceName: 'Sentinel Ring Bolt',
              radius: 7,
            })
          );
        }
      }
    } else if (e.type === 'WARDEN_BOSS') {
      e.phaseTimer += dt;
      e.angle += dt * 0.85;
      const targetX = ARENA.centerX + Math.sin(e.phaseTimer * 0.7) * 290;
      const targetY = ARENA.playTop + 145 + Math.cos(e.phaseTimer * 1.05) * 55;
      e.vx = (targetX - e.x) * 2.2;
      e.vy = (targetY - e.y) * 2.2;

      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = 1.15;
        const volleyCount = 8;
        for (let k = 0; k < volleyCount; k += 1) {
          const a = e.angle + (k * Math.PI * 2) / volleyCount;
          state.projectiles.push(
            createProjectile('enemy', e.x, e.y, Math.cos(a) * 225, Math.sin(a) * 225, {
              sourceName: 'Apex Warden Solar Orb',
              radius: 7.5,
            })
          );
        }
      }

      e.spokeTimer -= dt;
      if (e.spokeTimer <= 0) {
        e.spokeTimer = 3.25;
        for (let k = 0; k < 2; k += 1) {
          const beamAngle = toPlayerAngle + (k === 0 ? -0.34 : 0.34);
          state.lasers.push(
            createLaserBeam(e.id, e.x, e.y, beamAngle, 'Apex Warden Spoke', {
              chargeDuration: 1.2,
              fireDuration: 0.38,
              width: 17,
            })
          );
        }
        if (audio) audio.playLaserCharge();
      }
    }

    e.x += e.vx * dt;
    e.y += e.vy * dt;

    // Keep enemies within arena bounds cleanly
    const pad = e.radius + 6;
    if (e.x < ARENA.playLeft + pad) {
      e.x = ARENA.playLeft + pad;
      e.vx = Math.abs(e.vx);
    } else if (e.x > ARENA.playRight - pad) {
      e.x = ARENA.playRight - pad;
      e.vx = -Math.abs(e.vx);
    }
    if (e.y < ARENA.playTop + pad) {
      e.y = ARENA.playTop + pad;
      e.vy = Math.abs(e.vy);
    } else if (e.y > ARENA.playBottom - pad) {
      e.y = ARENA.playBottom - pad;
      e.vy = -Math.abs(e.vy);
    }
  }
}

export function stepProjectilesAndLasers(state, dt, audio, rng) {
  for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
    const proj = state.projectiles[i];
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    proj.life -= dt;
    proj.grazeCooldown = Math.max(0, proj.grazeCooldown - dt);

    if (
      proj.life <= 0 ||
      proj.x < ARENA.playLeft - 24 ||
      proj.x > ARENA.playRight + 24 ||
      proj.y < ARENA.playTop - 24 ||
      proj.y > ARENA.playBottom + 24
    ) {
      state.projectiles.splice(i, 1);
      continue;
    }

    if (proj.owner === 'player') {
      let hit = false;
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const enemy = state.enemies[j];
        if (enemy.spawnTimer > 0) continue;
        const dist = Math.hypot(proj.x - enemy.x, proj.y - enemy.y);
        if (dist <= proj.radius + enemy.radius) {
          enemy.hp -= proj.damage;
          enemy.flashTimer = 0.08;
          hit = true;
          spawnExplosion(state.effects, proj.x, proj.y, PALETTE.playerCyan, 4, 0.55, rng);
          if (enemy.hp <= 0) {
            destroyEnemy(state, j, false, audio, rng);
          }
          break;
        }
      }
      if (hit) {
        state.projectiles.splice(i, 1);
      }
    }
  }

  for (let i = state.lasers.length - 1; i >= 0; i -= 1) {
    const beam = state.lasers[i];
    beam.elapsed += dt;
    beam.grazeCooldown = Math.max(0, beam.grazeCooldown - dt);
    const total = beam.chargeDuration + beam.fireDuration;
    if (!beam.firedAudio && beam.elapsed >= beam.chargeDuration) {
      beam.firedAudio = true;
      addScreenShake(state.effects, 4);
      if (audio) audio.playLaserFire();
    }
    if (beam.elapsed >= total) {
      state.lasers.splice(i, 1);
    }
  }
}

function handlePlayerDamage(state, sourceName, hx, hy, audio, rng) {
  const p = state.player;
  state.lives = Math.max(0, state.lives - 1);
  state.chainCount = 0;
  state.multiplier = Math.max(1, state.multiplier * 0.55);
  state.hitStopTimer = 0.16;
  addScreenShake(state.effects, 14);
  spawnHitWave(state.effects, p.x, p.y, PALETTE.threatRed, 210);
  spawnExplosion(state.effects, p.x, p.y, PALETTE.threatRed, 24, 1.35, rng);

  if (state.lives > 0) {
    p.invulnTimer = PLAYER_CONFIG.invulnDuration;
    state.lastHitBanner = { text: `HIT: ${sourceName}`, timer: 1.75 };
    // Clear overlapping bullets so the player never takes cheap stacked damage
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const pr = state.projectiles[i];
      if (pr.owner === 'enemy' && Math.hypot(pr.x - p.x, pr.y - p.y) <= 210) {
        state.projectiles.splice(i, 1);
      }
    }
    if (audio) audio.playPlayerHit();
    return;
  }

  // Final hit -> Game Over with full forensic death report
  if (state.score > state.highScore) {
    state.highScore = state.score;
  }
  const grade =
    state.score >= 70000
      ? 'S'
      : state.score >= 35000
        ? 'A'
        : state.score >= 12000
          ? 'B'
          : 'C';

  state.deathReport = {
    sourceName,
    hx,
    hy,
    playerX: p.x,
    playerY: p.y,
    score: state.score,
    bestScore: state.highScore,
    wave: state.wave,
    waveTitle: state.waveTitle,
    maxMultiplier: Math.round(state.maxMultiplier * 10) / 10,
    grazeCount: state.grazeCount,
    parryCount: state.parryCount,
    kills: state.kills,
    elapsed: state.elapsed,
    grade,
  };
  state.screen = SCREEN_STATE.GAME_OVER;
  if (audio) audio.playGameOver();
}

export function resolveGrazeAndThreats(state, dt, audio, rng) {
  const p = state.player;
  const tethers = [];
  let nearest = null;
  let minThreatDist = Infinity;

  function considerNearest(x, y, dist, label) {
    if (dist < minThreatDist) {
      minThreatDist = dist;
      nearest = {
        x,
        y,
        dist,
        angle: Math.atan2(y - p.y, x - p.x),
        label,
      };
    }
  }

  // 1. Enemies (contact damage + proximity graze)
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (e.spawnTimer > 0) continue;
    const dist = Math.hypot(e.x - p.x, e.y - p.y);
    considerNearest(e.x, e.y, Math.max(0, dist - e.radius), e.label);

    if (p.invulnTimer <= 0 && dist <= p.radius + e.radius - 2) {
      handlePlayerDamage(state, `${e.label} Impact`, e.x, e.y, audio, rng);
      return;
    }

    if (dist <= p.grazeRadius + e.radius) {
      tethers.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, strength: 1 });
      if (e.grazeCooldown <= 0) {
        e.grazeCooldown = SCORING.grazeTickInterval;
        state.grazeCount += 1;
        p.grazeFlash = 0.14;
        p.dashCooldown = Math.max(0, p.dashCooldown - SCORING.grazeChargeGain * 0.5);
        boostMultiplier(state, SCORING.grazeMultGain);
        awardPoints(state, SCORING.grazeBasePoints, (p.x + e.x) * 0.5, (p.y + e.y) * 0.5 - 10, null);
        spawnGrazeSpark(state.effects, p.x, p.y, e.x, e.y, rng);
        if (audio) audio.playGraze(state.multiplier);
      }
    }
  }

  // 2. Enemy projectiles
  for (let i = 0; i < state.projectiles.length; i += 1) {
    const pr = state.projectiles[i];
    if (pr.owner !== 'enemy') continue;
    const dist = Math.hypot(pr.x - p.x, pr.y - p.y);
    considerNearest(pr.x, pr.y, Math.max(0, dist - pr.radius), pr.sourceName);

    if (p.invulnTimer <= 0 && dist <= p.radius + pr.radius - 1) {
      handlePlayerDamage(state, pr.sourceName, pr.x, pr.y, audio, rng);
      return;
    }

    if (dist <= p.grazeRadius + pr.radius) {
      tethers.push({ x1: p.x, y1: p.y, x2: pr.x, y2: pr.y, strength: 0.9 });
      if (pr.grazeCooldown <= 0) {
        pr.grazeCooldown = SCORING.grazeTickInterval * 1.4;
        state.grazeCount += 1;
        p.grazeFlash = 0.14;
        p.dashCooldown = Math.max(0, p.dashCooldown - SCORING.grazeChargeGain * 0.45);
        boostMultiplier(state, SCORING.grazeMultGain * 0.85);
        awardPoints(state, SCORING.grazeBasePoints, (p.x + pr.x) * 0.5, (p.y + pr.y) * 0.5 - 10, null);
        spawnGrazeSpark(state.effects, p.x, p.y, pr.x, pr.y, rng);
        if (audio) audio.playGraze(state.multiplier);
      }
    }
  }

  // 3. Laser beams (charge lines give high-value graze; firing beam deals damage)
  for (let i = 0; i < state.lasers.length; i += 1) {
    const beam = state.lasers[i];
    const x2 = beam.x + Math.cos(beam.angle) * beam.length;
    const y2 = beam.y + Math.sin(beam.angle) * beam.length;
    const seg = distancePointToSegment(p.x, p.y, beam.x, beam.y, x2, y2);
    const active = beam.elapsed >= beam.chargeDuration;
    considerNearest(seg.cx, seg.cy, Math.max(0, seg.dist - beam.width * 0.5), beam.sourceName);

    if (active && p.invulnTimer <= 0 && seg.dist <= p.radius + beam.width * 0.45) {
      handlePlayerDamage(state, beam.sourceName, seg.cx, seg.cy, audio, rng);
      return;
    }

    if (seg.dist <= p.grazeRadius + beam.width * 0.5) {
      tethers.push({ x1: p.x, y1: p.y, x2: seg.cx, y2: seg.cy, strength: active ? 1.2 : 0.85 });
      if (beam.grazeCooldown <= 0) {
        beam.grazeCooldown = SCORING.grazeTickInterval;
        state.grazeCount += 1;
        p.grazeFlash = 0.16;
        p.dashCooldown = Math.max(0, p.dashCooldown - SCORING.grazeChargeGain * 0.55);
        boostMultiplier(state, SCORING.grazeMultGain * 1.15);
        awardPoints(state, SCORING.grazeBasePoints + 15, seg.cx, seg.cy - 12, null);
        spawnGrazeSpark(state.effects, p.x, p.y, seg.cx, seg.cy, rng);
        if (audio) audio.playGraze(state.multiplier);
      }
    }
  }

  state.effects.tethers = tethers;
  state.nearestThreat = nearest;
}

export function stepPickups(state, dt, audio, rng) {
  const p = state.player;
  const magnetRange = p.dashTimer > 0 ? 310 : 195;

  for (let i = state.shards.length - 1; i >= 0; i -= 1) {
    const s = state.shards[i];
    s.age += dt;
    s.life -= dt;
    if (s.life <= 0) {
      state.shards.splice(i, 1);
      continue;
    }

    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const dist = Math.hypot(dx, dy);
    if (dist < magnetRange && dist > 0.001) {
      const pull = 780 * (1 - dist / magnetRange) + 280;
      s.vx += (dx / dist) * pull * dt * 5;
      s.vy += (dy / dist) * pull * dt * 5;
    } else {
      s.vx *= Math.pow(0.06, dt);
      s.vy *= Math.pow(0.06, dt);
    }

    s.x += s.vx * dt;
    s.y += s.vy * dt;

    if (dist <= p.radius + 18) {
      state.shards.splice(i, 1);
      boostMultiplier(state, 0.14);
      awardPoints(state, s.value, s.x, s.y - 8, null);
      if (audio) audio.playShardPickup();
    }
  }

  for (let i = state.rings.length - 1; i >= 0; i -= 1) {
    const ring = state.rings[i];
    ring.ttl -= dt;
    ring.pulse += dt * 4;
    if (ring.ttl <= 0) {
      state.rings.splice(i, 1);
      continue;
    }
    const dist = Math.hypot(p.x - ring.x, p.y - ring.y);
    if (dist <= p.radius + ring.radius) {
      state.rings.splice(i, 1);
      p.dashCooldown = 0;
      boostMultiplier(state, 2.2);
      awardPoints(state, SCORING.ringBonusPoints, ring.x, ring.y - 16, 'OVERDRIVE RING!', PALETTE.gold, 1.25);
      spawnParryRing(state.effects, ring.x, ring.y, 120, PALETTE.gold);
      spawnExplosion(state.effects, ring.x, ring.y, PALETTE.gold, 16, 1.1, rng);
      if (audio) audio.playParry(4);
    }
  }
}
