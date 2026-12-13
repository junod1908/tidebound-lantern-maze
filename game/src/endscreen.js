// End screens: the dawn tally card when the keeper escapes, and pause.
// The finish is a place, not a generic card — sunrise over calm water, the
// sluice tower, the crimson keeper with lantern raised — then stars and the
// counted run: time, steps, pearls and sentry steals.

import { COLORS, TOTAL_PEARLS } from './config.js';
import { formatTime, hudText, roundedRect } from './hud.js';

export function starsForTime(totalSeconds) {
  if (totalSeconds <= 430) return 3;
  if (totalSeconds <= 680) return 2;
  return 1;
}

function drawDawnScene(ctx, x, y, width, height, timeSeconds) {
  ctx.save();
  roundedRect(ctx, x, y, width, height, 12);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + height);
  sky.addColorStop(0, '#7dd3fc');
  sky.addColorStop(0.45, '#fda4af');
  sky.addColorStop(0.75, '#fdba74');
  sky.addColorStop(1, '#fde68a');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, width, height);
  // Sun with slow rays, low over the water.
  const sunX = x + width * 0.68;
  const sunY = y + height * 0.72;
  ctx.fillStyle = 'rgba(255, 214, 110, 0.4)';
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + timeSeconds * 0.05;
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(sunX + Math.cos(angle - 0.09) * 96, sunY + Math.sin(angle - 0.09) * 96);
    ctx.lineTo(sunX + Math.cos(angle + 0.09) * 96, sunY + Math.sin(angle + 0.09) * 96);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 31, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Calm sea with sun glitter.
  const seaY = y + height * 0.74;
  const sea = ctx.createLinearGradient(0, seaY, 0, y + height);
  sea.addColorStop(0, '#f9a8d4');
  sea.addColorStop(1, '#38bdf8');
  ctx.fillStyle = sea;
  ctx.fillRect(x, seaY, width, height * 0.26);
  ctx.strokeStyle = 'rgba(255, 247, 214, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i += 1) {
    const ry = seaY + 7 + i * 5.5;
    const wobble = Math.sin(timeSeconds * 2 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(sunX - 34 + wobble, ry);
    ctx.lineTo(sunX + 34 - wobble, ry);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // Sluice tower on the left shore.
  ctx.fillStyle = '#0f6b7a';
  ctx.beginPath();
  ctx.moveTo(x, y + height);
  ctx.lineTo(x, seaY + 6);
  ctx.quadraticCurveTo(x + width * 0.22, seaY - 4, x + width * 0.34, y + height);
  ctx.closePath();
  ctx.fill();
  const towerX = x + width * 0.13;
  ctx.fillRect(towerX - 17, y + height * 0.30, 34, height * 0.46);
  ctx.beginPath();
  ctx.moveTo(towerX - 23, y + height * 0.30);
  ctx.lineTo(towerX, y + height * 0.13);
  ctx.lineTo(towerX + 23, y + height * 0.30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76e';
  ctx.fillRect(towerX - 6, y + height * 0.38, 12, 16); // lit tower window
  // The crimson keeper, lantern raised to the dawn.
  const kx = x + width * 0.30;
  const ky = seaY + 16;
  ctx.fillStyle = COLORS.cloak;
  ctx.beginPath();
  ctx.moveTo(kx - 11, ky + 22);
  ctx.quadraticCurveTo(kx - 12, ky - 8, kx - 6, ky - 14);
  ctx.lineTo(kx + 6, ky - 14);
  ctx.quadraticCurveTo(kx + 12, ky - 8, kx + 11, ky + 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.cloakDark;
  ctx.beginPath();
  ctx.arc(kx, ky - 17, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe3c2';
  ctx.beginPath();
  ctx.arc(kx, ky - 15, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.cloakDark;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(kx + 7, ky - 6);
  ctx.lineTo(kx + 19, ky - 18);
  ctx.stroke();
  const lampGlow = ctx.createRadialGradient(kx + 22, ky - 20, 2, kx + 22, ky - 20, 30);
  lampGlow.addColorStop(0, 'rgba(255, 214, 110, 0.85)');
  lampGlow.addColorStop(1, 'rgba(255, 214, 110, 0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(kx - 8, ky - 50, 60, 60);
  ctx.fillStyle = '#ffd76e';
  ctx.fillRect(kx + 17, ky - 26, 10, 13);
  // Birds.
  ctx.strokeStyle = 'rgba(15, 107, 122, 0.85)';
  ctx.lineWidth = 2.2;
  for (const [bx, by, s] of [[0.44, 0.22, 9], [0.52, 0.16, 7], [0.38, 0.30, 6]]) {
    const px = x + width * bx + Math.sin(timeSeconds * 0.7 + bx * 9) * 5;
    const py = y + height * by;
    ctx.beginPath();
    ctx.moveTo(px - s, py);
    ctx.quadraticCurveTo(px - s / 2, py - s * 0.55, px, py);
    ctx.quadraticCurveTo(px + s / 2, py - s * 0.55, px + s, py);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWinScreen(ctx, state, timeSeconds) {
  ctx.fillStyle = 'rgba(56, 120, 160, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  const card = { x: 320, y: 92, width: 640, height: 508 };
  ctx.fillStyle = '#fff8e8';
  roundedRect(ctx, card.x, card.y, card.width, card.height, 18);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 4;
  ctx.stroke();
  const centre = card.x + card.width / 2;
  drawDawnScene(ctx, card.x + 26, card.y + 22, card.width - 52, 168, timeSeconds);
  hudText(ctx, 'YOU ESCAPED THE TIDE!', centre, card.y + 226, 39, COLORS.cloakDark, 'center', 800);
  hudText(ctx, 'Five depths below, the crimson keeper greets the dawn.',
    centre, card.y + 260, 20, COLORS.muted, 'center', 600);

  const stars = starsForTime(state.timer);
  for (let i = 0; i < 3; i += 1) {
    const sx = centre + (i - 1) * 92;
    const sy = card.y + 304;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(timeSeconds * 2 + i) * 0.08);
    ctx.fillStyle = i < stars ? COLORS.gold : '#e7dcc3';
    ctx.strokeStyle = i < stars ? COLORS.goldDark : '#cbbd97';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let point = 0; point < 10; point += 1) {
      const radius = point % 2 === 0 ? 27 : 12;
      const angle = -Math.PI / 2 + (point * Math.PI) / 5;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (point === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Stats count up over the first second of the win screen.
  const reveal = Math.min(1, state.winAge / 1.1);
  const shown = (value) => Math.round(value * reveal);
  const rows = [
    ['Total time', formatTime(state.timer * reveal)],
    ['Steps taken', String(shown(state.steps))],
    ['Tide pearls', `${shown(state.pearlsCollected)} / ${TOTAL_PEARLS}`],
    ['Sentry steals', String(shown(state.sentryHits))],
  ];
  rows.forEach(([label, value], i) => {
    const colX = card.x + 56 + (i % 2) * 300;
    const y = card.y + 356 + Math.floor(i / 2) * 44;
    hudText(ctx, label, colX, y, 21, COLORS.muted, 'left', 650);
    hudText(ctx, value, colX + 252, y, 26, COLORS.ink, 'right', 800);
  });

  const button = { x: centre - 150, y: card.y + 442, width: 300, height: 50 };
  state.ui.playAgainRect = button;
  ctx.fillStyle = COLORS.cloak;
  roundedRect(ctx, button.x, button.y, button.width, button.height, 12);
  ctx.fill();
  hudText(ctx, 'PLAY AGAIN  (R)', centre, button.y + button.height / 2 + 1, 25, '#ffffff', 'center', 800);
}

export function drawPauseOverlay(ctx, arena) {
  ctx.fillStyle = 'rgba(255, 248, 232, 0.72)';
  ctx.fillRect(arena.x, arena.y, arena.width, arena.height);
  hudText(ctx, 'PAUSED', arena.x + arena.width / 2, arena.y + arena.height / 2 - 18, 46, COLORS.ink, 'center', 800);
  hudText(ctx, 'Press P to keep escaping', arena.x + arena.width / 2, arena.y + arena.height / 2 + 28, 22, COLORS.muted, 'center', 600);
}
