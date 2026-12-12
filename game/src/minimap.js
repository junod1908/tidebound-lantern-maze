// The parchment minimap: cells fill in as the lantern keeper explores.
// Unexplored cells stay dark; the golden exit is always marked, the brass
// key appears once seen, and the flood line creeps up from the bottom.

import { COLORS } from './config.js';
import { DIR_EAST, DIR_NORTH, DIR_SOUTH, DIR_WEST, cellIndex } from './maze.js';

export function drawMinimap(ctx, state, x, y, width, height, timeSeconds) {
  const { maze, explored } = state;
  const cell = Math.min(width / maze.cols, height / maze.rows);
  const mapWidth = cell * maze.cols;
  const mapHeight = cell * maze.rows;
  const originX = x + (width - mapWidth) / 2;
  const originY = y + (height - mapHeight) / 2;

  // Unexplored map is near-black parchment — never blue, so it cannot be
  // mistaken for flood water. Blue is reserved for the flood itself.
  ctx.fillStyle = '#0d0b08';
  ctx.fillRect(originX - 4, originY - 4, mapWidth + 8, mapHeight + 8);
  ctx.fillStyle = '#161209';
  ctx.fillRect(originX, originY, mapWidth, mapHeight);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(originX - 4, originY - 4, mapWidth + 8, mapHeight + 8);

  for (let cy = 0; cy < maze.rows; cy += 1) {
    for (let cx = 0; cx < maze.cols; cx += 1) {
      if (!explored[cellIndex(maze, cx, cy)]) continue;
      ctx.fillStyle = (cx + cy) % 2 === 0 ? '#e3cd9c' : '#d8bf8d';
      ctx.fillRect(originX + cx * cell, originY + cy * cell, cell + 0.5, cell + 0.5);
    }
  }
  // Explored walls as teal strokes.
  ctx.strokeStyle = '#14505c';
  ctx.lineWidth = Math.max(1.6, cell * 0.22);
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

  // Flood on the map: only explored cells that are actually under water get
  // a blue tint, plus one bright surface line across the whole map.
  const floodTop = originY + Math.max(0, state.flood.surface) * cell;
  if (floodTop < originY + mapHeight) {
    ctx.fillStyle = 'rgba(30, 120, 210, 0.45)';
    for (let cy = 0; cy < maze.rows; cy += 1) {
      if (cy + 1 <= state.flood.surface) continue;
      for (let cx = 0; cx < maze.cols; cx += 1) {
        if (!explored[cellIndex(maze, cx, cy)]) continue;
        const cellTop = Math.max(originY + cy * cell, floodTop);
        ctx.fillRect(originX + cx * cell, cellTop, cell + 0.5,
          originY + (cy + 1) * cell - cellTop + 0.5);
      }
    }
    ctx.fillStyle = '#57b6ff';
    ctx.fillRect(originX, floodTop - 1, mapWidth, 2.5);
  }

  // Shortcut gate, once either side has been explored.
  if (state.gate && (explored[cellIndex(maze, state.gate.ax, state.gate.ay)]
    || explored[cellIndex(maze, state.gate.bx, state.gate.by)])) {
    ctx.strokeStyle = state.gate.open ? '#7dd87d' : COLORS.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(originX + ((state.gate.ax + state.gate.bx) / 2 + 0.5) * cell,
      originY + ((state.gate.ay + state.gate.by) / 2 + 0.5) * cell);
    ctx.lineTo(originX + ((state.gate.ax + state.gate.bx) / 2 + 0.5) * cell + (state.gate.ay === state.gate.by ? 0 : cell * 0.7),
      originY + ((state.gate.ay + state.gate.by) / 2 + 0.5) * cell + (state.gate.ax === state.gate.bx ? 0 : cell * 0.7));
    ctx.stroke();
  }

  const marker = (cellX, cellY, color, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(originX + (cellX + 0.5) * cell, originY + (cellY + 0.5) * cell, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  if (state.key.seen && !state.key.taken) marker(state.key.x, state.key.y, COLORS.gold, Math.max(3, cell * 0.3));
  if (state.valve.seen && !state.valve.used) marker(state.valve.x, state.valve.y, '#57d7ff', Math.max(3, cell * 0.3));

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
      marker(pearl.x, pearl.y, '#ffb7dd', Math.max(2.6, cell * 0.26));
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
