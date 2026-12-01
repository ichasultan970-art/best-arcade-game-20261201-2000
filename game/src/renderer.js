import { ARENA, SCREEN_STATE } from './constants.js';
import {
  drawAimReticle,
  drawArenaBackdrop,
  drawEffects,
  drawEnemySprite,
  drawGrazeTethers,
  drawLaserBeam,
  drawNearestThreatCompass,
  drawOverdriveRing,
  drawPlayerShip,
  drawProjectile,
  drawShard,
} from './sprites.js';
import { drawArcadeHud, drawGameOverOverlay, drawPausedOverlay, drawTitleOverlay } from './hud.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let viewMetrics = { width: ARENA.width, height: ARENA.height, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssWidth = Math.max(320, window.innerWidth || ARENA.width);
    const cssHeight = Math.max(240, window.innerHeight || ARENA.height);
    const targetW = Math.round(cssWidth * dpr);
    const targetH = Math.round(cssHeight * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const scale = Math.min(cssWidth / ARENA.width, cssHeight / ARENA.height);
    const offsetX = (cssWidth - ARENA.width * scale) * 0.5;
    const offsetY = (cssHeight - ARENA.height * scale) * 0.5;
    viewMetrics = { width: cssWidth, height: cssHeight, scale, offsetX, offsetY, dpr };
  }

  function screenToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left - viewMetrics.offsetX) / viewMetrics.scale;
    const y = (clientY - rect.top - viewMetrics.offsetY) / viewMetrics.scale;
    return {
      x: Math.max(0, Math.min(ARENA.width, x)),
      y: Math.max(0, Math.min(ARENA.height, y)),
    };
  }

  function renderFrame(state, aimState, isMuted) {
    resize();
    const { dpr, scale, offsetX, offsetY } = viewMetrics;
    const t = state.elapsed;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#070910';
    ctx.fillRect(0, 0, viewMetrics.width, viewMetrics.height);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    ctx.save();
    ctx.translate(state.effects.shakeX, state.effects.shakeY);

    drawArenaBackdrop(ctx, state);

    for (let i = 0; i < state.rings.length; i += 1) {
      drawOverdriveRing(ctx, state.rings[i], t);
    }

    for (let i = 0; i < state.lasers.length; i += 1) {
      drawLaserBeam(ctx, state.lasers[i], t);
    }

    for (let i = 0; i < state.shards.length; i += 1) {
      drawShard(ctx, state.shards[i], t);
    }

    drawGrazeTethers(ctx, state);

    for (let i = 0; i < state.enemies.length; i += 1) {
      drawEnemySprite(ctx, state.enemies[i], t);
    }

    for (let i = 0; i < state.projectiles.length; i += 1) {
      drawProjectile(ctx, state.projectiles[i]);
    }

    drawEffects(ctx, state.effects);
    drawNearestThreatCompass(ctx, state);
    drawPlayerShip(ctx, state.player, state);

    if (state.screen === SCREEN_STATE.PLAYING && aimState && aimState.hasPointerAim) {
      drawAimReticle(ctx, aimState.aimX, aimState.aimY, state.player.dashCooldown <= 0);
    }

    ctx.restore();

    drawArcadeHud(ctx, state, isMuted);

    if (state.screen === SCREEN_STATE.TITLE) {
      drawTitleOverlay(ctx, state);
    } else if (state.screen === SCREEN_STATE.PAUSED) {
      drawPausedOverlay(ctx);
    } else if (state.screen === SCREEN_STATE.GAME_OVER) {
      drawGameOverOverlay(ctx, state);
    }

    ctx.restore();
  }

  resize();
  return { resize, screenToLogical, renderFrame };
}
