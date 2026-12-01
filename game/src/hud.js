import { ARENA, PALETTE, PLAYER_CONFIG, SCORING, SCREEN_STATE } from './constants.js';

function formatScore(value) {
  return Math.floor(value).toLocaleString('en-US').padStart(6, '0');
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawShieldEmblem(ctx, x, y, active) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(10, -6);
  ctx.lineTo(8, 5);
  ctx.lineTo(0, 12);
  ctx.lineTo(-8, 5);
  ctx.lineTo(-10, -6);
  ctx.closePath();

  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  if (active) {
    ctx.fillStyle = PALETTE.playerCyan;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ivory;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1B2235';
    ctx.fill();
    ctx.strokeStyle = '#4B5B7E';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawArcadeHud(ctx, state, isMuted = false) {
  ctx.save();

  // Top Header Backdrop
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(0, 0, ARENA.width, ARENA.hudHeight);
  ctx.fillStyle = PALETTE.bezelEdge;
  ctx.fillRect(0, ARENA.hudHeight - 2, ARENA.width, 2);

  // ---- TOP-LEFT: SCORE, HI-SCORE, RISK MULTIPLIER ----
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  ctx.font = '800 11px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.slateText;
  ctx.fillText('SCORE', 26, 9);
  ctx.fillText('HI-SCORE', 202, 9);

  ctx.font = '900 30px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText(formatScore(state.score), 26, 24);

  ctx.font = '800 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(formatScore(state.highScore), 202, 30);

  // Risk Multiplier Pill
  const multVal = Math.max(1, Math.round(state.multiplier * 10) / 10);
  const multColor = multVal >= 10 ? PALETTE.threatOrange : multVal >= 4 ? PALETTE.gold : PALETTE.playerCyan;
  drawRoundedRect(ctx, 326, 13, 126, 46, 8);
  ctx.fillStyle = '#151D31';
  ctx.fill();
  ctx.strokeStyle = multColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '900 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = multColor;
  ctx.textAlign = 'center';
  ctx.fillText(`×${multVal.toFixed(1)} RISK`, 389, 20);

  // Multiplier bar
  const multFrac = Math.min(1, (state.multiplier - 1) / (SCORING.maxMultiplier - 1));
  ctx.fillStyle = '#090D16';
  ctx.fillRect(338, 46, 102, 6);
  ctx.fillStyle = multColor;
  ctx.fillRect(338, 46, Math.max(6, Math.round(102 * multFrac)), 6);

  // ---- TOP-CENTER: WAVE NUMBER & PROGRESS ----
  const waveBoxW = 286;
  const waveBoxX = ARENA.centerX - waveBoxW * 0.5;
  drawRoundedRect(ctx, waveBoxX, 10, waveBoxW, 52, 9);
  ctx.fillStyle = '#151E33';
  ctx.fill();
  ctx.strokeStyle = state.wave % 5 === 0 ? PALETTE.threatRed : PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 19px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.ivory;
  const waveNum = String(state.wave).padStart(2, '0');
  ctx.fillText(`WAVE ${waveNum} · ${state.waveTitle}`, ARENA.centerX, 18);

  const boss = state.enemies.find((e) => e.type === 'WARDEN_BOSS');
  if (boss) {
    const bossFrac = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = '#080C15';
    ctx.fillRect(waveBoxX + 20, 46, waveBoxW - 40, 8);
    ctx.fillStyle = PALETTE.threatRed;
    ctx.fillRect(waveBoxX + 20, 46, Math.round((waveBoxW - 40) * bossFrac), 8);
  } else {
    const total = Math.max(1, state.waveTotalEnemies);
    const prog = Math.min(1, state.waveClearedEnemies / total);
    ctx.fillStyle = '#080C15';
    ctx.fillRect(waveBoxX + 20, 46, waveBoxW - 40, 8);
    ctx.fillStyle = PALETTE.playerCyan;
    ctx.fillRect(waveBoxX + 20, 46, Math.round((waveBoxW - 40) * prog), 8);
  }

  // ---- TOP-RIGHT: LIVES, CREDITS, SHEAR CHARGE ----
  ctx.textAlign = 'left';
  ctx.font = '800 11px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.slateText;
  ctx.fillText('SHEAR DASH', 842, 9);

  const dashReady = state.player.dashCooldown <= 0;
  const dashFrac = dashReady ? 1 : 1 - Math.min(1, state.player.dashCooldown / PLAYER_CONFIG.dashCooldown);
  drawRoundedRect(ctx, 842, 26, 134, 24, 6);
  ctx.fillStyle = '#151D31';
  ctx.fill();
  ctx.fillStyle = dashReady ? PALETTE.playerCyan : PALETTE.amber;
  ctx.fillRect(845, 29, Math.round(128 * dashFrac), 18);

  ctx.textAlign = 'center';
  ctx.font = '900 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = dashReady ? PALETTE.ink : PALETTE.ivory;
  ctx.fillText(dashReady ? 'READY [SPACE]' : 'CHARGING', 909, 32);

  // Lives icons + Credits corner counter
  ctx.textAlign = 'left';
  ctx.font = '800 11px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.slateText;
  ctx.fillText('LIVES', 1002, 9);

  for (let i = 0; i < state.maxLives; i += 1) {
    drawShieldEmblem(ctx, 1018 + i * 32, 41, i < state.lives);
  }

  ctx.textAlign = 'right';
  ctx.font = '800 11px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.slateText;
  ctx.fillText('CREDITS', ARENA.width - 26, 9);

  ctx.font = '900 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`CR ${String(state.credits).padStart(2, '0')}`, ARENA.width - 26, 28);

  // Sound badge next to credits
  ctx.font = '700 10px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = isMuted ? PALETTE.threatOrange : PALETTE.slateText;
  ctx.fillText(isMuted ? '[M] MUTED' : '[M] SFX ON', ARENA.width - 26, 56);

  // Bottom control ribbon (subtle, non-intrusive)
  ctx.fillStyle = 'rgba(7, 10, 18, 0.78)';
  ctx.fillRect(0, ARENA.height - ARENA.footerHeight, ARENA.width, ARENA.footerHeight);
  ctx.textAlign = 'center';
  ctx.font = '700 11px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.slateText;
  ctx.fillText(
    'WASD / ARROWS MOVE  ·  MOUSE AIM  ·  L-CLICK FIRE  ·  SPACE / R-CLICK SHEAR PARRY  ·  R INSTANT RESTART  ·  P PAUSE',
    ARENA.centerX,
    ARENA.height - 17
  );

  // Transient Wave Banner or Non-Fatal Hit Callout
  if (state.screen === SCREEN_STATE.PLAYING) {
    if (state.lastHitBanner) {
      ctx.save();
      drawRoundedRect(ctx, ARENA.centerX - 190, ARENA.playTop + 14, 380, 34, 8);
      ctx.fillStyle = 'rgba(255, 43, 85, 0.92)';
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '900 15px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = PALETTE.ivory;
      ctx.fillText(state.lastHitBanner.text.toUpperCase(), ARENA.centerX, ARENA.playTop + 23);
      ctx.restore();
    } else if (state.waveBannerTimer > 0) {
      const alpha = Math.min(1, state.waveBannerTimer * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      drawRoundedRect(ctx, ARENA.centerX - 210, ARENA.playTop + 18, 420, 44, 10);
      ctx.fillStyle = 'rgba(13, 19, 34, 0.9)';
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '900 21px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`WAVE ${waveNum} — ${state.waveTitle}`, ARENA.centerX, ARENA.playTop + 29);
      ctx.restore();
    }
  }

  ctx.restore();
}

export function drawTitleOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 18, 0.56)';
  ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);

  const cardW = 868;
  const cardH = 434;
  const x = ARENA.centerX - cardW * 0.5;
  const y = ARENA.centerY - cardH * 0.5 + 8;

  drawRoundedRect(ctx, x, y, cardW, cardH, 16);
  ctx.fillStyle = 'rgba(12, 17, 30, 0.95)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  ctx.font = '900 13px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.playerCyan;
  ctx.fillText('ORIGINAL ARCADE ARENA  ·  ONE RULE TO MASTER', ARENA.centerX, y + 24);

  ctx.font = '900 64px system-ui, -apple-system, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText('SOLAR SHEAR', ARENA.centerX, y + 46);
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText('SOLAR SHEAR', ARENA.centerX, y + 46);

  ctx.font = '700 17px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('SKIM DANGER FOR ×16 RISK  ·  SHEAR THROUGH BULLETS TO PARRY', ARENA.centerX, y + 122);

  // 3 spacious, well-padded visual rule cards
  const rules = [
    {
      title: '1. MOVE & FIRE',
      accent: PALETTE.playerCyan,
      line1: 'WASD / Arrows + Mouse',
      line2: 'Left-Click fires Solar Bolts',
    },
    {
      title: '2. GRAZE FOR RISK',
      accent: PALETTE.gold,
      line1: 'Skim threats inside Halo',
      line2: 'Raises ×16 Risk + Dash charge',
    },
    {
      title: '3. SHEAR PARRY',
      accent: PALETTE.threatOrange,
      line1: 'Space / Right-Click lunges',
      line2: 'Shatters bullets & resets on kill',
    },
  ];

  const boxW = 256;
  const gap = 22;
  const startX = ARENA.centerX - (boxW * 3 + gap * 2) * 0.5;
  const boxY = y + 170;
  for (let i = 0; i < rules.length; i += 1) {
    const r = rules[i];
    const bx = startX + i * (boxW + gap);
    drawRoundedRect(ctx, bx, boxY, boxW, 124, 11);
    ctx.fillStyle = '#141D32';
    ctx.fill();
    ctx.strokeStyle = r.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Small geometric badge icon at top of card
    const iconX = bx + boxW * 0.5;
    const iconY = boxY + 26;
    ctx.beginPath();
    if (i === 0) {
      ctx.moveTo(iconX + 10, iconY);
      ctx.lineTo(iconX - 8, iconY - 8);
      ctx.lineTo(iconX - 4, iconY);
      ctx.lineTo(iconX - 8, iconY + 8);
      ctx.closePath();
    } else if (i === 1) {
      ctx.arc(iconX, iconY, 9, 0, Math.PI * 2);
    } else {
      ctx.moveTo(iconX - 10, iconY + 7);
      ctx.lineTo(iconX + 10, iconY - 7);
      ctx.lineTo(iconX + 3, iconY + 8);
      ctx.closePath();
    }
    ctx.fillStyle = r.accent;
    ctx.fill();

    ctx.font = '900 15px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = r.accent;
    ctx.fillText(r.title, bx + boxW * 0.5, boxY + 44);

    ctx.font = '700 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(r.line1, bx + boxW * 0.5, boxY + 72);
    ctx.fillStyle = PALETTE.slateText;
    ctx.fillText(r.line2, bx + boxW * 0.5, boxY + 95);
  }

  // Launch CTA button
  const btnW = 430;
  const btnH = 54;
  const btnX = ARENA.centerX - btnW * 0.5;
  const btnY = y + 330;
  drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 12);
  ctx.fillStyle = PALETTE.playerCyan;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = '900 20px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', ARENA.centerX, btnY + 16);

  ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = PALETTE.slateText;
  ctx.fillText(`CREDITS ${String(state.credits).padStart(2, '0')}  ·  BEST ${formatScore(state.highScore)}`, ARENA.centerX, y + 398);
  ctx.restore();
}

export function drawPausedOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 18, 0.72)';
  ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);

  drawRoundedRect(ctx, ARENA.centerX - 210, ARENA.centerY - 90, 420, 170, 14);
  ctx.fillStyle = '#111829';
  ctx.fill();
  ctx.strokeStyle = PALETTE.playerCyan;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '900 38px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText('PAUSED', ARENA.centerX, ARENA.centerY - 56);

  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('P / ESC RESUME   ·   R INSTANT RESTART', ARENA.centerX, ARENA.centerY + 12);
  ctx.restore();
}

export function drawDeathCallout(ctx, state) {
  const report = state.deathReport;
  if (!report) return;

  ctx.save();
  // Pulsing target ring directly over the exact fatal hit coordinates on the frozen arena
  const pulse = 24 + Math.sin(state.elapsed * 8) * 4;
  ctx.beginPath();
  ctx.arc(report.hx, report.hy, pulse, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(report.hx, report.hy, pulse, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.fatalPulse;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Crosshair ticks on the fatal source
  ctx.beginPath();
  ctx.moveTo(report.hx - 14, report.hy);
  ctx.lineTo(report.hx + 14, report.hy);
  ctx.moveTo(report.hx, report.hy - 14);
  ctx.lineTo(report.hx, report.hy + 14);
  ctx.strokeStyle = PALETTE.threatCore;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Tag near the fatal hit spot (placed so it stays inside the arena)
  const tagW = 246;
  const tagH = 30;
  const above = report.hy > ARENA.playTop + 80;
  const tagX = Math.max(ARENA.playLeft + 10, Math.min(ARENA.playRight - tagW - 10, report.hx - tagW * 0.5));
  const tagY = above ? report.hy - 56 : report.hy + 32;

  ctx.beginPath();
  ctx.setLineDash([4, 4]);
  ctx.moveTo(report.hx, report.hy);
  ctx.lineTo(tagX + tagW * 0.5, above ? tagY + tagH : tagY);
  ctx.strokeStyle = PALETTE.fatalPulse;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  drawRoundedRect(ctx, tagX, tagY, tagW, tagH, 7);
  ctx.fillStyle = PALETTE.fatalPulse;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText(`FATAL: ${report.sourceName.toUpperCase()}`, tagX + tagW * 0.5, tagY + tagH * 0.5);
  ctx.restore();
}

export function drawGameOverOverlay(ctx, state) {
  const report = state.deathReport;
  if (!report) return;

  ctx.save();
  // Soft vignette leaving frozen fatal hit visible around the plaque
  ctx.fillStyle = 'rgba(6, 9, 16, 0.58)';
  ctx.fillRect(0, ARENA.hudHeight, ARENA.width, ARENA.height - ARENA.hudHeight);

  // Draw the exact fatal-hit target callout over the vignette so cause-of-death pops immediately
  drawDeathCallout(ctx, state);

  const cardW = 590;
  const cardH = 396;
  const x = ARENA.centerX - cardW * 0.5;
  const y = ARENA.centerY - cardH * 0.5 + 14;

  drawRoundedRect(ctx, x, y, cardW, cardH, 16);
  ctx.fillStyle = 'rgba(11, 16, 29, 0.94)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.threatRed;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeText('GAME OVER', ARENA.centerX, y + 22);
  ctx.fillStyle = PALETTE.threatRed;
  ctx.fillText('GAME OVER', ARENA.centerX, y + 22);

  // Rank Grade Badge in top-right corner of card
  drawRoundedRect(ctx, x + cardW - 98, y + 20, 74, 54, 10);
  ctx.fillStyle = '#18223A';
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.slateText;
  ctx.fillText('RANK', x + cardW - 61, y + 26);
  ctx.font = '900 28px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(report.grade, x + cardW - 61, y + 39);

  // Final Score Display
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.slateText;
  ctx.fillText('FINAL SCORE', ARENA.centerX, y + 84);

  ctx.font = '900 50px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillText(formatScore(report.score), ARENA.centerX, y + 101);

  ctx.font = '800 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = PALETTE.gold;
  const newRecord = report.score >= report.bestScore && report.score > 0;
  ctx.fillText(
    newRecord ? `NEW BEST SCORE · ${formatScore(report.bestScore)}` : `BEST SCORE · ${formatScore(report.bestScore)}`,
    ARENA.centerX,
    y + 160
  );

  // Clear cause of death banner
  drawRoundedRect(ctx, x + 36, y + 190, cardW - 72, 38, 8);
  ctx.fillStyle = 'rgba(255, 43, 85, 0.18)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.threatRed;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.threatCore;
  ctx.fillText(`DEFEATED BY: ${report.sourceName.toUpperCase()}`, ARENA.centerX, y + 201);

  // 4-Stat Grid
  const stats = [
    { label: 'WAVE', value: `${String(report.wave).padStart(2, '0')}` },
    { label: 'MAX RISK', value: `×${report.maxMultiplier.toFixed(1)}` },
    { label: 'GRAZES', value: String(report.grazeCount) },
    { label: 'PARRIES', value: String(report.parryCount) },
  ];
  const statW = 120;
  const statGap = 14;
  const sxStart = ARENA.centerX - (statW * 4 + statGap * 3) * 0.5;
  for (let i = 0; i < stats.length; i += 1) {
    const bx = sxStart + i * (statW + statGap);
    drawRoundedRect(ctx, bx, y + 244, statW, 64, 9);
    ctx.fillStyle = '#151E34';
    ctx.fill();
    ctx.strokeStyle = '#2B3A5C';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '800 11px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = PALETTE.slateText;
    ctx.fillText(stats[i].label, bx + statW * 0.5, y + 255);

    ctx.font = '900 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(stats[i].value, bx + statW * 0.5, y + 275);
  }

  // Instant Restart CTA
  drawRoundedRect(ctx, ARENA.centerX - 205, y + 324, 410, 50, 11);
  ctx.fillStyle = PALETTE.playerCyan;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = '900 18px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('SPACE / R / CLICK — INSTANT RESTART', ARENA.centerX, y + 340);

  ctx.restore();
}
