// Minimap: the parchment map that fills in as the keeper explores.
// Explored vs unexplored must read by VALUE and outline, not hue alone:
// unexplored parchment is pale with a faint diagonal hatch, explored
// corridors are warm cream inside a thick dark wall outline, and flooded
// explored cells get a bold blue fill with white hatch stripes. The golden
// exit is always marked; both gates (brass + cyan sluice), sentries,
// pearls and currents appear once seen.

import { COLORS, DEPTHS } from './config.js';
import { DIR_EAST, DIR_NORTH, DIR_SOUTH, DIR_WEST, cellIndex } from './maze.js';

export function drawMinimap(ctx, state, x, y, width, height, timeSeconds) {
  const { maze, explored } = state;
  const cell = Math.min(width / maze.cols, height / maze.rows);
  const mapWidth = cell * maze.cols;
  const mapHeight = cell * maze.rows;
  const originX = x + (width - mapWidth) / 2;
  const originY = y + (height - mapHeight) / 2;

  // Unexplored map is pale hatched parchment — never blue, so it cannot be
  // mistaken for flood water. Blue is reserved for the flood itself.
  ctx.fillStyle = '#e3c88f';
  ctx.fillRect(originX - 4, originY - 4, mapWidth + 8, mapHeight + 8);
  ctx.fillStyle = '#ead9ae';
  ctx.fillRect(originX, originY, mapWidth, mapHeight);
  // Faint diagonal hatch over the whole sheet; explored fills paint over
  // it, so hatch = "not yet walked" at a glance, even in greyscale.
  ctx.save();
  ctx.beginPath();
  ctx.rect(originX, originY, mapWidth, mapHeight);
  ctx.clip();
  ctx.strokeStyle = 'rgba(133, 102, 52, 0.30)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let hx = originX - mapHeight; hx < originX + mapWidth; hx += 7) {
    ctx.moveTo(hx, originY + mapHeight);
    ctx.lineTo(hx + mapHeight, originY);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(originX - 4, originY - 4, mapWidth + 8, mapHeight + 8);

  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (!explored[cellIndex(maze, cx, cy)]) continue;
      ctx.fillStyle = (cx + cy) % 2 === 0 ? '#fff6dc' : '#f9e3ac';
      ctx.fillRect(originX + cx * cell, originY + cy * cell, cell + 0.5, cell + 0.5);
    }
  }
  // Explored walls: thick, dark (this depth's wall-edge stone) so the
  // explored network carries a heavy outline against the pale hatch.
  ctx.strokeStyle = DEPTHS[state.depthIndex].palette.wallEdge;
  ctx.lineCap = 'square';
  ctx.lineWidth = Math.max(2.4, cell * 0.36);
  ctx.beginPath();
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (!explored[cellIndex(maze, cx, cy)]) continue;
      const bits = maze.walls[cellIndex(maze, cx, cy)];
      const px = originX + cx * cell;
      const py = originY + cy * cell;
      if (bits & DIR_NORTH) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (bits & DIR_SOUTH) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (bits & DIR_WEST) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (bits & DIR_EAST) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    }
  }
  ctx.stroke();

  ctx.lineCap = 'butt';
  // Frontier outline: every edge between explored and unexplored gets the
  // darkest stroke on the map, so the walked region's silhouette pops.
  ctx.strokeStyle = '#2f2113';
  ctx.lineWidth = Math.max(2.2, cell * 0.3);
  ctx.beginPath();
  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (!explored[cellIndex(maze, cx, cy)]) continue;
      const px = originX + cx * cell;
      const py = originY + cy * cell;
      const open = (nx, ny) => nx >= 0 && ny >= 0 && nx < maze.cols && ny < maze.rows
        && explored[cellIndex(maze, nx, ny)];
      if (!open(cx, cy - 1)) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (!open(cx, cy + 1)) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (!open(cx - 1, cy)) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (!open(cx + 1, cy)) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    }
  }
  ctx.stroke();

  // Flood on the map: explored cells under water get a deep blue fill with
  // white diagonal hatch stripes (pattern, not just colour), plus a heavy
  // surface line across the whole map.
  const floodTop = originY + Math.max(0, state.flood.surface) * cell;
  if (floodTop < originY + mapHeight) {
    const floodedRects = [];
    ctx.fillStyle = 'rgba(2, 116, 196, 0.72)';
    for (let cy = 0; cy < maze.rows; cy += 1) {
      if (cy + 1 <= state.flood.surface) continue;
      for (let cx = 0; cx < maze.cols; cx += 1) {
        if (!explored[cellIndex(maze, cx, cy)]) continue;
        const cellTop = Math.max(originY + cy * cell, floodTop);
        const h = originY + (cy + 1) * cell - cellTop + 0.5;
        ctx.fillRect(originX + cx * cell, cellTop, cell + 0.5, h);
        floodedRects.push([originX + cx * cell, cellTop, cell + 0.5, h]);
      }
    }
    if (floodedRects.length > 0) {
      ctx.save();
      ctx.beginPath();
      for (const [rx, ry, rw, rh] of floodedRects) ctx.rect(rx, ry, rw, rh);
      ctx.clip();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      for (let hx = originX - mapHeight; hx < originX + mapWidth; hx += 6) {
        ctx.moveTo(hx, originY + mapHeight);
        ctx.lineTo(hx + mapHeight, originY);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(originX, floodTop - 2.2, mapWidth, 1.6);
    ctx.fillStyle = '#075985';
    ctx.fillRect(originX, floodTop - 0.6, mapWidth, 3.4);
  }

  // Both shortcut gates, once either side has been explored: brass for
  // the key route, cyan for the valve sluice route, green once open.
  // A white under-stroke keeps each gate readable over walls and flood.
  const drawGateMark = (gate, closedColor) => {
    if (!gate || !(explored[cellIndex(maze, gate.ax, gate.ay)]
      || explored[cellIndex(maze, gate.bx, gate.by)])) return;
    const gx = originX + ((gate.ax + gate.bx) / 2 + 0.5) * cell;
    const gy = originY + ((gate.ay + gate.by) / 2 + 0.5) * cell;
    const dx = gate.ay === gate.by ? 0 : cell * 0.42;
    const dy = gate.ax === gate.bx ? 0 : cell * 0.42;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(gx - dx, gy - dy); ctx.lineTo(gx + dx, gy + dy); ctx.stroke();
    ctx.strokeStyle = gate.open ? '#16a34a' : closedColor;
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(gx - dx, gy - dy); ctx.lineTo(gx + dx, gy + dy); ctx.stroke();
    ctx.lineCap = 'butt';
  };
  drawGateMark(state.gate, COLORS.goldDark);
  drawGateMark(state.sluiceGate, '#0891b2');

  // Current channels you have found: small cyan arrows on the map.
  ctx.strokeStyle = '#0891b2';
  ctx.lineWidth = Math.max(1.6, cell * 0.16);
  ctx.lineCap = 'round';
  for (const current of state.currents || []) {
    if (!explored[cellIndex(maze, current.x, current.y)]) continue;
    const cxm = originX + (current.x + 0.5) * cell;
    const cym = originY + (current.y + 0.5) * cell;
    ctx.beginPath();
    ctx.moveTo(cxm - current.dx * cell * 0.3, cym - current.dy * cell * 0.3);
    ctx.lineTo(cxm + current.dx * cell * 0.3, cym + current.dy * cell * 0.3);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';

  const marker = (cellX, cellY, color, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(originX + (cellX + 0.5) * cell, originY + (cellY + 0.5) * cell, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  if (state.key.seen && !state.key.taken) marker(state.key.x, state.key.y, COLORS.gold, Math.max(3, cell * 0.3));
  if (state.valve.seen && !state.valve.used) marker(state.valve.x, state.valve.y, '#0891b2', Math.max(3, cell * 0.3));

  // Exit: always marked, gold with a white ring so it is findable at a glance.
  marker(state.exit.x, state.exit.y, COLORS.gold, Math.max(4.5, cell * 0.42));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(originX + (state.exit.x + 0.5) * cell, originY + (state.exit.y + 0.5) * cell,
    Math.max(4.5, cell * 0.42), 0, Math.PI * 2);
  ctx.stroke();

  // Tide sentries: violet dots once their cell is explored — the map warns
  // you where the patrols are, if you have been there to see them.
  for (const sentry of state.sentries) {
    if (explored[cellIndex(maze, sentry.cellX, sentry.cellY)]) {
      marker(sentry.x - 0.5, sentry.y - 0.5, COLORS.sentry, Math.max(3.4, cell * 0.34));
    }
  }
  for (const pearl of state.pearls) {
    if (!pearl.taken && explored[cellIndex(maze, pearl.x, pearl.y)]) {
      marker(pearl.x, pearl.y, '#ec4899', Math.max(2.6, cell * 0.26));
    }
  }

  // Player: pulsing crimson dot.
  const pulse = 1 + Math.sin(timeSeconds * 5) * 0.22;
  marker(state.player.x - 0.5, state.player.y - 0.5, COLORS.cloak, Math.max(4, cell * 0.38) * pulse);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(originX + state.player.x * cell, originY + state.player.y * cell,
    Math.max(4, cell * 0.38) * pulse, 0, Math.PI * 2);
  ctx.stroke();
}
