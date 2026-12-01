import { FIXED_DT, SCREEN_STATE } from './constants.js';
import { createArcadeAudio } from './audio.js';
import { createInputController } from './input.js';
import { createRenderer } from './renderer.js';
import { createSimulation } from './simulation.js';
import { stageShowcaseScene } from './showcase.js';

function bootArcadeGame() {
  const canvas = document.getElementById('arcade-canvas');
  const statusEl = document.getElementById('aria-status');
  if (!canvas) return;

  const params = new URLSearchParams(window.location.search);
  const shotParam = params.get('shot');
  const seedParam = Number(params.get('seed'));
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 7;

  const renderer = createRenderer(canvas);
  const audio = createArcadeAudio();
  const sim = createSimulation(seed);
  const input = createInputController(canvas, renderer.screenToLogical);

  let frozenShowcase = Boolean(shotParam);
  if (shotParam) {
    stageShowcaseScene(shotParam, sim, seed);
    renderer.renderFrame(sim.state, input.getLastAim(), audio.isMuted());
  }

  let lastStatusText = '';
  function syncAriaStatus() {
    if (!statusEl) return;
    const s = sim.state;
    const next = `SOLAR SHEAR ${s.screen} Wave ${s.wave} Score ${s.score} Lives ${s.lives}`;
    if (next !== lastStatusText) {
      lastStatusText = next;
      statusEl.textContent = next;
    }
  }

  window.__ARCADE_DEBUG__ = {
    getStateSummary() {
      const s = sim.state;
      return {
        screen: s.screen,
        score: s.score,
        highScore: s.highScore,
        lives: s.lives,
        credits: s.credits,
        wave: s.wave,
        waveTitle: s.waveTitle,
        multiplier: s.multiplier,
        grazeCount: s.grazeCount,
        parryCount: s.parryCount,
        kills: s.kills,
        playerX: Math.round(s.player.x * 10) / 10,
        playerY: Math.round(s.player.y * 10) / 10,
        dashCooldown: s.player.dashCooldown,
        projectileCount: s.projectiles.length,
        enemyCount: s.enemies.length,
        deathSource: s.deathReport?.sourceName ?? null,
      };
    },
  };

  let lastFrameMs = performance.now();
  let accumulator = 0;

  function frame(nowMs) {
    const rawDt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    const frameInput = input.pollFrameInput(rawDt);

    if (frozenShowcase) {
      // Remain frozen on the staged screenshot until user actively restarts or starts playing
      if (frameInput.restartPressed || frameInput.firePressed || frameInput.dashPressed) {
        frozenShowcase = false;
        audio.unlock();
        if (sim.state.screen === SCREEN_STATE.TITLE || sim.state.screen === SCREEN_STATE.GAME_OVER) {
          sim.startNewRun(seed, audio);
        }
      }
      renderer.renderFrame(sim.state, input.getLastAim(), audio.isMuted());
      window.__ARCADE_READY__ = true;
      requestAnimationFrame(frame);
      return;
    }

    accumulator += rawDt;
    let stepped = false;
    while (accumulator >= FIXED_DT) {
      sim.step(FIXED_DT, frameInput, audio, input.consumeDashBuffer);
      // Clear single-frame edge pulses after first sub-step
      frameInput.firePressed = false;
      frameInput.dashPressed = false;
      frameInput.restartPressed = false;
      frameInput.pausePressed = false;
      frameInput.mutePressed = false;
      accumulator -= FIXED_DT;
      stepped = true;
    }
    if (!stepped && (frameInput.firePressed || frameInput.dashPressed || frameInput.restartPressed || frameInput.pausePressed)) {
      sim.step(FIXED_DT, frameInput, audio, input.consumeDashBuffer);
    }

    renderer.renderFrame(sim.state, input.getLastAim(), audio.isMuted());
    syncAriaStatus();
    window.__ARCADE_READY__ = true;
    requestAnimationFrame(frame);
  }

  syncAriaStatus();
  renderer.renderFrame(sim.state, input.getLastAim(), audio.isMuted());
  window.__ARCADE_READY__ = true;
  requestAnimationFrame(frame);
}

bootArcadeGame();
