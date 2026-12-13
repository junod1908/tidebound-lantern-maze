// Render: compose the bright arena — sand floors, capped walls, currents,
// flood, props, actors — inside the daylight frame.
// Lantern oil still dims the arena as it falls, but softly: ambient light
// never drops below ~62% and the light pool never shrinks under 170px, so
// the exit, the sentries and the keeper stay readable at empty oil.

import { ARENA, CELL_PIXELS, COLORS, DEPTHS } from './config.js';
import { DIR_EAST, DIR_NORTH, DIR_SOUTH, DIR_WEST, cellIndex } from './maze.js';
import { drawDepthBanner, drawFloaters, drawHintBar, drawPanel, roundedRect } from './hud.js';
import { drawPauseOverlay, drawWinScreen } from './endscreen.js';
import { drawExitDoor, drawGate, drawKeyAndOil, drawPearls, drawValve, label } from './sprites.js';
import { drawPlayer, drawSentries } from './actors.js';
import { drawParticles } from './particles.js';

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
      const shade = DEPTHS[state.depthIndex].palette.floors[hash % 5];
      ctx.fillStyle = shade;
      ctx.fillRect(cx * CELL_PIXELS, cy * CELL_PIXELS, CELL_PIXELS, CELL_PIXELS);
      // Stone tile seams, offset per cell so the floor reads as laid slabs.
      ctx.strokeStyle = 'rgba(146, 106, 46, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx * CELL_PIXELS, cy * CELL_PIXELS + 17 + (hash % 7));
      ctx.lineTo(cx * CELL_PIXELS + CELL_PIXELS, cy * CELL_PIXELS + 17 + (hash % 7));
      ctx.moveTo(cx * CELL_PIXELS + 15 + ((hash >> 4) % 20), cy * CELL_PIXELS);
      ctx.lineTo(cx * CELL_PIXELS + 15 + ((hash >> 4) % 20), cy * CELL_PIXELS + CELL_PIXELS);
      ctx.stroke();
      // Pebbles, a crack on some slabs, damp moss in the corners of others.
      ctx.fillStyle = 'rgba(170, 130, 70, 0.45)';
      ctx.beginPath();
      ctx.arc(cx * CELL_PIXELS + 10 + (hash % 32), cy * CELL_PIXELS + 12 + ((hash >> 5) % 28), 2.4, 0, Math.PI * 2);
      ctx.arc(cx * CELL_PIXELS + 14 + ((hash >> 9) % 26), cy * CELL_PIXELS + 30 + ((hash >> 13) % 14), 1.8, 0, Math.PI * 2);
      ctx.fill();
      if (hash % 4 === 0) {
        ctx.strokeStyle = 'rgba(140, 105, 55, 0.45)';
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
        ctx.fillStyle = 'rgba(34, 170, 110, 0.34)';
        ctx.beginPath();
        ctx.ellipse(cx * CELL_PIXELS + 7, cy * CELL_PIXELS + CELL_PIXELS - 6, 11, 5.5, 0.4, 0, Math.PI * 2);
        ctx.ellipse(cx * CELL_PIXELS + CELL_PIXELS - 8, cy * CELL_PIXELS + 7, 9, 4.6, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Kelp tufts swaying in the damp corners of a few corridors.
      if (hash % 6 === 2) {
        ctx.strokeStyle = 'rgba(13, 160, 110, 0.85)';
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
  ctx.fillStyle = 'rgba(11, 94, 110, 0.40)';
  ctx.beginPath();
  ctx.arc((state.start.x + 0.5) * CELL_PIXELS, (state.start.y + 0.5) * CELL_PIXELS, 15, 0, Math.PI * 2);
  ctx.fill();

  const palette = DEPTHS[state.depthIndex].palette;
  const wall = 11.5; // half-thickness in pixels — chunky capped stone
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
        // Cast shadow onto the floor, then the stone face itself.
        ctx.fillStyle = 'rgba(74, 42, 14, 0.38)';
        ctx.fillRect(sx + 3, sy + 5, sw, sh);
        ctx.fillStyle = palette.wallEdge;
        ctx.fillRect(sx, sy + 3, sw, sh);
        ctx.fillStyle = palette.wall;
        ctx.fillRect(sx, sy, sw, sh);
        // Bright cap stone along the top edge, brick joints across the face.
        ctx.fillStyle = palette.wallTop;
        if (sw > sh) ctx.fillRect(sx, sy, sw, 7);
        else ctx.fillRect(sx, sy, 7, sh);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        if (sw > sh) ctx.fillRect(sx, sy, sw, 2.4);
        else ctx.fillRect(sx, sy, 2.4, sh);
        // Weathering speckles so no two stretches of wall read identical.
        ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
        const speckHash = ((cx * 40503) ^ (cy * 2654435761) ^ Math.round(sx + sy)) >>> 0;
        for (let s = 0; s < 3; s += 1) {
          const fx = ((speckHash >> (s * 7)) % 80) / 80;
          const fy = ((speckHash >> (s * 5 + 3)) % 80) / 80;
          ctx.fillRect(sx + 3 + fx * Math.max(2, sw - 8), sy + 8 + fy * Math.max(2, sh - 12), 3, 2.2);
        }
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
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

// Current channels: a cyan sluice strip with foam chevrons streaming the
// way the water shoves you. Visible before you step in, so the push is a
// route choice, never a surprise.
function drawCurrents(ctx, state, timeSeconds) {
  for (const current of state.currents || []) {
    const cx = (current.x + 0.5) * CELL_PIXELS;
    const cy = (current.y + 0.5) * CELL_PIXELS;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(current.dy, current.dx));
    ctx.fillStyle = 'rgba(34, 211, 238, 0.62)';
    roundedRect(ctx, -CELL_PIXELS / 2 + 2, -16, CELL_PIXELS - 4, 32, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const slide = ((timeSeconds * 46 + i * 18) % 54) - 27;
      const fade = 1 - Math.abs(slide) / 34;
      ctx.globalAlpha = Math.max(0.15, fade);
      ctx.beginPath();
      ctx.moveTo(slide - 6, -9);
      ctx.lineTo(slide + 4, 0);
      ctx.lineTo(slide - 6, 9);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
    ctx.restore();
  }
}

function drawFlood(ctx, state, view, timeSeconds) {
  const surfaceY = state.flood.surface * CELL_PIXELS;
  const bottomY = state.maze.rows * CELL_PIXELS;
  if (surfaceY >= bottomY) return;
  const leftX = Math.max(0, view.left * CELL_PIXELS);
  const rightX = Math.min(state.maze.cols * CELL_PIXELS, (view.right + 1) * CELL_PIXELS);
  const palette = DEPTHS[state.depthIndex].palette;
  const gradient = ctx.createLinearGradient(0, surfaceY, 0, bottomY);
  gradient.addColorStop(0, palette.water);
  gradient.addColorStop(1, palette.waterDeep);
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
  // Foam edge: churning white caps riding the surface, plus a second
  // slower swell line below it so the water reads as moving, not a wash.
  ctx.fillStyle = 'rgba(245, 252, 255, 0.92)';
  for (let px = leftX + 4; px <= rightX; px += 17) {
    const py = surfaceY + Math.sin(px * 0.045 + timeSeconds * 3.2) * 3.4;
    const r = 3.4 + Math.sin(px * 0.11 + timeSeconds * 5.1) * 1.5;
    ctx.beginPath();
    ctx.ellipse(px, py - 1, r * 1.7, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(190, 230, 255, 0.38)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let px = leftX; px <= rightX; px += 16) {
    const py = surfaceY + 15 + Math.sin(px * 0.03 - timeSeconds * 2.1) * 4.2;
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

// The keeper's wake: fading splash/dust drops along the path just walked.
function drawTrail(ctx, state) {
  for (const drop of state.trail || []) {
    const alpha = Math.max(0, Math.min(1, drop.life / 0.55));
    ctx.fillStyle = drop.wet
      ? `rgba(170, 225, 255, ${0.75 * alpha})`
      : `rgba(255, 240, 210, ${0.5 * alpha})`;
    ctx.beginPath();
    ctx.ellipse(drop.x * CELL_PIXELS, drop.y * CELL_PIXELS,
      4 + (1 - alpha) * 9, 2.4 + (1 - alpha) * 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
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

// Still-air cue, drawn in the world: dust motes hang almost motionless in
// the mouth of a dead-end corridor (everywhere else air moves), a soft
// shade pools in the dead-end cell, and faint echo rings breathe out of
// it. Stronger at one cell, a whisper at two — seen before you commit.
function drawDeadEndCue(ctx, state, timeSeconds) {
  const cue = state.deadEndCue;
  if (!cue || state.mode !== 'play') return;
  const strength = cue.dist === 1 ? 1 : 0.55;
  const cx = (cue.x + 0.5) * CELL_PIXELS;
  const cy = (cue.y + 0.5) * CELL_PIXELS;
  const shade = ctx.createRadialGradient(cx, cy, 4, cx, cy, CELL_PIXELS * 0.72);
  shade.addColorStop(0, `rgba(96, 64, 24, ${(0.20 * strength).toFixed(3)})`);
  shade.addColorStop(1, 'rgba(96, 64, 24, 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(cx - CELL_PIXELS, cy - CELL_PIXELS, CELL_PIXELS * 2, CELL_PIXELS * 2);
  // Echo rings expanding from the dead-end centre, fading as they grow.
  for (let ring = 0; ring < 2; ring += 1) {
    const phase = ((timeSeconds * 0.55 + ring * 0.5) % 1);
    ctx.strokeStyle = `rgba(120, 82, 32, ${((1 - phase) * 0.5 * strength).toFixed(3)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 6 + phase * 30, (6 + phase * 30) * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Dust motes in the dead-end cell and the corridor cell before it:
  // dark specks with a pale rim, drifting a pixel or two, no more.
  const cells = [[cue.x, cue.y], [cue.viaX, cue.viaY]];
  for (let c = 0; c < cells.length; c += 1) {
    const cellStrength = strength * (c === 0 ? 1 : 0.7);
    for (let i = 0; i < 11; i += 1) {
      const hash = ((cells[c][0] * 73856093) ^ (cells[c][1] * 19349663) ^ (i * 83492791)) >>> 0;
      const mx = cells[c][0] * CELL_PIXELS + 7 + (hash % 38)
        + Math.sin(timeSeconds * 0.7 + i * 1.7) * 1.8;
      const my = cells[c][1] * CELL_PIXELS + 7 + ((hash >> 6) % 38)
        + Math.cos(timeSeconds * 0.55 + i * 2.3) * 1.5;
      const twinkle = 0.65 + 0.35 * Math.sin(timeSeconds * 2.2 + i * 2.9);
      ctx.fillStyle = `rgba(255, 250, 230, ${(0.75 * cellStrength * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(110, 76, 34, ${(0.85 * cellStrength * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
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
  ctx.fillStyle = 'rgba(255, 248, 232, 0.95)';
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
  label(ctx, 'EXIT', arrowX, arrowY > ARENA.y + ARENA.height - 80 ? arrowY - 46 : arrowY + 46, 17, '#92400e', 'rgba(255, 194, 28, 0.95)', ARENA_BOUNDS);
}

function drawPrompt(ctx, state) {
  if (!state.prompt) return;
  const px = Math.max(ARENA.x + 270, Math.min(ARENA.x + ARENA.width - 270,
    ARENA.x + state.player.x * CELL_PIXELS - state.camera.x));
  // Prompt sits below the keeper when the valve/gate it names is above
  // them, so the pill never hides the object it is talking about.
  const targetAbove = (state.valve && !state.valve.used && state.valve.y + 0.5 < state.player.y - 0.4)
    || (state.gate && !state.gate.open && (state.gate.ay + state.gate.by) / 2 + 0.5 < state.player.y - 0.4)
    || (state.sluiceGate && !state.sluiceGate.open
      && (state.sluiceGate.ay + state.sluiceGate.by) / 2 + 0.5 < state.player.y - 0.4);
  const playerScreenY = ARENA.y + state.player.y * CELL_PIXELS - state.camera.y;
  const py = targetAbove
    ? Math.min(ARENA.y + ARENA.height - 34, playerScreenY + 78)
    : Math.max(ARENA.y + 34, playerScreenY - 82);
  label(ctx, state.prompt, px, py, 20, '#ffffff', 'rgba(11, 94, 110, 0.95)', ARENA_BOUNDS);
}

export function drawGame(ctx, state, timeSeconds) {
  const page = ctx.createLinearGradient(0, 0, 0, 720);
  page.addColorStop(0, COLORS.page);
  page.addColorStop(1, COLORS.pageDeep);
  ctx.fillStyle = page;
  ctx.fillRect(0, 0, 1280, 720);

  // Smooth sinusoidal shake — a thump, not jitter.
  const shakeX = state.shake > 0 ? Math.sin(timeSeconds * 72) * state.shake * 7 : 0;
  const shakeY = state.shake > 0 ? Math.cos(timeSeconds * 61) * state.shake * 5 : 0;
  const view = {
    left: Math.floor(state.camera.x / CELL_PIXELS) - 1,
    top: Math.floor(state.camera.y / CELL_PIXELS) - 1,
    right: Math.ceil((state.camera.x + ARENA.width) / CELL_PIXELS) + 1,
    bottom: Math.ceil((state.camera.y + ARENA.height) / CELL_PIXELS) + 1,
  };

  ctx.save();
  roundedRect(ctx, ARENA.x, ARENA.y, ARENA.width, ARENA.height, 14);
  ctx.clip();
  ctx.fillStyle = DEPTHS[state.depthIndex].palette.arena;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  ctx.save();
  ctx.translate(ARENA.x - state.camera.x + shakeX, ARENA.y - state.camera.y + shakeY);
  drawFloorsAndWalls(ctx, state, view);
  drawCurrents(ctx, state, timeSeconds);
  drawClickPath(ctx, state);
  drawFlood(ctx, state, view, timeSeconds);
  ctx.restore();

  // Lantern light is the oil gauge made visible, but the dusk is soft:
  // ambient light stays at or above ~62% and the pool never shrinks under
  // 170px, so gold exit, violet sentry and crimson keeper never go dark.
  const oilFraction = Math.max(0, Math.min(1, state.oil / 100));
  const dim = 0.04 + (1 - oilFraction) * 0.34; // 0.04 full -> 0.38 empty
  ctx.fillStyle = `rgba(30, 41, 82, ${dim.toFixed(3)})`;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  const playerScreenX = ARENA.x + state.player.x * CELL_PIXELS - state.camera.x;
  const playerScreenY = ARENA.y + state.player.y * CELL_PIXELS - state.camera.y;
  const lightRadius = 170 + state.oil * 2.2; // 170px empty -> 390px full
  const light = ctx.createRadialGradient(playerScreenX, playerScreenY, 10, playerScreenX, playerScreenY, lightRadius);
  light.addColorStop(0, `rgba(255, 196, 96, ${(0.16 + oilFraction * 0.26).toFixed(3)})`);
  light.addColorStop(1, 'rgba(255, 196, 96, 0)');
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = light;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  ctx.globalCompositeOperation = 'source-over';

  // Props and actors draw over the dusk, so every subject stays readable.
  ctx.save();
  ctx.translate(ARENA.x - state.camera.x + shakeX, ARENA.y - state.camera.y + shakeY);
  drawDeadEndCue(ctx, state, timeSeconds);
  drawKeyAndOil(ctx, state, timeSeconds);
  drawPearls(ctx, state, timeSeconds);
  drawValve(ctx, state, timeSeconds);
  drawGate(ctx, state);
  drawExitDoor(ctx, state, timeSeconds);
  drawTrail(ctx, state);
  drawSentries(ctx, state, timeSeconds);
  drawPlayer(ctx, state, timeSeconds);
  drawParticles(ctx, state.particles);
  ctx.restore();

  // Golden sweep when a depth changes: light washes across the arena as
  // the keeper climbs, with the new depth banner riding over it.
  if (state.transition > 0) {
    const progress = 1 - state.transition / 0.9;
    const sweepX = ARENA.x - 260 + progress * (ARENA.width + 520);
    const sweep = ctx.createLinearGradient(sweepX - 240, 0, sweepX + 240, 0);
    sweep.addColorStop(0, 'rgba(255, 214, 110, 0)');
    sweep.addColorStop(0.5, `rgba(255, 214, 110, ${(0.42 * Math.sin(progress * Math.PI)).toFixed(3)})`);
    sweep.addColorStop(1, 'rgba(255, 214, 110, 0)');
    ctx.fillStyle = sweep;
    ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  }

  // Flood warning strip when the water is close below the player.
  const rowsBelow = state.flood.surface - state.player.y;
  if (state.mode === 'play' && rowsBelow < 2.4 && rowsBelow > -0.4) {
    label(ctx, 'FLOOD RISING — MOVE UP!', ARENA.x + ARENA.width / 2, ARENA.y + ARENA.height - 34,
      22, '#ffffff', 'rgba(220, 38, 38, 0.94)', ARENA_BOUNDS);
  }
  if (state.submerged > 0.15) {
    label(ctx, `UNDER WATER! ${(2.5 - state.submerged).toFixed(1)}s`, ARENA.x + ARENA.width / 2,
      ARENA.y + 40, 24, '#ffffff', 'rgba(220, 38, 38, 0.94)', ARENA_BOUNDS);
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
  drawHintBar(ctx, state);
  drawDepthBanner(ctx, state, ARENA);
  if (state.mode === 'pause') drawPauseOverlay(ctx, ARENA);
  if (state.mode === 'win') drawWinScreen(ctx, state, timeSeconds);
}
