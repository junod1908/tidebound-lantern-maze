// Drawing the maze arena: sand floors, teal stone walls, the rising flood,
// the golden exit door, key/valve/gate/oil, and the orange-hooded lantern
// keeper. Ambient light keeps the whole maze readable; the lantern adds a
// warm pool of light on top instead of hiding anything in darkness.

import { ARENA, CELL_PIXELS, COLORS } from './config.js';
import { DIR_EAST, DIR_NORTH, DIR_SOUTH, DIR_WEST, cellIndex } from './maze.js';
import { FONT_STACK, drawDepthBanner, drawFloaters, drawHintBar, drawPanel, drawPauseOverlay, drawWinScreen, roundedRect } from './hud.js';

// bounds = {minX, maxX, minY, maxY} the whole pill must stay inside, so no
// prop/prompt label is ever clipped by the arena edge.
function label(ctx, value, x, y, size, color, bg = 'rgba(10,22,34,0.82)', bounds = null) {
  ctx.font = `800 ${size}px ${FONT_STACK}`;
  const width = ctx.measureText(value).width + 16;
  const height = size * 1.5;
  let cx = x;
  let cy = y;
  if (bounds) {
    cx = Math.max(bounds.minX + width / 2, Math.min(bounds.maxX - width / 2, cx));
    cy = Math.max(bounds.minY + height / 2, Math.min(bounds.maxY - height / 2, cy));
  }
  ctx.fillStyle = bg;
  roundedRect(ctx, cx - width / 2, cy - size * 0.78, width, height, 7);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, cx, cy + 1);
}

// Prop labels only when the prop itself is on screen — clamping must never
// drag a label in from off camera and leave it floating over the wrong cell.
function propLabel(ctx, state, value, x, y, size, color, propX, propY) {
  const b = worldBounds(state);
  if (propX < b.minX - 8 || propX > b.maxX + 8 || propY < b.minY - 8 || propY > b.maxY + 8) return;
  label(ctx, value, x, y, size, color, undefined, b);
}

// Visible world-pixel rect (for labels drawn in maze coordinates).
function worldBounds(state) {
  return {
    minX: state.camera.x + 4,
    maxX: state.camera.x + ARENA.width - 4,
    minY: state.camera.y + 4,
    maxY: state.camera.y + ARENA.height - 4,
  };
}

// Arena rect in screen pixels (for compass/prompt/warning labels).
const ARENA_BOUNDS = {
  minX: ARENA.x + 4,
  maxX: ARENA.x + ARENA.width - 4,
  minY: ARENA.y + 4,
  maxY: ARENA.y + ARENA.height - 4,
};

function drawFloorsAndWalls(ctx, state, view) {
  const { maze } = state;
  for (let cy = view.top; cy <= view.bottom; cy += 1) {
    for (let cx = view.left; cx <= view.right; cx += 1) {
      if (cx < 0 || cy < 0 || cx >= maze.cols || cy >= maze.rows) continue;
      ctx.fillStyle = (cx + cy) % 2 === 0 ? COLORS.floorA : COLORS.floorB;
      ctx.fillRect(cx * CELL_PIXELS, cy * CELL_PIXELS, CELL_PIXELS, CELL_PIXELS);
      // A few deterministic pebbles so corridors do not look flat.
      const hash = ((cx * 73856093) ^ (cy * 19349663)) >>> 0;
      ctx.fillStyle = 'rgba(120, 96, 58, 0.35)';
      ctx.beginPath();
      ctx.arc(cx * CELL_PIXELS + 10 + (hash % 32), cy * CELL_PIXELS + 12 + ((hash >> 5) % 28), 2.4, 0, Math.PI * 2);
      ctx.arc(cx * CELL_PIXELS + 14 + ((hash >> 9) % 26), cy * CELL_PIXELS + 30 + ((hash >> 13) % 14), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Entrance marker.
  ctx.fillStyle = 'rgba(20, 80, 92, 0.35)';
  ctx.beginPath();
  ctx.arc((state.start.x + 0.5) * CELL_PIXELS, (state.start.y + 0.5) * CELL_PIXELS, 15, 0, Math.PI * 2);
  ctx.fill();

  const wall = 9; // half-thickness in pixels
  for (let cy = view.top; cy <= view.bottom; cy += 1) {
    for (let cx = view.left; cx <= view.right; cx += 1) {
      if (cx < 0 || cy < 0 || cx >= maze.cols || cy >= maze.rows) continue;
      const bits = maze.walls[cellIndex(maze, cx, cy)];
      const px = cx * CELL_PIXELS;
      const py = cy * CELL_PIXELS;
      const segments = [];
      if (bits & DIR_NORTH) segments.push([px - wall, py - wall, CELL_PIXELS + wall * 2, wall * 2]);
      if (bits & DIR_SOUTH) segments.push([px - wall, py + CELL_PIXELS - wall, CELL_PIXELS + wall * 2, wall * 2]);
      if (bits & DIR_WEST) segments.push([px - wall, py - wall, wall * 2, CELL_PIXELS + wall * 2]);
      if (bits & DIR_EAST) segments.push([px + CELL_PIXELS - wall, py - wall, wall * 2, CELL_PIXELS + wall * 2]);
      for (const [sx, sy, sw, sh] of segments) {
        ctx.fillStyle = COLORS.wallEdge;
        ctx.fillRect(sx, sy + 3, sw, sh);
        ctx.fillStyle = COLORS.wall;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = COLORS.wallTop;
        if (sw > sh) ctx.fillRect(sx, sy, sw, 5);
        else ctx.fillRect(sx, sy, 5, sh);
      }
    }
  }
}

function drawExitDoor(ctx, state, timeSeconds) {
  const cx = (state.exit.x + 0.5) * CELL_PIXELS;
  const baseY = (state.exit.y + 1) * CELL_PIXELS - 4;
  const glow = ctx.createRadialGradient(cx, baseY - 26, 4, cx, baseY - 26, 74);
  glow.addColorStop(0, 'rgba(255, 201, 60, 0.55)');
  glow.addColorStop(1, 'rgba(255, 201, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 76, baseY - 102, 152, 152);
  // Arched golden door.
  ctx.fillStyle = COLORS.goldDark;
  ctx.beginPath();
  ctx.moveTo(cx - 19, baseY);
  ctx.lineTo(cx - 19, baseY - 30);
  ctx.arc(cx, baseY - 30, 19, Math.PI, 0);
  ctx.lineTo(cx + 19, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.moveTo(cx - 14, baseY);
  ctx.lineTo(cx - 14, baseY - 29);
  ctx.arc(cx, baseY - 29, 14, Math.PI, 0);
  ctx.lineTo(cx + 14, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.goldDark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 43);
  ctx.lineTo(cx, baseY);
  ctx.stroke();
  ctx.fillStyle = '#7a5205';
  ctx.beginPath();
  ctx.arc(cx - 5, baseY - 18, 3, 0, Math.PI * 2);
  ctx.arc(cx + 5, baseY - 18, 3, 0, Math.PI * 2);
  ctx.fill();
  // Sparkles.
  ctx.fillStyle = '#fff3c4';
  for (let i = 0; i < 5; i += 1) {
    const phase = timeSeconds * 1.7 + i * 1.9;
    const sx = cx + Math.sin(phase) * 26;
    const sy = baseY - 14 - ((phase * 13) % 44);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(phase);
    ctx.fillRect(-1.6, -6, 3.2, 12);
    ctx.fillRect(-6, -1.6, 12, 3.2);
    ctx.restore();
  }
  propLabel(ctx, state, 'EXIT', cx, baseY - 62, 19, COLORS.gold, cx, baseY - 22);
}

function drawGate(ctx, state) {
  const gate = state.gate;
  if (!gate) return;
  const midX = ((gate.ax + gate.bx) / 2 + 0.5) * CELL_PIXELS;
  const midY = ((gate.ay + gate.by) / 2 + 0.5) * CELL_PIXELS;
  const vertical = gate.ay === gate.by; // wall runs vertically
  ctx.save();
  ctx.translate(midX, midY);
  if (!vertical) ctx.rotate(Math.PI / 2);
  if (gate.open) {
    ctx.fillStyle = 'rgba(125, 216, 125, 0.85)';
    ctx.fillRect(-4, -CELL_PIXELS / 2, 8, 10);
    ctx.fillRect(-4, CELL_PIXELS / 2 - 10, 8, 10);
  } else {
    ctx.fillStyle = '#5a3d16';
    ctx.fillRect(-7, -CELL_PIXELS / 2, 14, CELL_PIXELS);
    ctx.fillStyle = COLORS.gold;
    for (let i = -2; i <= 2; i += 1) ctx.fillRect(-7, i * 11 - 2, 14, 4);
    ctx.fillStyle = '#2c1e08';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(0, -2, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-1.6, -2, 3.2, 7);
  }
  ctx.restore();
  if (!gate.open) propLabel(ctx, state, 'LOCKED GATE', midX, midY - 34, 15, COLORS.gold, midX, midY);
}

function drawValve(ctx, state, timeSeconds) {
  const valve = state.valve;
  const cx = (valve.x + 0.5) * CELL_PIXELS;
  const cy = (valve.y + 0.5) * CELL_PIXELS;
  ctx.fillStyle = '#33566b';
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(valve.used ? 2.4 : Math.sin(timeSeconds * 1.4) * 0.16);
  ctx.strokeStyle = valve.used ? '#6b7c88' : '#ff7a59';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i += 1) {
    const angle = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * 13, Math.sin(angle) * 13);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Label flips below the valve when the keeper stands above it, so the
  // keeper's body never covers the word.
  const keeperAbove = state.player.y < valve.y - 0.2
    && Math.abs(state.player.x - (valve.x + 0.5)) < 1.2;
  propLabel(ctx, state, valve.used ? 'SLUICE USED' : 'SLUICE',
    cx, keeperAbove ? cy + 32 : cy - 30, 15, '#57d7ff', cx, cy);
}

function drawKeyAndOil(ctx, state, timeSeconds) {
  if (!state.key.taken) {
    const cx = (state.key.x + 0.5) * CELL_PIXELS;
    const cy = (state.key.y + 0.5) * CELL_PIXELS + Math.sin(timeSeconds * 3) * 3;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34);
    glow.addColorStop(0, 'rgba(255, 201, 60, 0.6)');
    glow.addColorStop(1, 'rgba(255, 201, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 36, cy - 36, 72, 72);
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx - 9, cy, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy);
    ctx.lineTo(cx + 17, cy);
    ctx.moveTo(cx + 11, cy);
    ctx.lineTo(cx + 11, cy + 8);
    ctx.moveTo(cx + 17, cy);
    ctx.lineTo(cx + 17, cy + 10);
    ctx.stroke();
    propLabel(ctx, state, 'KEY', cx, cy - 26, 15, COLORS.gold, cx, cy);
  }
  for (const oil of state.oils) {
    if (oil.taken) continue;
    const cx = (oil.x + 0.5) * CELL_PIXELS;
    const cy = (oil.y + 0.62) * CELL_PIXELS;
    ctx.fillStyle = 'rgba(255, 176, 58, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy - 8, 16 + Math.sin(timeSeconds * 2.6 + oil.x) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a12';
    roundedRect(ctx, cx - 7, cy - 16, 14, 20, 4);
    ctx.fill();
    ctx.fillStyle = COLORS.oil;
    roundedRect(ctx, cx - 5, cy - 9, 10, 11, 3);
    ctx.fill();
    ctx.fillStyle = '#5a3d16';
    ctx.fillRect(cx - 3, cy - 21, 6, 6);
    // Tiny flame so the bottle reads as lantern fuel.
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 26 + Math.sin(timeSeconds * 6 + oil.y) * 1.2, 3.4, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFlood(ctx, state, view, timeSeconds) {
  const surfaceY = state.flood.surface * CELL_PIXELS;
  const bottomY = state.maze.rows * CELL_PIXELS;
  if (surfaceY >= bottomY) return;
  const leftX = Math.max(0, view.left * CELL_PIXELS);
  const rightX = Math.min(state.maze.cols * CELL_PIXELS, (view.right + 1) * CELL_PIXELS);
  const gradient = ctx.createLinearGradient(0, surfaceY, 0, bottomY);
  gradient.addColorStop(0, COLORS.water);
  gradient.addColorStop(1, COLORS.waterDeep);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(leftX, bottomY);
  for (let px = leftX; px <= rightX; px += 14) {
    ctx.lineTo(px, surfaceY + Math.sin(px * 0.045 + timeSeconds * 3.2) * 3.4);
  }
  ctx.lineTo(rightX, bottomY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(190, 230, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let px = leftX; px <= rightX; px += 14) {
    const py = surfaceY + Math.sin(px * 0.045 + timeSeconds * 3.2) * 3.4;
    if (px === leftX) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  // Rising bubbles.
  ctx.fillStyle = 'rgba(220, 242, 255, 0.55)';
  for (let i = 0; i < 26; i += 1) {
    const hash = (i * 2654435761) >>> 0;
    const bx = leftX + (hash % Math.max(1, rightX - leftX));
    const span = Math.max(10, bottomY - surfaceY);
    const by = bottomY - ((hash >> 8) % span + timeSeconds * 22) % span;
    ctx.beginPath();
    ctx.arc(bx, by, 2 + (hash % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, state, timeSeconds) {
  const player = state.player;
  const px = player.x * CELL_PIXELS;
  const py = player.y * CELL_PIXELS;
  const bob = player.moving ? Math.abs(Math.sin(player.bobPhase)) * 3.4 : Math.sin(timeSeconds * 2.2) * 1.1;
  // Keeper drawn ~15% larger than the corridor scale so the subject reads
  // at thumbnail size; collision radius is untouched.
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(1.15, 1.15);
  ctx.translate(-px, -py);
  // Pulsing ring so the controlled character is unmistakable at any size.
  const ring = 19 + Math.sin(timeSeconds * 4.5) * 2.6;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(px, py + 17, ring, ring * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(px, py + 18, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const topY = py - 20 - bob;
  // Cloak body.
  ctx.fillStyle = COLORS.cloak;
  ctx.beginPath();
  ctx.moveTo(px - 13, py + 17 - bob * 0.4);
  ctx.quadraticCurveTo(px - 15, topY + 12, px - 8, topY + 6);
  ctx.lineTo(px + 8, topY + 6);
  ctx.quadraticCurveTo(px + 15, topY + 12, px + 13, py + 17 - bob * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.cloakDark;
  ctx.beginPath();
  ctx.moveTo(px - 13, py + 17 - bob * 0.4);
  ctx.lineTo(px + 13, py + 17 - bob * 0.4);
  ctx.lineTo(px + 10, py + 9 - bob * 0.4);
  ctx.lineTo(px - 10, py + 9 - bob * 0.4);
  ctx.closePath();
  ctx.fill();
  // Teal scarf.
  ctx.fillStyle = '#177e8c';
  ctx.fillRect(px - 9, topY + 11, 18, 6);
  // Hood and bright face.
  ctx.fillStyle = COLORS.cloakDark;
  ctx.beginPath();
  ctx.arc(px, topY + 2, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe3c2';
  ctx.beginPath();
  ctx.arc(px, topY + 4, 8.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#26313d';
  const eyeShift = player.facing * 2.2;
  ctx.beginPath();
  ctx.arc(px - 3.4 + eyeShift, topY + 3.4, 1.7, 0, Math.PI * 2);
  ctx.arc(px + 3.4 + eyeShift, topY + 3.4, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#26313d';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(px + eyeShift, topY + 6.4, 3.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Lantern held out on the facing side, with its warm halo.
  const lanternX = px + player.facing * 20;
  const lanternY = py + 2 - bob + Math.sin(timeSeconds * 3.1) * 1.6;
  const flicker = state.flicker > 0 ? 0.45 + Math.random() * 0.4 : 1;
  const halo = ctx.createRadialGradient(lanternX, lanternY, 2, lanternX, lanternY, 46 * flicker);
  halo.addColorStop(0, 'rgba(255, 214, 110, 0.75)');
  halo.addColorStop(1, 'rgba(255, 214, 110, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lanternX - 48, lanternY - 48, 96, 96);
  ctx.strokeStyle = COLORS.cloakDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(px + player.facing * 8, py - 2 - bob);
  ctx.lineTo(lanternX, lanternY - 8);
  ctx.stroke();
  ctx.fillStyle = '#3a2a12';
  roundedRect(ctx, lanternX - 7, lanternY - 10, 14, 19, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd76e';
  roundedRect(ctx, lanternX - 4.5, lanternY - 6.5, 9, 12, 2);
  ctx.fill();
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.ellipse(lanternX, lanternY, 2.6, 4.4 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  label(ctx, 'YOU', px, py + (topY - 24 - py) * 1.15, 16, '#ffffff',
    'rgba(194, 78, 14, 0.92)', worldBounds(state));
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, particle.life / particle.maxLife));
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x * CELL_PIXELS, particle.y * CELL_PIXELS, particle.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawClickPath(ctx, state) {
  if (!state.path || state.path.length === 0) return;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (let i = 0; i < state.path.length; i += 2) {
    const cell = state.path[i];
    ctx.beginPath();
    ctx.arc((cell.x + 0.5) * CELL_PIXELS, (cell.y + 0.5) * CELL_PIXELS, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Golden compass arrow pinned to the arena edge, pointing at the exit
// whenever the door itself is off camera.
function drawExitCompass(ctx, state) {
  if (state.mode === 'win') return; // already there — no arrow needed
  const exitScreenX = ARENA.x + (state.exit.x + 0.5) * CELL_PIXELS - state.camera.x;
  const exitScreenY = ARENA.y + (state.exit.y + 0.5) * CELL_PIXELS - state.camera.y;
  const inside = exitScreenX > ARENA.x + 30 && exitScreenX < ARENA.x + ARENA.width - 30
    && exitScreenY > ARENA.y + 30 && exitScreenY < ARENA.y + ARENA.height - 30;
  if (inside) return;
  const playerScreenX = ARENA.x + state.player.x * CELL_PIXELS - state.camera.x;
  const playerScreenY = ARENA.y + state.player.y * CELL_PIXELS - state.camera.y;
  const angle = Math.atan2(exitScreenY - playerScreenY, exitScreenX - playerScreenX);
  const margin = 44;
  const arrowX = Math.max(ARENA.x + margin, Math.min(ARENA.x + ARENA.width - margin, exitScreenX));
  const arrowY = Math.max(ARENA.y + margin, Math.min(ARENA.y + ARENA.height - margin, exitScreenY));
  ctx.save();
  ctx.translate(arrowX, arrowY);
  ctx.fillStyle = 'rgba(10,22,34,0.88)';
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.rotate(angle);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-8, -11);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-8, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  label(ctx, 'EXIT', arrowX, arrowY > ARENA.y + ARENA.height - 80 ? arrowY - 44 : arrowY + 44, 16, COLORS.gold, undefined, ARENA_BOUNDS);
}

function drawPrompt(ctx, state) {
  if (!state.prompt) return;
  const px = Math.max(ARENA.x + 270, Math.min(ARENA.x + ARENA.width - 270,
    ARENA.x + state.player.x * CELL_PIXELS - state.camera.x));
  const py = Math.max(ARENA.y + 34, ARENA.y + state.player.y * CELL_PIXELS - state.camera.y - 82);
  label(ctx, state.prompt, px, py, 20, '#ffffff', 'rgba(20, 80, 92, 0.94)', ARENA_BOUNDS);
}

export function drawGame(ctx, state, timeSeconds) {
  ctx.fillStyle = COLORS.page;
  ctx.fillRect(0, 0, 1280, 720);

  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;
  const view = {
    left: Math.floor(state.camera.x / CELL_PIXELS) - 1,
    top: Math.floor(state.camera.y / CELL_PIXELS) - 1,
    right: Math.ceil((state.camera.x + ARENA.width) / CELL_PIXELS) + 1,
    bottom: Math.ceil((state.camera.y + ARENA.height) / CELL_PIXELS) + 1,
  };

  ctx.save();
  roundedRect(ctx, ARENA.x, ARENA.y, ARENA.width, ARENA.height, 14);
  ctx.clip();
  ctx.fillStyle = '#0e2a33';
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  ctx.save();
  ctx.translate(ARENA.x - state.camera.x + shakeX, ARENA.y - state.camera.y + shakeY);
  drawFloorsAndWalls(ctx, state, view);
  drawClickPath(ctx, state);
  drawKeyAndOil(ctx, state, timeSeconds);
  drawValve(ctx, state, timeSeconds);
  drawGate(ctx, state);
  drawExitDoor(ctx, state, timeSeconds);
  drawFlood(ctx, state, view, timeSeconds);
  ctx.restore();

  // Ambient dimming (maze stays ~65% visible) + warm lantern pool.
  ctx.fillStyle = 'rgba(8, 18, 38, 0.34)';
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  const playerScreenX = ARENA.x + state.player.x * CELL_PIXELS - state.camera.x;
  const playerScreenY = ARENA.y + state.player.y * CELL_PIXELS - state.camera.y;
  const lightRadius = 118 + state.oil * 2.1;
  const light = ctx.createRadialGradient(playerScreenX, playerScreenY, 10, playerScreenX, playerScreenY, lightRadius);
  light.addColorStop(0, 'rgba(255, 196, 96, 0.34)');
  light.addColorStop(1, 'rgba(255, 196, 96, 0)');
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = light;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  ctx.globalCompositeOperation = 'source-over';

  ctx.save();
  ctx.translate(ARENA.x - state.camera.x + shakeX, ARENA.y - state.camera.y + shakeY);
  drawPlayer(ctx, state, timeSeconds);
  drawParticles(ctx, state);
  ctx.restore();

  // Flood warning strip when the water is close below the player.
  const rowsBelow = state.flood.surface - state.player.y;
  if (state.mode === 'play' && rowsBelow < 2.4 && rowsBelow > -0.4) {
    label(ctx, 'FLOOD RISING — MOVE UP!', ARENA.x + ARENA.width / 2, ARENA.y + ARENA.height - 34,
      22, '#ffffff', 'rgba(178, 34, 34, 0.92)', ARENA_BOUNDS);
  }
  if (state.submerged > 0.15) {
    label(ctx, `UNDER WATER! ${(2.5 - state.submerged).toFixed(1)}s`, ARENA.x + ARENA.width / 2,
      ARENA.y + 40, 24, '#ffffff', 'rgba(178, 34, 34, 0.94)', ARENA_BOUNDS);
  }
  drawExitCompass(ctx, state);
  drawPrompt(ctx, state);
  drawFloaters(ctx, state, (wx, wy) => ({
    x: ARENA.x + wx * CELL_PIXELS - state.camera.x,
    y: ARENA.y + wy * CELL_PIXELS - state.camera.y,
  }));
  ctx.restore();

  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  roundedRect(ctx, ARENA.x, ARENA.y, ARENA.width, ARENA.height, 14);
  ctx.stroke();

  drawPanel(ctx, state, timeSeconds);
  drawHintBar(ctx);
  drawDepthBanner(ctx, state, ARENA);
  if (state.mode === 'pause') drawPauseOverlay(ctx, ARENA);
  if (state.mode === 'win') drawWinScreen(ctx, state, timeSeconds);
}
