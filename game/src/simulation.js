import { ARENA, FIXED_DT, PLAYER_CONFIG, SCORING, SCREEN_STATE } from './constants.js';
import { createPlayer, resetEntityIds } from './entities.js';
import { createEffectsState, updateEffects } from './particles.js';
import { createRng } from './rng.js';
import { getWaveTitle, startWave, stepWaveDirector } from './waves.js';
import { resolveGrazeAndThreats, stepEnemies, stepPickups, stepPlayerCombat, stepProjectilesAndLasers } from './combat.js';

function loadBestScore() {
  try {
    const raw = window.localStorage?.getItem(SCORING.storageKey);
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value) {
  try {
    window.localStorage?.setItem(SCORING.storageKey, String(Math.floor(value)));
  } catch {
    // Ignore storage errors in sandboxed iframes or headless mode
  }
}

export function createSimulation(initialSeed = 7) {
  let seed = initialSeed;
  let rng = createRng(seed);

  const state = {
    screen: SCREEN_STATE.TITLE,
    elapsed: 0,
    score: 0,
    highScore: loadBestScore(),
    lives: PLAYER_CONFIG.startingLives,
    maxLives: PLAYER_CONFIG.startingLives,
    credits: PLAYER_CONFIG.startingCredits,
    wave: 1,
    waveTitle: getWaveTitle(1),
    waveTotalEnemies: 1,
    waveClearedEnemies: 0,
    waveBannerTimer: 0,
    waveClock: 0,
    waveTransitionTimer: 0,
    multiplier: 1,
    multiplierHoldTimer: 0,
    maxMultiplier: 1,
    grazeCount: 0,
    parryCount: 0,
    kills: 0,
    chainCount: 0,
    hitStopTimer: 0,
    lastHitBanner: null,
    deathReport: null,
    nearestThreat: null,
    player: createPlayer(ARENA.centerX, ARENA.centerY + 130),
    enemies: [],
    projectiles: [],
    lasers: [],
    shards: [],
    rings: [],
    spawnQueue: [],
    dashHitIds: new Set(),
    effects: createEffectsState(),
  };

  function resetWorld(targetScreen, nextSeed = seed) {
    seed = nextSeed;
    rng = createRng(seed);
    resetEntityIds();

    state.screen = targetScreen;
    state.elapsed = 0;
    state.score = 0;
    state.lives = PLAYER_CONFIG.startingLives;
    state.maxLives = PLAYER_CONFIG.startingLives;
    state.credits = PLAYER_CONFIG.startingCredits;
    state.wave = 1;
    state.waveTitle = getWaveTitle(1);
    state.waveTotalEnemies = 1;
    state.waveClearedEnemies = 0;
    state.waveBannerTimer = 0;
    state.waveClock = 0;
    state.waveTransitionTimer = 0;
    state.multiplier = 1;
    state.multiplierHoldTimer = 0;
    state.maxMultiplier = 1;
    state.grazeCount = 0;
    state.parryCount = 0;
    state.kills = 0;
    state.chainCount = 0;
    state.hitStopTimer = 0;
    state.lastHitBanner = null;
    state.deathReport = null;
    state.nearestThreat = null;
    state.player = createPlayer(ARENA.centerX, ARENA.centerY + 125);
    state.enemies.length = 0;
    state.projectiles.length = 0;
    state.lasers.length = 0;
    state.shards.length = 0;
    state.rings.length = 0;
    state.spawnQueue.length = 0;
    state.dashHitIds.clear();
    state.effects = createEffectsState();
  }

  function startNewRun(nextSeed = seed, audio = null) {
    resetWorld(SCREEN_STATE.PLAYING, nextSeed);
    startWave(state, 1, rng, audio);
  }

  function enterTitleScreen(nextSeed = seed) {
    resetWorld(SCREEN_STATE.TITLE, nextSeed);
    startWave(state, 1, rng, null);
    state.waveBannerTimer = 0;
  }

  function instantRestart(audio = null) {
    startNewRun(seed + 1, audio);
  }

  function stepAttractDemo(dt) {
    state.elapsed += dt;
    const t = state.elapsed;
    const demoInput = {
      moveX: Math.cos(t * 1.15) * 0.72,
      moveY: Math.sin(t * 1.55) * 0.56,
      aimX: ARENA.centerX + Math.cos(t * 2.1) * 210,
      aimY: ARENA.centerY + Math.sin(t * 1.7) * 140,
      hasPointerAim: true,
      fireHeld: Math.floor(t * 3) % 2 === 0,
      firePressed: false,
      dashPressed: false,
      dashBuffered: false,
    };
    state.player.invulnTimer = 1;
    stepPlayerCombat(state, demoInput, dt, null, rng, null);
    stepWaveDirector(state, dt, rng, null);
    stepEnemies(state, dt, null, rng);
    stepProjectilesAndLasers(state, dt, null, rng);
    stepPickups(state, dt, null, rng);
    updateEffects(state.effects, dt, rng);
    // Keep title HUD clean at 000,000 / WAVE 01
    state.score = 0;
    state.wave = 1;
    state.waveTitle = getWaveTitle(1);
    state.lives = PLAYER_CONFIG.startingLives;
  }

  function step(dt, input, audio = null, consumeDashBuffer = null) {
    const fixed = Math.min(0.05, Math.max(0, dt || FIXED_DT));

    if (input.mutePressed && audio) {
      audio.toggleMute();
    }

    if (state.screen === SCREEN_STATE.TITLE) {
      if (input.firePressed || input.dashPressed || input.restartPressed) {
        if (audio) audio.unlock();
        startNewRun(seed, audio);
        return;
      }
      stepAttractDemo(fixed);
      return;
    }

    if (state.screen === SCREEN_STATE.GAME_OVER) {
      state.elapsed += fixed;
      if (state.score > state.highScore) {
        state.highScore = state.score;
        saveBestScore(state.highScore);
      }
      if (input.restartPressed || input.dashPressed || input.firePressed) {
        if (audio) audio.unlock();
        instantRestart(audio);
      }
      return;
    }

    if (input.pausePressed) {
      state.screen = state.screen === SCREEN_STATE.PAUSED ? SCREEN_STATE.PLAYING : SCREEN_STATE.PAUSED;
      return;
    }

    if (state.screen === SCREEN_STATE.PAUSED) {
      if (input.restartPressed) {
        instantRestart(audio);
      }
      return;
    }

    if (input.restartPressed) {
      instantRestart(audio);
      return;
    }

    state.elapsed += fixed;
    if (state.lastHitBanner) {
      state.lastHitBanner.timer -= fixed;
      if (state.lastHitBanner.timer <= 0) state.lastHitBanner = null;
    }

    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - fixed);
      updateEffects(state.effects, fixed * 0.45, rng);
      return;
    }

    stepPlayerCombat(state, input, fixed, audio, rng, consumeDashBuffer);
    stepWaveDirector(state, fixed, rng, audio);
    stepEnemies(state, fixed, audio, rng);
    stepProjectilesAndLasers(state, fixed, audio, rng);
    resolveGrazeAndThreats(state, fixed, audio, rng);
    if (state.screen === SCREEN_STATE.GAME_OVER) {
      saveBestScore(state.highScore);
      return;
    }
    stepPickups(state, fixed, audio, rng);
    updateEffects(state.effects, fixed, rng);
  }

  enterTitleScreen(initialSeed);

  return {
    state,
    step,
    startNewRun,
    enterTitleScreen,
    instantRestart,
    getRng: () => rng,
  };
}
