// Side panel, hint bar, depth banner, floating messages and the win screen.
// All HUD type is 20px or larger in logical units so it stays readable when
// the 1280x720 frame is shrunk for a screenshot contact sheet.

import { ARENA, CELL_PIXELS, COLORS, DEPTHS, HINT_BAR, PANEL, TOTAL_PEARLS } from './config.js';
import { floodProgress } from './flood.js';
import { drawMinimap } from './minimap.js';

export const FONT_STACK = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function gauge(ctx, x, y, width, label, fraction, fillColor, valueText) {
  text(ctx, label, x, y, 20, COLORS.muted, 'left', 700);
  text(ctx, valueText, x + width, y, 20, COLORS.ink, 'right', 700);
  ctx.fillStyle = '#0a141f';
  roundedRect(ctx, x, y + 14, width, 16, 8);
  ctx.fill();
  const filled = Math.max(0, Math.min(1, fraction)) * (width - 4);
  if (filled > 2) {
    ctx.fillStyle = fillColor;
    roundedRect(ctx, x + 2, y + 16, filled, 12, 6);
    ctx.fill();
  }
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  roundedRect(ctx, x, y + 14, width, 16, 8);
  ctx.stroke();
}

export function drawPanel(ctx, state, timeSeconds) {
  ctx.fillStyle = COLORS.panel;
  roundedRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  const left = PANEL.x + 20;
  const innerWidth = PANEL.width - 40;
  // Title auto-fits the space left of the SOUND button so the two can never
  // collide, whatever font the browser substitutes.
  const title = "THE SLUICEKEEPER'S ESCAPE";
  const titleMaxWidth = PANEL.x + PANEL.width - 112 - 12 - left;
  let titleSize = 17;
  ctx.font = `800 ${titleSize}px ${FONT_STACK}`;
  const titleWidth = ctx.measureText(title).width;
  if (titleWidth > titleMaxWidth) titleSize = Math.max(12, Math.floor(titleSize * titleMaxWidth / titleWidth));
  text(ctx, title, left, PANEL.y + 30, titleSize, COLORS.gold, 'left', 800);
  text(ctx, 'Reach the golden EXIT door', left, PANEL.y + 62, 22, COLORS.ink, 'left', 700);
  text(ctx, 'Outrun the rising flood!', left, PANEL.y + 90, 21, '#57b6ff', 'left', 700);

  text(ctx, 'MAP — fills as you explore', left, PANEL.y + 120, 20, COLORS.muted, 'left', 700);
  drawMinimap(ctx, state, left, PANEL.y + 132, innerWidth, 178, timeSeconds);
  // Legend: the only labels the icons need. Crimson keeper, golden exit,
  // violet sentry, pink pearl — four colours, four jobs, no confusion.
  const legendDot = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  };
  legendDot(left + 9, PANEL.y + 330, COLORS.cloak);
  text(ctx, 'crimson = you', left + 26, PANEL.y + 331, 20, COLORS.ink, 'left', 700);
  legendDot(left + 178, PANEL.y + 330, COLORS.gold);
  text(ctx, 'gold = exit', left + 195, PANEL.y + 331, 20, COLORS.ink, 'left', 700);
  legendDot(left + 9, PANEL.y + 360, COLORS.sentry);
  text(ctx, 'violet = tide sentry, steals oil!', left + 26, PANEL.y + 361, 19, '#e3b3ff', 'left', 700);

  const statsY = PANEL.y + 388;
  const colWidth = innerWidth / 2;
  const stat = (label, value, col, row) => {
    text(ctx, label, left + col * colWidth, statsY + row * 44, 18, COLORS.muted, 'left', 700);
    text(ctx, value, left + col * colWidth, statsY + row * 44 + 23, 26, COLORS.ink, 'left', 800);
  };
  stat('TIME', formatTime(state.timer), 0, 0);
  stat('STEPS', String(state.steps), 1, 0);
  stat('DEPTH', `${state.depthIndex + 1} / ${DEPTHS.length}`, 0, 1);
  stat('PEARLS', `${state.pearlsCollected} / ${TOTAL_PEARLS}`, 1, 1);
  stat('BRASS KEY', state.hasKey ? 'YES' : '—', 0, 2);
  stat('SENTRIES', String(state.sentries.length), 1, 2);

  gauge(ctx, left, PANEL.y + 516, innerWidth, 'LANTERN OIL', state.oil / 100,
    state.oil < 25 ? COLORS.danger : COLORS.oil, `${Math.round(state.oil)}%`);
  const flood = floodProgress(state.flood);
  gauge(ctx, left, PANEL.y + 566, innerWidth, 'FLOOD', flood,
    flood > 0.72 ? COLORS.danger : '#2f8fe0',
    state.flood.graceSeconds > 0 ? 'rising soon' : `${Math.round(flood * 100)}%`);

  // Mute button (clickable; rect shared with the boot code via state.ui).
  const mute = { x: PANEL.x + PANEL.width - 112, y: PANEL.y + 12, width: 96, height: 34 };
  state.ui.muteRect = mute;
  ctx.fillStyle = '#0a141f';
  roundedRect(ctx, mute.x, mute.y, mute.width, mute.height, 9);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  text(ctx, state.muted ? 'SOUND OFF' : 'SOUND ON', mute.x + mute.width / 2, mute.y + mute.height / 2,
    17, COLORS.muted, 'center', 700);
}

export function drawHintBar(ctx) {
  ctx.fillStyle = '#13202e';
  roundedRect(ctx, HINT_BAR.x, HINT_BAR.y, HINT_BAR.width, HINT_BAR.height, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx,
    'Move: WASD / Arrows or click    Shift: sprint    E: key / valve    Dodge violet tide sentries — they steal oil!',
    HINT_BAR.x + HINT_BAR.width / 2, HINT_BAR.y + HINT_BAR.height / 2 + 1, 21, COLORS.ink, 'center', 650);
}

export function drawDepthBanner(ctx, state, arena) {
  if (!state.banner || state.bannerAlpha <= 0) return;
  const width = 520;
  const height = 76;
  // Pick a corner/edge slot that covers neither the keeper, nor the exit
  // door, nor the compass arrow; cached per banner so it never jumps around
  // while fading. The keeper starts low and the exit sits high, so one of
  // the six slots is always clear of all three.
  if (state.bannerSlotFor !== state.banner) {
    state.bannerSlotFor = state.banner;
    const toScreen = (wx, wy) => ({
      x: arena.x + wx * CELL_PIXELS - state.camera.x,
      y: arena.y + wy * CELL_PIXELS - state.camera.y,
    });
    const keeper = toScreen(state.player.x, state.player.y);
    const exit = toScreen(state.exit.x + 0.5, state.exit.y + 0.5);
    const compass = {
      x: Math.max(arena.x + 44, Math.min(arena.x + arena.width - 44, exit.x)),
      y: Math.max(arena.y + 44, Math.min(arena.y + arena.height - 44, exit.y)),
    };
    const slots = [
      { x: arena.x + 14, y: arena.y + arena.height - height - 14 },
      { x: arena.x + arena.width - width - 14, y: arena.y + arena.height - height - 14 },
      { x: arena.x + (arena.width - width) / 2, y: arena.y + arena.height - height - 14 },
      { x: arena.x + 14, y: arena.y + 14 },
      { x: arena.x + arena.width - width - 14, y: arena.y + 14 },
      { x: arena.x + (arena.width - width) / 2, y: arena.y + 14 },
    ];
    const coverCost = (slot, point, pad) => (
      point.x > slot.x - pad && point.x < slot.x + width + pad
      && point.y > slot.y - pad && point.y < slot.y + height + pad ? 1 : 0
    );
    let best = slots[0];
    let bestCost = Infinity;
    for (const slot of slots) {
      const cost = coverCost(slot, keeper, 46) * 4
        + coverCost(slot, exit, 52) * 3
        + coverCost(slot, compass, 52) * 3;
      if (cost < bestCost) {
        bestCost = cost;
        best = slot;
      }
    }
    state.bannerSlot = best;
  }
  const { x, y } = state.bannerSlot;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.bannerAlpha);
  ctx.fillStyle = 'rgba(10, 22, 34, 0.88)';
  roundedRect(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, state.banner.title, x + width / 2, y + 28, 30, COLORS.gold, 'center', 800);
  text(ctx, state.banner.subtitle, x + width / 2, y + 58, 20, COLORS.ink, 'center', 600);
  ctx.restore();
}

export function drawFloaters(ctx, state, worldToScreen) {
  for (const floater of state.floaters) {
    const point = worldToScreen(floater.x, floater.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, floater.life));
    ctx.font = `700 21px ${FONT_STACK}`;
    const width = ctx.measureText(floater.text).width + 24;
    // Keep the whole pill inside the arena, even at the maze edges.
    const cx = Math.max(ARENA.x + width / 2 + 4,
      Math.min(ARENA.x + ARENA.width - width / 2 - 4, point.x));
    const cy = Math.max(ARENA.y + 22, Math.min(ARENA.y + ARENA.height - 22, point.y));
    ctx.fillStyle = 'rgba(10, 22, 34, 0.85)';
    roundedRect(ctx, cx - width / 2, cy - 18, width, 36, 9);
    ctx.fill();
    text(ctx, floater.text, cx, cy + 1, 21, floater.color || COLORS.ink, 'center', 700);
    ctx.restore();
  }
}

export function starsForTime(totalSeconds) {
  if (totalSeconds <= 430) return 3; // five depths now, not three
  if (totalSeconds <= 680) return 2;
  return 1;
}

// The dawn the keeper climbs into: gradient sky, rising sun, calm sea, the
// sluice tower silhouette and the little crimson keeper on the shore. The
// finish lands as a place, not a generic card.
function drawDawnScene(ctx, x, y, width, height, timeSeconds) {
  ctx.save();
  roundedRect(ctx, x, y, width, height, 12);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + height);
  sky.addColorStop(0, '#2b3a6e');
  sky.addColorStop(0.45, '#c65d7b');
  sky.addColorStop(0.75, '#ffb26b');
  sky.addColorStop(1, '#ffe3a3');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, width, height);
  // Sun with rays, low over the water.
  const sunX = x + width * 0.68;
  const sunY = y + height * 0.72;
  ctx.fillStyle = 'rgba(255, 214, 110, 0.35)';
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + timeSeconds * 0.05;
    ctx.beginPath();
    ctx.moveTo(sunX, sunY);
    ctx.lineTo(sunX + Math.cos(angle - 0.09) * 92, sunY + Math.sin(angle - 0.09) * 92);
    ctx.lineTo(sunX + Math.cos(angle + 0.09) * 92, sunY + Math.sin(angle + 0.09) * 92);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  // Sea.
  const seaY = y + height * 0.74;
  const sea = ctx.createLinearGradient(0, seaY, 0, y + height);
  sea.addColorStop(0, '#e88ca0');
  sea.addColorStop(1, '#1d4e6e');
  ctx.fillStyle = sea;
  ctx.fillRect(x, seaY, width, height * 0.26);
  ctx.strokeStyle = 'rgba(255, 243, 196, 0.75)';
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
  // Sluice tower silhouette on the left shore.
  ctx.fillStyle = '#16283a';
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
  ctx.strokeStyle = 'rgba(22, 40, 58, 0.8)';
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
  ctx.fillStyle = 'rgba(6, 12, 22, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  const card = { x: 320, y: 96, width: 640, height: 500 };
  ctx.fillStyle = '#16283a';
  roundedRect(ctx, card.x, card.y, card.width, card.height, 18);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  const centre = card.x + card.width / 2;
  drawDawnScene(ctx, card.x + 26, card.y + 22, card.width - 52, 168, timeSeconds);
  text(ctx, 'YOU ESCAPED THE TIDE!', centre, card.y + 224, 38, COLORS.gold, 'center', 800);
  text(ctx, 'Five depths below, the crimson keeper greets the dawn.', centre, card.y + 258, 20, COLORS.muted, 'center', 600);

  const stars = starsForTime(state.timer);
  for (let i = 0; i < 3; i += 1) {
    const sx = centre + (i - 1) * 92;
    const sy = card.y + 302;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(timeSeconds * 2 + i) * 0.08);
    ctx.fillStyle = i < stars ? COLORS.gold : '#33475c';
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
    ctx.restore();
  }

  // Stats count up over the first second of the win screen.
  const reveal = state.frozen ? 1 : Math.min(1, state.winAge / 1.1);
  const shown = (value) => Math.round(value * reveal);
  const rows = [
    ['Total time', formatTime(state.timer * reveal)],
    ['Steps taken', String(shown(state.steps))],
    ['Tide pearls', `${shown(state.pearlsCollected)} / ${TOTAL_PEARLS}`],
    ['Sentry steals', String(shown(state.sentryHits))],
  ];
  rows.forEach(([label, value], i) => {
    const colX = card.x + 56 + (i % 2) * 300;
    const y = card.y + 352 + Math.floor(i / 2) * 44;
    text(ctx, label, colX, y, 21, COLORS.muted, 'left', 650);
    text(ctx, value, colX + 252, y, 26, COLORS.ink, 'right', 800);
  });

  const button = { x: centre - 150, y: card.y + 436, width: 300, height: 50 };
  state.ui.playAgainRect = button;
  ctx.fillStyle = COLORS.cloak;
  roundedRect(ctx, button.x, button.y, button.width, button.height, 12);
  ctx.fill();
  text(ctx, 'PLAY AGAIN  (R)', centre, button.y + button.height / 2 + 1, 25, '#ffffff', 'center', 800);
}

export function drawPauseOverlay(ctx, arena) {
  ctx.fillStyle = 'rgba(6, 12, 22, 0.55)';
  ctx.fillRect(arena.x, arena.y, arena.width, arena.height);
  text(ctx, 'PAUSED', arena.x + arena.width / 2, arena.y + arena.height / 2 - 18, 44, COLORS.ink, 'center', 800);
  text(ctx, 'Press P to keep escaping', arena.x + arena.width / 2, arena.y + arena.height / 2 + 26, 22, COLORS.muted, 'center', 600);
}
