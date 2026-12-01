export const ARENA = {
  width: 1280,
  height: 800,
  hudHeight: 74,
  footerHeight: 24,
  margin: 26,
  playLeft: 26,
  playRight: 1254,
  playTop: 84,
  playBottom: 770,
  centerX: 640,
  centerY: 427,
};

export const FIXED_DT = 1 / 60;

export const SCREEN_STATE = {
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
};

export const PALETTE = {
  bgDeep: '#0A0D16',
  bgCenter: '#11182A',
  gridLine: '#1A243B',
  gridAccent: '#253352',
  bezelDark: '#121826',
  bezelEdge: '#36466B',
  hudPanel: 'rgba(10, 14, 24, 0.92)',
  ink: '#05070C',
  ivory: '#F7FAFC',
  slateText: '#9DB0CE',
  playerCyan: '#18F2D6',
  playerCore: '#E8FFF9',
  playerBlade: '#6BFFF0',
  threatRed: '#FF2B55',
  threatOrange: '#FF6A1A',
  threatCore: '#FFF7EE',
  gold: '#FFD028',
  amber: '#FF9E1B',
  grazeSpark: '#FFE478',
  fatalPulse: '#FF1E4D',
};

export const PLAYER_CONFIG = {
  radius: 13,
  grazeRadius: 64,
  moveSpeed: 395,
  accel: 2800,
  drag: 11,
  fireInterval: 0.105,
  bulletSpeed: 1020,
  dashSpeed: 1120,
  dashDuration: 0.155,
  dashCooldown: 1.35,
  dashHitRadius: 36,
  parryRadius: 74,
  invulnDuration: 1.65,
  startingLives: 3,
  startingCredits: 3,
  pointBlankRange: 180,
};

export const SCORING = {
  maxMultiplier: 16,
  multiplierDecayDelay: 1.45,
  multiplierDecayRate: 1.4,
  grazeTickInterval: 0.14,
  grazeBasePoints: 18,
  grazeMultGain: 0.22,
  grazeChargeGain: 0.24,
  parryBasePoints: 120,
  parryMultGain: 0.55,
  shardBasePoints: 65,
  ringBonusPoints: 320,
  closeCallFactor: 2,
  storageKey: 'solar_shear_best_score_v1',
};
