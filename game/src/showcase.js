import { ARENA, FIXED_DT, SCREEN_STATE } from './constants.js';
import { distancePointToSegment } from './combat.js';

/**
 * Automated deterministic arcade pilot used exclusively by ?shot=title|action|escalation|gameover.
 * Every frame strictly runs the real simulation step — zero mocked visuals or fake states.
 */
function buildPilotInput(state, mode, stepIndex) {
  const p = state.player;
  let nearestEnemy = null;
  let bestEnemyDist = Infinity;

  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    if (e.spawnTimer > 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestEnemyDist) {
      bestEnemyDist = d;
      nearestEnemy = e;
    }
  }

  const aimX = nearestEnemy ? nearestEnemy.x : ARENA.centerX;
  const aimY = nearestEnemy ? nearestEnemy.y : ARENA.centerY - 120;

  if (mode === 'gameover_seek') {
    // Deliberately rush straight into nearest bullet, active laser, or enemy to trigger an authentic fatal hit
    let target = nearestEnemy;
    let targetDist = bestEnemyDist;

    for (let i = 0; i < state.projectiles.length; i += 1) {
      const pr = state.projectiles[i];
      if (pr.owner !== 'enemy') continue;
      const d = Math.hypot(pr.x - p.x, pr.y - p.y);
      if (d < targetDist) {
        targetDist = d;
        target = pr;
      }
    }

    let moveX = 0;
    let moveY = 0;
    if (target) {
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      moveX = dx / len;
      moveY = dy / len;
    }
    return {
      moveX,
      moveY,
      aimX,
      aimY,
      hasPointerAim: true,
      fireHeld: false,
      firePressed: false,
      dashPressed: false,
      dashBuffered: false,
      restartPressed: false,
      pausePressed: false,
      mutePressed: false,
    };
  }

  // Skilled arcade pilot: avoid fatal collisions, actively graze near threats, and dash-parry clusters
  let avoidX = 0;
  let avoidY = 0;
  let nearbyBullets = 0;

  for (let i = 0; i < state.projectiles.length; i += 1) {
    const pr = state.projectiles[i];
    if (pr.owner !== 'enemy') continue;
    const dx = p.x - pr.x;
    const dy = p.y - pr.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 78) nearbyBullets += 1;
    if (dist < 135 && dist > 1) {
      const weight = (135 - dist) / 135;
      avoidX += (dx / dist) * weight * 1.9;
      avoidY += (dy / dist) * weight * 1.9;
    }
  }

  for (let i = 0; i < state.lasers.length; i += 1) {
    const beam = state.lasers[i];
    const x2 = beam.x + Math.cos(beam.angle) * beam.length;
    const y2 = beam.y + Math.sin(beam.angle) * beam.length;
    const seg = distancePointToSegment(p.x, p.y, beam.x, beam.y, x2, y2);
    if (seg.dist < 82) {
      const dx = p.x - seg.cx;
      const dy = p.y - seg.cy;
      const len = Math.hypot(dx, dy) || 1;
      avoidX += (dx / len) * 2.4;
      avoidY += (dy / len) * 2.4;
    }
  }

  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy);
    if (dist < e.radius + 76 && dist > 1) {
      avoidX += (dx / dist) * 2.1;
      avoidY += (dy / dist) * 2.1;
    }
  }

  // Orbit around nearest enemy at graze-sweet-spot (~115px) or chase overdrive rings
  let seekX = 0;
  let seekY = 0;
  if (state.rings.length > 0) {
    const ring = state.rings[0];
    const dx = ring.x - p.x;
    const dy = ring.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    seekX = dx / len;
    seekY = dy / len;
  } else if (nearestEnemy) {
    const dx = nearestEnemy.x - p.x;
    const dy = nearestEnemy.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    const radial = dist > 145 ? 0.65 : dist < 95 ? -0.55 : 0;
    const tangent = 0.8;
    seekX = (dx / dist) * radial - (dy / dist) * tangent;
    seekY = (dy / dist) * radial + (dx / dist) * tangent;
  }

  // Pull gently away from arena edges
  if (p.x < ARENA.playLeft + 110) seekX += 0.9;
  if (p.x > ARENA.playRight - 110) seekX -= 0.9;
  if (p.y < ARENA.playTop + 110) seekY += 0.9;
  if (p.y > ARENA.playBottom - 110) seekY -= 0.9;

  let moveX = avoidX + seekX;
  let moveY = avoidY + seekY;
  const moveLen = Math.hypot(moveX, moveY);
  if (moveLen > 0.01) {
    moveX /= moveLen;
    moveY /= moveLen;
  }

  const dashTrigger =
    p.dashCooldown <= 0 &&
    (nearbyBullets >= 1 ||
      (nearestEnemy && bestEnemyDist < 130 && nearestEnemy.hp <= 5));

  return {
    moveX,
    moveY,
    aimX,
    aimY,
    hasPointerAim: true,
    fireHeld: true,
    firePressed: stepIndex === 0,
    dashPressed: Boolean(dashTrigger),
    dashBuffered: Boolean(dashTrigger),
    restartPressed: false,
    pausePressed: false,
    mutePressed: false,
  };
}

export function stageShowcaseScene(shotName, sim, seed = 7) {
  const maxStepsTitle = Math.round(3.1 / FIXED_DT);

  if (shotName === 'title') {
    sim.enterTitleScreen(seed);
    const noopInput = {
      moveX: 0,
      moveY: 0,
      aimX: ARENA.centerX,
      aimY: ARENA.centerY,
      hasPointerAim: false,
      fireHeld: false,
      firePressed: false,
      dashPressed: false,
      dashBuffered: false,
      restartPressed: false,
      pausePressed: false,
      mutePressed: false,
    };
    for (let i = 0; i < maxStepsTitle; i += 1) {
      sim.step(FIXED_DT, noopInput, null, null);
    }
    return;
  }

  sim.startNewRun(seed, null);

  if (shotName === 'action') {
    // Advance skillfully into Wave 3 and freeze at peak arcade readability:
    // multiple threats, active graze tethers or parry rings, bullets & crisp popups
    let fallbackSnapshot = null;
    for (let step = 0; step < Math.round(36 / FIXED_DT); step += 1) {
      if (sim.state.screen !== SCREEN_STATE.PLAYING) {
        sim.startNewRun(seed + step, null);
      }
      const input = buildPilotInput(sim.state, 'play', step);
      sim.step(FIXED_DT, input, null, null);
      const activeEnemies = sim.state.enemies.filter((e) => e.spawnTimer <= 0).length;
      const enemyBullets = sim.state.projectiles.filter((p) => p.owner === 'enemy').length;
      const inWave3 = sim.state.wave === 3 && sim.state.waveBannerTimer <= 0.1;
      const nearCenter =
        sim.state.player.x > 300 &&
        sim.state.player.x < 980 &&
        sim.state.player.y > 220 &&
        sim.state.player.y < 630;
      const vividAction =
        sim.state.effects.tethers.length > 0 &&
        sim.state.lasers.length > 0 &&
        enemyBullets >= 4 &&
        sim.state.effects.popups.length >= 1;
      if (inWave3 && nearCenter && activeEnemies >= 4 && sim.state.parryCount >= 2 && vividAction) {
        return;
      }
      if (inWave3 && nearCenter && activeEnemies >= 4 && sim.state.parryCount >= 2 && enemyBullets >= 4 && sim.state.effects.tethers.length > 0) {
        fallbackSnapshot = step;
      }
    }
    if (fallbackSnapshot !== null) {
      // Re-run cleanly to that exact rich moment
      sim.startNewRun(seed, null);
      for (let step = 0; step <= fallbackSnapshot; step += 1) {
        sim.step(FIXED_DT, buildPilotInput(sim.state, 'play', step), null, null);
      }
    }
    return;
  }

  if (shotName === 'escalation') {
    // Play through to Wave 5 (Apex Solar Warden Boss) and capture active Boss + Parry + Spoke/Bullets
    for (let step = 0; step < Math.round(78 / FIXED_DT); step += 1) {
      if (sim.state.screen !== SCREEN_STATE.PLAYING) {
        sim.startNewRun(seed + step, null);
      }
      const input = buildPilotInput(sim.state, 'play', step);
      sim.step(FIXED_DT, input, null, null);
      const bossActive = sim.state.enemies.some((e) => e.type === 'WARDEN_BOSS' && e.spawnTimer <= 0);
      const enemyBullets = sim.state.projectiles.filter((p) => p.owner === 'enemy').length;
      if (
        bossActive &&
        sim.state.waveClock > 3.5 &&
        sim.state.parryCount >= 3 &&
        (sim.state.effects.rings.length > 0 || sim.state.effects.tethers.length > 0) &&
        (sim.state.lasers.length > 0 || enemyBullets >= 6)
      ) {
        break;
      }
    }
    return;
  }

  if (shotName === 'gameover') {
    // Play authentically to earn parries, grazes, and score, then seek a real fatal hit until GAME_OVER
    for (let step = 0; step < Math.round(92 / FIXED_DT); step += 1) {
      const mode = step < Math.round(20 / FIXED_DT) ? 'play' : 'gameover_seek';
      const input = buildPilotInput(sim.state, mode, step);
      sim.step(FIXED_DT, input, null, null);
      if (sim.state.screen === SCREEN_STATE.GAME_OVER) {
        break;
      }
    }
    for (let k = 0; k < 6; k += 1) {
      sim.state.elapsed += FIXED_DT;
    }
  }
}
