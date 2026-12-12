// Drawing the maze arena: varied stone floors, teal capped walls with
// torches and kelp, the rising flood, the golden exit door with light rays,
// key/valve/gate/oil, tide pearls, violet tide sentries, and the
// crimson-hooded lantern keeper (crimson vs gold can never be confused).
// Only EXIT and YOU carry in-world labels; every other object reads by icon,
// glow and the side-panel legend. Ambient light keeps the maze readable.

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
      const hash = ((cx * 73856093) ^ (cy * 19349663) ^ (state.depthIndex * 83492791)) >>> 0;
      const shade = ['#dcc79e', '#d9c49a', '#d2ba8a', '#cdb586', '#c6ac7c'][hash % 5];
      ctx.fillStyle = shade;
      ctx.fillRect(cx * CELL_PIXELS, cy * CELL_PIXELS, CELL_PIXELS, CELL_PIXELS);
      // Stone tile seams, offset per cell so the floor reads as laid slabs.
      ctx.strokeStyle = 'rgba(122, 96, 58, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx * CELL_PIXELS, cy * CELL_PIXELS + 17 + (hash % 7));
      ctx.lineTo(cx * CELL_PIXELS + CELL_PIXELS, cy * CELL_PIXELS + 17 + (hash % 7));
      ctx.moveTo(cx * CELL_PIXELS + 15 + ((hash >> 4) % 20), cy * CELL_PIXELS);
      ctx.lineTo(cx * CELL_PIXELS + 15 + ((hash >> 4) % 20), cy * CELL_PIXELS + CELL_PIXELS);
      ctx.stroke();
      // Pebbles, a crack on some slabs, damp moss in the corners of others.
      ctx.fillStyle = 'rgba(120, 96, 58, 0.4)';
      ctx.beginPath();
      ctx.arc(cx * CELL_PIXELS + 10 + (hash % 32), cy * CELL_PIXELS + 12 + ((hash >> 5) % 28), 2.4, 0, Math.PI * 2);
      ctx.arc(cx * CELL_PIXELS + 14 + ((hash >> 9) % 26), cy * CELL_PIXELS + 30 + ((hash >> 13) % 14), 1.8, 0, Math.PI * 2);
      ctx.fill();
      if (hash % 4 === 0) {
        ctx.strokeStyle = 'rgba(90, 70, 44, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const kx = cx * CELL_PIXELS + 8 + (hash % 18);
        const ky = cy * CELL_PIXELS + 8 + ((hash >> 6) % 14);
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx + 9, ky + 8);
        ctx.lineTo(kx + 5, ky + 17);
        ctx.lineTo(kx + 14, ky + 26);
        ctx.stroke();
      }
      if (hash % 3 === 0) {
        ctx.fillStyle = 'rgba(46, 120, 84, 0.30)';
        ctx.beginPath();
        ctx.ellipse(cx * CELL_PIXELS + 7, cy * CELL_PIXELS + CELL_PIXELS - 6, 11, 5.5, 0.4, 0, Math.PI * 2);
        ctx.ellipse(cx * CELL_PIXELS + CELL_PIXELS - 8, cy * CELL_PIXELS + 7, 9, 4.6, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Kelp tufts swaying in the damp corners of a few corridors.
      if (hash % 6 === 2) {
        ctx.strokeStyle = 'rgba(24, 130, 96, 0.75)';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        for (let blade = -1; blade <= 1; blade += 1) {
          ctx.beginPath();
          const bx = cx * CELL_PIXELS + CELL_PIXELS - 9 + blade * 5;
          const by = cy * CELL_PIXELS + CELL_PIXELS - 4;
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + blade * 3, by - 11, bx + blade * 6, by - 19 - (hash % 5));
          ctx.stroke();
        }
        ctx.lineCap = 'butt';
      }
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
        // Bright cap stone along the top edge, brick joints across the face.
        ctx.fillStyle = '#2a93a6';
        if (sw > sh) ctx.fillRect(sx, sy, sw, 6);
        else ctx.fillRect(sx, sy, 6, sh);
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        if (sw > sh) ctx.fillRect(sx, sy, sw, 2);
        else ctx.fillRect(sx, sy, 2, sh);
        ctx.strokeStyle = 'rgba(6, 40, 50, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (sw > sh) {
          for (let bx = sx + 18; bx < sx + sw - 6; bx += 26) { ctx.moveTo(bx, sy + 6); ctx.lineTo(bx, sy + sh); }
        } else {
          for (let by = sy + 18; by < sy + sh - 6; by += 26) { ctx.moveTo(sx + 6, by); ctx.lineTo(sx + sw, by); }
        }
        ctx.stroke();
      }
      // A wall torch on roughly one cell in nine: warm dot + halo that makes
      // the stonework feel inhabited without hiding the maze.
      const torchHash = ((cx * 2654435761) ^ (cy * 40503)) >>> 0;
      if (torchHash % 9 === 0 && (bits & DIR_NORTH)) {
        const tx = px + CELL_PIXELS / 2;
        const ty = py + 7;
        const halo = ctx.createRadialGradient(tx, ty, 2, tx, ty, 34);
        halo.addColorStop(0, 'rgba(255, 170, 60, 0.5)');
        halo.addColorStop(1, 'rgba(255, 170, 60, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(tx - 34, ty - 34, 68, 68);
        ctx.fillStyle = '#4a2f10';
        ctx.fillRect(tx - 2, ty, 4, 9);
        ctx.fillStyle = '#ffb03a';
        ctx.beginPath();
        ctx.ellipse(tx, ty - 3, 4.2, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.ellipse(tx, ty - 2, 2, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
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
  // Slow-turning light rays spilling from the door: the way out advertises
  // itself across the room, in gold that nothing else in the maze uses.
  ctx.save();
  ctx.translate(cx, baseY - 26);
  ctx.rotate(Math.sin(timeSeconds * 0.35) * 0.22);
  ctx.fillStyle = 'rgba(255, 214, 110, 0.16)';
  for (const angle of [-2.5, -1.85, -1.2, -0.55]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle - 0.13) * 118, Math.sin(angle - 0.13) * 118);
    ctx.lineTo(Math.cos(angle + 0.13) * 118, Math.sin(angle + 0.13) * 118);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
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
  // No in-world label: the coral wheel + cyan glow read as the sluice, and
  // the contextual prompt names it when the keeper stands beside it.
  if (!valve.used) {
    const pulse = 24 + Math.sin(timeSeconds * 3) * 3;
    ctx.strokeStyle = 'rgba(87, 215, 255, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }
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

// Tide pearls: an open shell with a glowing pearl — optional treasure that
// rewards the dead-end detour the flood is trying to talk you out of.
function drawPearls(ctx, state, timeSeconds) {
  for (const pearl of state.pearls) {
    if (pearl.taken) continue;
    const cx = (pearl.x + 0.5) * CELL_PIXELS;
    const cy = (pearl.y + 0.58) * CELL_PIXELS;
    const glow = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 36);
    glow.addColorStop(0, 'rgba(255, 215, 239, 0.65)');
    glow.addColorStop(1, 'rgba(255, 215, 239, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 38, cy - 44, 76, 76);
    // Shell halves.
    ctx.fillStyle = '#8e5aa8';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 16, 9, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#b07cc6';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 9, 15, 8, -0.35, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.6;
    for (let rib = -2; rib <= 2; rib += 1) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 3);
      ctx.lineTo(cx + rib * 7, cy + 11);
      ctx.stroke();
    }
    // The pearl itself, bobbing gently.
    const py = cy - 5 + Math.sin(timeSeconds * 2.8 + pearl.x * 1.7) * 2;
    const pearlGrad = ctx.createRadialGradient(cx - 3, py - 3, 1, cx, py, 10);
    pearlGrad.addColorStop(0, '#ffffff');
    pearlGrad.addColorStop(0.6, COLORS.pearl);
    pearlGrad.addColorStop(1, '#e8a7c8');
    ctx.fillStyle = pearlGrad;
    ctx.beginPath();
    ctx.arc(cx, py, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(cx - 3, py - 3.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Tide sentries: big violet tide-crabs with snapping claws, eye stalks and
// scuttling legs. Drawn larger than the keeper and in a colour nothing else
// uses, so the moving hazard reads instantly — even in a thumbnail.
function drawSentries(ctx, state, timeSeconds) {
  for (const sentry of state.sentries) {
    const cx = sentry.x * CELL_PIXELS;
    const cy = sentry.y * CELL_PIXELS;
    const stunned = sentry.stun > 0;
    const scuttle = stunned ? 0 : Math.sin(sentry.legPhase) * 3;
    // Danger halo (pulses faster when the keeper is close).
    const near = Math.hypot(state.player.x - sentry.x, state.player.y - sentry.y) < 2.6;
    const haloR = 40 + Math.sin(timeSeconds * (near ? 9 : 4)) * 5;
    const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, haloR);
    halo.addColorStop(0, near ? 'rgba(255, 70, 90, 0.42)' : 'rgba(160, 80, 255, 0.34)');
    halo.addColorStop(1, 'rgba(160, 80, 255, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sentry.facing * 1.12, 1.12);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(0, 17, 21, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs: three a side, alternating scuttle.
    ctx.strokeStyle = COLORS.sentryDark;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 3; leg += 1) {
        const lift = ((leg % 2 === 0) === (scuttle > 0)) ? 4 : 0;
        ctx.beginPath();
        ctx.moveTo(side * 13, 4 + leg * 5);
        ctx.lineTo(side * 24, 10 + leg * 5 - lift);
        ctx.lineTo(side * 27, 19 - lift);
        ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
    // Shell.
    const shell = ctx.createRadialGradient(-5, -9, 3, 0, 0, 26);
    shell.addColorStop(0, '#b45cff');
    shell.addColorStop(0.65, COLORS.sentry);
    shell.addColorStop(1, COLORS.sentryDark);
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -2, 14, 9.5, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    // Shell spikes.
    ctx.fillStyle = COLORS.sentryDark;
    for (const sx of [-14, -5, 5, 14]) {
      ctx.beginPath();
      ctx.moveTo(sx - 4, -12);
      ctx.lineTo(sx, -21 - Math.abs(sx) * 0.12);
      ctx.lineTo(sx + 4, -12);
      ctx.closePath();
      ctx.fill();
    }
    // Big snapping claws out front.
    const snap = stunned ? 0.25 : 0.45 + Math.abs(Math.sin(timeSeconds * 5.2 + sentry.homeX)) * 0.5;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(21, side * 12);
      ctx.rotate(side * 0.5);
      ctx.fillStyle = COLORS.sentryClaw;
      ctx.strokeStyle = COLORS.sentryDark;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(7, -4.5, 12.5, 6, -snap, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(7, 4.5, 12.5, 6, snap, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.sentry;
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Eye stalks — angry white eyes with dark pupils tracking forward.
    for (const side of [-1, 1]) {
      ctx.strokeStyle = COLORS.sentryDark;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(9, side * 6);
      ctx.lineTo(16, side * 9 - 9);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(17, side * 9 - 11, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a0b2e';
      ctx.beginPath();
      ctx.arc(19.4, side * 9 - 11, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stunned) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('* * *', 0, -30);
    }
    ctx.restore();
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
  // Lantern-gold reflections shimmering on the water surface.
  ctx.strokeStyle = 'rgba(255, 214, 110, 0.5)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i += 1) {
    const hash = (i * 2246822519) >>> 0;
    const rx = leftX + (hash % Math.max(1, rightX - leftX));
    const ry = surfaceY + 12 + ((hash >> 7) % 46);
    if (ry > bottomY - 6) continue;
    const wobble = Math.sin(timeSeconds * 2.6 + i * 1.9) * 5;
    ctx.beginPath();
    ctx.moveTo(rx + wobble, ry);
    ctx.lineTo(rx + wobble + 16 + (hash % 18), ry);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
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
  if (state.sentryInvuln > 0) {
    ctx.strokeStyle = 'rgba(227, 179, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py - 4, 27 + Math.sin(timeSeconds * 10) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  label(ctx, 'YOU', px, py + (topY - 24 - py) * 1.15, 16, '#ffffff',
    'rgba(143, 2, 29, 0.94)', worldBounds(state));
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
  // Margin is small: a corner exit door is already visible, and the compass
  // must never draw on top of the very door it points to.
  const inside = exitScreenX > ARENA.x + 10 && exitScreenX < ARENA.x + ARENA.width - 10
    && exitScreenY > ARENA.y + 10 && exitScreenY < ARENA.y + ARENA.height - 10;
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
  // Prompt sits below the keeper when the valve/gate it names is above
  // them, so the pill never hides the object it is talking about.
  const targetAbove = (state.valve && !state.valve.used && state.valve.y + 0.5 < state.player.y - 0.4)
    || (state.gate && !state.gate.open && (state.gate.ay + state.gate.by) / 2 + 0.5 < state.player.y - 0.4);
  const playerScreenY = ARENA.y + state.player.y * CELL_PIXELS - state.camera.y;
  const py = targetAbove
    ? Math.min(ARENA.y + ARENA.height - 34, playerScreenY + 78)
    : Math.max(ARENA.y + 34, playerScreenY - 82);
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
  drawPearls(ctx, state, timeSeconds);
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
  drawSentries(ctx, state, timeSeconds);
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
