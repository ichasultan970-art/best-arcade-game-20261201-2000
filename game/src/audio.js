/** Pure offline Web Audio retro-modern synthesizer for SOLAR SHEAR. */
export function createArcadeAudio() {
  let ctx = null;
  let muted = false;
  let lastGrazeTime = 0;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) {
        try {
          ctx = new AudioCtor();
        } catch {
          ctx = null;
        }
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.08, delay = 0) {
    const audio = ensureContext();
    if (!audio || audio.state !== 'running') return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function unlock() {
    ensureContext();
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function playShot() {
    tone(760, 320, 0.06, 'triangle', 0.045);
  }

  function playShearDash() {
    tone(280, 980, 0.13, 'sawtooth', 0.075);
    tone(520, 1400, 0.11, 'sine', 0.05, 0.02);
  }

  function playParry(chain = 1) {
    const pitch = Math.min(1800, 740 + chain * 90);
    tone(pitch, pitch * 1.45, 0.14, 'sine', 0.085);
    tone(420, 960, 0.1, 'triangle', 0.06);
  }

  function playGraze(mult = 1) {
    const audio = ensureContext();
    if (!audio || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (now - lastGrazeTime < 0.09) return;
    lastGrazeTime = now;
    const base = Math.min(1400, 540 + mult * 38);
    tone(base, base * 1.24, 0.045, 'sine', 0.032);
  }

  function playEnemyDown(closeCall = false, mult = 1) {
    const base = closeCall ? 380 : 260;
    tone(base, 92, 0.13, 'square', 0.065);
    if (closeCall) {
      tone(740 + mult * 24, 1180, 0.1, 'triangle', 0.055, 0.015);
    }
  }

  function playShardPickup() {
    tone(880, 1320, 0.06, 'sine', 0.04);
  }

  function playLaserCharge() {
    tone(220, 660, 0.24, 'sawtooth', 0.035);
  }

  function playLaserFire() {
    tone(560, 110, 0.2, 'sawtooth', 0.085);
  }

  function playPlayerHit() {
    tone(210, 58, 0.28, 'sawtooth', 0.12);
    tone(140, 48, 0.32, 'square', 0.08, 0.03);
  }

  function playWaveStart(wave) {
    const root = 330 + ((wave - 1) % 5) * 44;
    tone(root, root * 1.25, 0.12, 'triangle', 0.06, 0);
    tone(root * 1.5, root * 2, 0.16, 'triangle', 0.065, 0.09);
  }

  function playGameOver() {
    tone(320, 180, 0.18, 'sawtooth', 0.09, 0);
    tone(220, 95, 0.26, 'sawtooth', 0.09, 0.14);
    tone(140, 52, 0.38, 'triangle', 0.09, 0.3);
  }

  return {
    unlock,
    toggleMute,
    isMuted,
    playShot,
    playShearDash,
    playParry,
    playGraze,
    playEnemyDown,
    playShardPickup,
    playLaserCharge,
    playLaserFire,
    playPlayerHit,
    playWaveStart,
    playGameOver,
  };
}
