// Currents: sluice channels from Depth 2 that shove the keeper sideways.
// Current channels: stretches of corridor where sluice water
// runs hard one way. Standing in a channel shoves the keeper along it —
// sprinting beats the push, walking against it is slow, and sometimes the
// fast route is to let the current carry you past a sentry. Channels sit on
// through-corridors (never dead ends, the entrance or the exit), spaced
// apart, and always flow through an open passage.

import { cellDegree, cellIndex, openNeighbours } from './maze.js';
import { shuffleInPlace } from './rng.js';

export function placeCurrents(maze, rng, start, exit, count, avoidCells = []) {
  const currents = [];
  if (count <= 0) return currents;
  const avoid = new Set(avoidCells.map((c) => cellIndex(maze, c.x, c.y)));
  avoid.add(cellIndex(maze, start.x, start.y));
  avoid.add(cellIndex(maze, exit.x, exit.y));
  const pool = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (avoid.has(cellIndex(maze, x, y))) continue;
      if (cellDegree(maze, x, y) < 2) continue;
      if (Math.abs(x - start.x) + Math.abs(y - start.y) < 4) continue;
      pool.push({ x, y });
    }
  }
  shuffleInPlace(rng, pool);
  for (const cell of pool) {
    if (currents.length >= count) break;
    if (currents.some((c) => Math.abs(c.x - cell.x) + Math.abs(c.y - cell.y) < 4)) continue;
    const neighbours = openNeighbours(maze, cell.x, cell.y);
    if (neighbours.length === 0) continue;
    const target = neighbours[Math.floor(rng() * neighbours.length)];
    currents.push({ x: cell.x, y: cell.y, dx: target.x - cell.x, dy: target.y - cell.y });
  }
  return currents;
}

// The current acting on a cell, or null. Lookup map built once per depth.
export function currentLookup(maze, currents) {
  const map = new Map();
  for (const current of currents) map.set(cellIndex(maze, current.x, current.y), current);
  return map;
}
