// Sprites: the golden exit door and the props — gate, valve, key, oil,
// pearls. The exit is drawn oversized (88px tall, white outline, light rays
// and sparkles) so the way out is findable in a thumbnail; EXIT is the only
// in-world label in the game. Actors live in actors.js.

import { ARENA, CELL_PIXELS, COLORS } from './config.js';
import { FONT_STACK, roundedRect } from './hud.js';

// bounds = {minX, maxX, minY, maxY} the whole pill must stay inside, so no
// label is ever clipped by the arena edge.
export function label(ctx, value, x, y, size, color, bg = 'rgba(34, 48, 60, 0.88)', bounds = null) {
  ctx.font = `800 ${size}px ${FONT_STACK}`;
  const width = ctx.measureText(value).width + 18;
  const height = size * 1.55;
  let cx = x;
  let cy = y;
  if (bounds) {
    cx = Math.max(bounds.minX + width / 2, Math.min(bounds.maxX - width / 2, cx));
    cy = Math.max(bounds.minY + height / 2, Math.min(bounds.maxY - height / 2, cy));
  }
  ctx.fillStyle = bg;
  roundedRect(ctx, cx - width / 2, cy - size * 0.8, width, height, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, cx, cy + 1);
}

// Visible world-pixel rect (for labels drawn in maze coordinates).
export function worldBounds(state) {
  return {
    minX: state.camera.x + 4,
    maxX: state.camera.x + ARENA.width - 4,
    minY: state.camera.y + 4,
    maxY: state.camera.y + ARENA.height - 4,
  };
}

// A label only when its prop is on screen — clamping must never drag a
// label in from off camera and leave it floating over the wrong cell.
export function propLabel(ctx, state, value, x, y, size, color, propX, propY) {
  const b = worldBounds(state);
  if (propX < b.minX - 8 || propX > b.maxX + 8 || propY < b.minY - 8 || propY > b.maxY + 8) return;
  label(ctx, value, x, y, size, color, undefined, b);
}

export function drawExitDoor(ctx, state, timeSeconds) {
  const cx = (state.exit.x + 0.5) * CELL_PIXELS;
  const baseY = (state.exit.y + 1) * CELL_PIXELS - 2;
  const pulse = 1 + Math.sin(timeSeconds * 3.2) * 0.05;
  const glow = ctx.createRadialGradient(cx, baseY - 44, 4, cx, baseY - 44, 104 * pulse);
  glow.addColorStop(0, 'rgba(255, 194, 28, 0.55)');
  glow.addColorStop(1, 'rgba(255, 194, 28, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 108, baseY - 152, 216, 216);
  // Slow-turning light rays spilling from the door: the way out advertises
  // itself across the room, in gold that nothing else in the maze uses.
  ctx.save();
  ctx.translate(cx, baseY - 44);
  ctx.rotate(Math.sin(timeSeconds * 0.35) * 0.22);
  ctx.fillStyle = 'rgba(255, 214, 110, 0.20)';
  for (const angle of [-2.5, -1.85, -1.2, -0.55]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle - 0.13) * 150, Math.sin(angle - 0.13) * 150);
    ctx.lineTo(Math.cos(angle + 0.13) * 150, Math.sin(angle + 0.13) * 150);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Arched golden door, 88px tall with a white outline.
  const doorPath = (halfWidth, topY) => {
    ctx.beginPath();
    ctx.moveTo(cx - halfWidth, baseY);
    ctx.lineTo(cx - halfWidth, topY + halfWidth);
    ctx.arc(cx, topY + halfWidth, halfWidth, Math.PI, 0);
    ctx.lineTo(cx + halfWidth, baseY);
    ctx.closePath();
  };
  doorPath(29, baseY - 88);
  ctx.fillStyle = COLORS.gold;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  doorPath(21, baseY - 79);
  const inner = ctx.createLinearGradient(0, baseY - 79, 0, baseY);
  inner.addColorStop(0, '#ffe27a');
  inner.addColorStop(1, '#ffb703');
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.strokeStyle = COLORS.goldDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 79);
  ctx.lineTo(cx, baseY);
  ctx.stroke();
  ctx.fillStyle = '#7a5205';
  ctx.beginPath();
  ctx.arc(cx - 7, baseY - 30, 4.2, 0, Math.PI * 2);
  ctx.arc(cx + 7, baseY - 30, 4.2, 0, Math.PI * 2);
  ctx.fill();
  // Sparkles rising off the gold.
  ctx.fillStyle = '#fff7d6';
  for (let i = 0; i < 6; i += 1) {
    const phase = timeSeconds * 1.7 + i * 1.9;
    const sx = cx + Math.sin(phase) * 38;
    const sy = baseY - 16 - ((phase * 15) % 72);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(phase);
    ctx.fillRect(-2, -8, 4, 16);
    ctx.fillRect(-8, -2, 16, 4);
    ctx.restore();
  }
  propLabel(ctx, state, 'EXIT', cx, baseY - 106, 23, COLORS.gold, cx, baseY - 40);
}

// Two gates, two routes: brass bars + keyhole for the key gate, teal
// sluice bars + a red valve wheel for the valve gate. Open gates leave
// coloured stubs so the opened route stays legible in the wall line.
function drawOneGate(ctx, gate, kind) {
  if (!gate) return;
  const midX = ((gate.ax + gate.bx) / 2 + 0.5) * CELL_PIXELS;
  const midY = ((gate.ay + gate.by) / 2 + 0.5) * CELL_PIXELS;
  const vertical = gate.ay === gate.by; // wall runs vertically
  ctx.save();
  ctx.translate(midX, midY);
  if (!vertical) ctx.rotate(Math.PI / 2);
  if (gate.open) {
    ctx.fillStyle = kind === 'sluice' ? 'rgba(8, 145, 178, 0.95)' : 'rgba(34, 197, 94, 0.9)';
    ctx.fillRect(-5, -CELL_PIXELS / 2, 10, 12);
    ctx.fillRect(-5, CELL_PIXELS / 2 - 12, 10, 12);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-5, -CELL_PIXELS / 2, 10, 12);
    ctx.strokeRect(-5, CELL_PIXELS / 2 - 12, 10, 12);
  } else if (kind === 'sluice') {
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(-9, -CELL_PIXELS / 2, 18, CELL_PIXELS);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-9, -CELL_PIXELS / 2, 18, CELL_PIXELS);
    ctx.fillStyle = '#22d3ee';
    for (let i = -2; i <= 2; i += 1) ctx.fillRect(-9, i * 11 - 2, 18, 4.5);
    // Miniature valve wheel: the same red wheel as the valve itself, so
    // the link valve -> this gate reads without a label.
    ctx.strokeStyle = '#ff5a3c';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 3; i += 1) {
      const angle = (i * Math.PI * 2) / 3 + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * 8.5, Math.sin(angle) * 8.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#7c4a12';
    ctx.fillRect(-9, -CELL_PIXELS / 2, 18, CELL_PIXELS);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-9, -CELL_PIXELS / 2, 18, CELL_PIXELS);
    ctx.fillStyle = COLORS.gold;
    for (let i = -2; i <= 2; i += 1) ctx.fillRect(-9, i * 11 - 2, 18, 4.5);
    ctx.fillStyle = '#2c1e08';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(0, -2.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2, -2.5, 4, 9);
  }
  ctx.restore();
}

export function drawGate(ctx, state) {
  drawOneGate(ctx, state.gate, 'brass');
  drawOneGate(ctx, state.sluiceGate, 'sluice');
}

export function drawValve(ctx, state, timeSeconds) {
  const valve = state.valve;
  const cx = (valve.x + 0.5) * CELL_PIXELS;
  const cy = (valve.y + 0.5) * CELL_PIXELS;
  if (!valve.used) {
    const pulse = 30 + Math.sin(timeSeconds * 3) * 4;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#0b5e6e';
  ctx.beginPath();
  ctx.arc(cx, cy, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(valve.used ? 2.4 : Math.sin(timeSeconds * 1.4) * 0.16);
  ctx.strokeStyle = valve.used ? '#94a3b8' : '#ff5a3c';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i += 1) {
    const angle = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * 16, Math.sin(angle) * 16);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
}

export function drawKeyAndOil(ctx, state, timeSeconds) {
  if (!state.key.taken) {
    const cx = (state.key.x + 0.5) * CELL_PIXELS;
    const cy = (state.key.y + 0.5) * CELL_PIXELS + Math.sin(timeSeconds * 3) * 3;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 42);
    glow.addColorStop(0, 'rgba(255, 194, 28, 0.65)');
    glow.addColorStop(1, 'rgba(255, 194, 28, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 44, cy - 44, 88, 88);
    ctx.strokeStyle = COLORS.goldDark;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx - 11, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx - 11, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy);
    ctx.lineTo(cx + 21, cy);
    ctx.moveTo(cx + 13, cy);
    ctx.lineTo(cx + 13, cy + 10);
    ctx.moveTo(cx + 21, cy);
    ctx.lineTo(cx + 21, cy + 12);
    ctx.stroke();
  }
  for (const oil of state.oils) {
    if (oil.taken) continue;
    const cx = (oil.x + 0.5) * CELL_PIXELS;
    const cy = (oil.y + 0.64) * CELL_PIXELS;
    ctx.fillStyle = 'rgba(245, 158, 11, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 20 + Math.sin(timeSeconds * 2.6 + oil.x) * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a12';
    roundedRect(ctx, cx - 9, cy - 20, 18, 25, 5);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.oil;
    roundedRect(ctx, cx - 6.5, cy - 11, 13, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#5a3d16';
    ctx.fillRect(cx - 4, cy - 26, 8, 7);
    // Tiny flame so the bottle reads as lantern fuel.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 32 + Math.sin(timeSeconds * 6 + oil.y) * 1.4, 4.2, 6.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Tide pearls: an open shell with a glowing pearl — optional treasure that
// rewards the dead-end detour the flood is trying to talk you out of.
export function drawPearls(ctx, state, timeSeconds) {
  for (const pearl of state.pearls) {
    if (pearl.taken) continue;
    const cx = (pearl.x + 0.5) * CELL_PIXELS;
    const cy = (pearl.y + 0.60) * CELL_PIXELS;
    const glow = ctx.createRadialGradient(cx, cy - 7, 2, cx, cy - 7, 44);
    glow.addColorStop(0, 'rgba(249, 168, 212, 0.7)');
    glow.addColorStop(1, 'rgba(249, 168, 212, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 46, cy - 52, 92, 92);
    // Shell halves.
    ctx.fillStyle = '#9333ea';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, 20, 11, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 11, 19, 10, -0.35, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.8;
    for (let rib = -2; rib <= 2; rib += 1) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 4);
      ctx.lineTo(cx + rib * 8.5, cy + 14);
      ctx.stroke();
    }
    // The pearl itself, bobbing gently, with a four-point sparkle.
    const py = cy - 6 + Math.sin(timeSeconds * 2.8 + pearl.x * 1.7) * 2.4;
    const pearlGrad = ctx.createRadialGradient(cx - 4, py - 4, 1, cx, py, 12);
    pearlGrad.addColorStop(0, '#ffffff');
    pearlGrad.addColorStop(0.6, COLORS.pearl);
    pearlGrad.addColorStop(1, '#f472b6');
    ctx.fillStyle = pearlGrad;
    ctx.beginPath();
    ctx.arc(cx, py, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    const sparkle = 7 + Math.sin(timeSeconds * 4 + pearl.y * 2.3) * 2.5;
    ctx.fillStyle = '#ffffff';
    ctx.save();
    ctx.translate(cx + 12, py - 11);
    ctx.beginPath();
    ctx.moveTo(0, -sparkle); ctx.lineTo(sparkle * 0.3, -sparkle * 0.3);
    ctx.lineTo(sparkle, 0); ctx.lineTo(sparkle * 0.3, sparkle * 0.3);
    ctx.lineTo(0, sparkle); ctx.lineTo(-sparkle * 0.3, sparkle * 0.3);
    ctx.lineTo(-sparkle, 0); ctx.lineTo(-sparkle * 0.3, -sparkle * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
