// HUD: the slim side panel, hint bar, depth banner and floating messages.
// No legend — crimson keeper, gold EXIT and violet sentry explain
// themselves — so the panel spends its 300px on the map, a big TIME and
// STEPS, and the oil and flood gauges. Type stays large enough to read
// when the 1280x720 frame shrinks to a screenshot contact sheet.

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

export function hudText(ctx, value, x, y, size, color, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

// Shrink a line of type until it fits its slot, whatever font is substituted.
function fitSize(ctx, value, maxWidth, size, weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  const width = ctx.measureText(value).width;
  return width > maxWidth ? Math.max(12, Math.floor(size * maxWidth / width)) : size;
}

function gauge(ctx, x, y, width, label, fraction, fillColor, valueText) {
  hudText(ctx, label, x, y, 19, COLORS.muted, 'left', 700);
  hudText(ctx, valueText, x + width, y, 20, COLORS.ink, 'right', 800);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  roundedRect(ctx, x, y + 14, width, 17, 8);
  ctx.fill();
  const filled = Math.max(0, Math.min(1, fraction)) * (width - 4);
  if (filled > 2) {
    ctx.fillStyle = fillColor;
    roundedRect(ctx, x + 2, y + 16, filled, 13, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    roundedRect(ctx, x + 2, y + 16, filled, 5, 3);
    ctx.fill();
  }
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  roundedRect(ctx, x, y + 14, width, 17, 8);
  ctx.stroke();
}

export function drawPanel(ctx, state, timeSeconds) {
  ctx.fillStyle = COLORS.panel;
  roundedRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  const left = PANEL.x + 18;
  const innerWidth = PANEL.width - 36;
  const depth = DEPTHS[state.depthIndex];

  const title = "THE SLUICEKEEPER'S ESCAPE";
  hudText(ctx, title, left, PANEL.y + 27,
    fitSize(ctx, title, PANEL.width - 36 - 92, 16), COLORS.cloakDark, 'left', 800);
  const depthTitle = `DEPTH ${state.depthIndex + 1} / ${DEPTHS.length} — ${depth.name.toUpperCase()}`;
  hudText(ctx, depthTitle, left, PANEL.y + 58,
    fitSize(ctx, depthTitle, innerWidth, 20), COLORS.ink, 'left', 800);
  const goal = 'Reach the EXIT — outrun the flood!';
  hudText(ctx, goal, left, PANEL.y + 84,
    fitSize(ctx, goal, innerWidth, 18, 700), '#0369a1', 'left', 700);

  hudText(ctx, 'MAP — fills as you explore', left, PANEL.y + 112, 17, COLORS.muted, 'left', 700);
  drawMinimap(ctx, state, left, PANEL.y + 122, innerWidth, 168, timeSeconds);

  // The run, counted big: time and steps are the score the flood races.
  const colWidth = innerWidth / 2;
  const bigStat = (label, value, col) => {
    hudText(ctx, label, left + col * colWidth, PANEL.y + 322, 17, COLORS.muted, 'left', 700);
    hudText(ctx, value, left + col * colWidth, PANEL.y + 352, 37, COLORS.ink, 'left', 800);
  };
  bigStat('TIME', formatTime(state.timer), 0);
  bigStat('STEPS', String(state.steps), 1);
  const smallStat = (label, value, col, color = COLORS.ink) => {
    hudText(ctx, label, left + col * colWidth, PANEL.y + 392, 16, COLORS.muted, 'left', 700);
    hudText(ctx, value, left + col * colWidth, PANEL.y + 416, 24, color, 'left', 800);
  };
  smallStat('PEARLS', state.pearlStreak > 1
    ? `${state.pearlsCollected} / ${TOTAL_PEARLS}  x${state.pearlStreak}`
    : `${state.pearlsCollected} / ${TOTAL_PEARLS}`, 0, '#be185d');
  smallStat('BRASS KEY', state.hasKey ? 'YES' : '—', 1, state.hasKey ? COLORS.goldDark : COLORS.ink);

  gauge(ctx, left, PANEL.y + 452, innerWidth, 'LANTERN OIL', state.oil / 100,
    state.oil < 25 ? COLORS.danger : COLORS.oil, `${Math.round(state.oil)}%`);
  const flood = floodProgress(state.flood);
  gauge(ctx, left, PANEL.y + 512, innerWidth, 'FLOOD', flood,
    flood > 0.72 ? COLORS.danger : COLORS.floodBlue,
    state.flood.graceSeconds > 0 ? 'rising soon' : `${Math.round(flood * 100)}%`);

  // One context line: the twist this depth is pressing hardest.
  const twist = depth.huntRadius > 0
    ? 'Violet sentries HUNT up close!'
    : depth.currents > 0
      ? 'Cyan currents shove you sideways'
      : 'Violet sentry steals lantern oil';
  ctx.fillStyle = depth.huntRadius > 0 ? '#f3e8ff' : '#e0f2fe';
  roundedRect(ctx, left, PANEL.y + 560, innerWidth, 38, 10);
  ctx.fill();
  hudText(ctx, twist, left + innerWidth / 2, PANEL.y + 580,
    fitSize(ctx, twist, innerWidth - 16, 17, 700),
    depth.huntRadius > 0 ? '#6b21a8' : '#0369a1', 'center', 700);

  // Mute button (clickable; rect shared with the boot code via state.ui).
  const mute = { x: PANEL.x + PANEL.width - 98, y: PANEL.y + 11, width: 84, height: 32 };
  state.ui.muteRect = mute;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  roundedRect(ctx, mute.x, mute.y, mute.width, mute.height, 9);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  hudText(ctx, state.muted ? 'SOUND OFF' : 'SOUND ON',
    mute.x + mute.width / 2, mute.y + mute.height / 2, 14, COLORS.muted, 'center', 700);
}

export function drawHintBar(ctx, state) {
  const depth = state ? DEPTHS[state.depthIndex] : DEPTHS[0];
  const extra = depth.huntRadius > 0
    ? 'Sentries hunt up close — keep moving!'
    : depth.currents > 0
      ? 'Cyan arrows: currents shove you'
      : 'Dodge the violet tide sentry — it steals oil!';
  ctx.fillStyle = '#0b5e6e';
  roundedRect(ctx, HINT_BAR.x, HINT_BAR.y, HINT_BAR.width, HINT_BAR.height, 10);
  ctx.fill();
  hudText(ctx,
    `Move: WASD / Arrows or click explored corridors    Shift: sprint    E: key / valve    ${extra}`,
    HINT_BAR.x + HINT_BAR.width / 2, HINT_BAR.y + HINT_BAR.height / 2 + 1, 20, '#ffffff', 'center', 650);
}

export function drawDepthBanner(ctx, state, arena) {
  if (!state.banner || state.bannerAlpha <= 0) return;
  const width = 560;
  const height = 80;
  // Pick a slot that covers neither the keeper, nor the exit door, nor the
  // compass arrow; cached per banner so it never jumps while fading.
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
      const cost = coverCost(slot, keeper, 56) * 4
        + coverCost(slot, exit, 64) * 3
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
  ctx.fillStyle = 'rgba(255, 248, 232, 0.94)';
  roundedRect(ctx, x, y, width, height, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  hudText(ctx, state.banner.title, x + width / 2, y + 29,
    fitSize(ctx, state.banner.title, width - 36, 30), COLORS.cloakDark, 'center', 800);
  hudText(ctx, state.banner.subtitle, x + width / 2, y + 60, 20, COLORS.ink, 'center', 600);
  ctx.restore();
}

export function drawFloaters(ctx, state, worldToScreen) {
  for (const floater of state.floaters) {
    const point = worldToScreen(floater.x, floater.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, floater.life)) * (floater.alpha ?? 1);
    const size = floater.size || 21;
    ctx.font = `700 ${size}px ${FONT_STACK}`;
    const width = ctx.measureText(floater.text).width + 26;
    // Keep the whole pill inside the arena, even at the maze edges.
    const cx = Math.max(ARENA.x + width / 2 + 4,
      Math.min(ARENA.x + ARENA.width - width / 2 - 4, point.x));
    const cy = Math.max(ARENA.y + 22, Math.min(ARENA.y + ARENA.height - 22, point.y));
    const height = size + 15;
    ctx.fillStyle = 'rgba(255, 248, 232, 0.94)';
    roundedRect(ctx, cx - width / 2, cy - height / 2, width, height, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    hudText(ctx, floater.text, cx, cy + 1, size, floater.color || COLORS.ink, 'center', 700);
    ctx.restore();
  }
}
