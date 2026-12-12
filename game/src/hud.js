// Side panel, hint bar, depth banner, floating messages and the win screen.
// All HUD type is 20px or larger in logical units so it stays readable when
// the 1280x720 frame is shrunk for a screenshot contact sheet.

import { ARENA, CELL_PIXELS, COLORS, HINT_BAR, PANEL } from './config.js';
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

  text(ctx, 'MAP — fills as you explore', left, PANEL.y + 126, 20, COLORS.muted, 'left', 700);
  drawMinimap(ctx, state, left, PANEL.y + 140, innerWidth, 216, timeSeconds);
  text(ctx, 'orange = you    gold = exit', left, PANEL.y + 372, 19, COLORS.muted, 'left', 600);

  const statsY = PANEL.y + 406;
  const colWidth = innerWidth / 2;
  const stat = (label, value, col, row) => {
    text(ctx, label, left + col * colWidth, statsY + row * 52, 19, COLORS.muted, 'left', 700);
    text(ctx, value, left + col * colWidth, statsY + row * 52 + 26, 27, COLORS.ink, 'left', 800);
  };
  stat('TIME', formatTime(state.timer), 0, 0);
  stat('STEPS', String(state.steps), 1, 0);
  stat('DEPTH', `${state.depthIndex + 1} / 3`, 0, 1);
  stat('BRASS KEY', state.hasKey ? 'YES' : '—', 1, 1);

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
    'Move: WASD / Arrows or click a corridor    Shift: sprint    E: use key / valve    Reach the golden door before the flood!',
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
  if (totalSeconds <= 260) return 3;
  if (totalSeconds <= 400) return 2;
  return 1;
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
  text(ctx, 'YOU ESCAPED THE TIDE!', centre, card.y + 58, 40, COLORS.gold, 'center', 800);
  text(ctx, 'The lantern keeper climbs into dry morning light.', centre, card.y + 98, 21, COLORS.muted, 'center', 600);

  const stars = starsForTime(state.timer);
  for (let i = 0; i < 3; i += 1) {
    const sx = centre + (i - 1) * 92;
    const sy = card.y + 158;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(timeSeconds * 2 + i) * 0.08);
    ctx.fillStyle = i < stars ? COLORS.gold : '#33475c';
    ctx.beginPath();
    for (let point = 0; point < 10; point += 1) {
      const radius = point % 2 === 0 ? 34 : 15;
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
    ['Oil bottles found', String(shown(state.bottles))],
    ['Times swept back', String(shown(state.sweeps))],
  ];
  rows.forEach(([label, value], i) => {
    const y = card.y + 232 + i * 46;
    text(ctx, label, card.x + 110, y, 24, COLORS.muted, 'left', 650);
    text(ctx, value, card.x + card.width - 110, y, 28, COLORS.ink, 'right', 800);
  });

  const button = { x: centre - 150, y: card.y + 428, width: 300, height: 54 };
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
