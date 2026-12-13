// Pickups: placement of the brass key, sluice valve, oil bottles and pearls.
// Placement of the brass key, the sluice valve, lantern-oil bottles and
// tide pearls (optional treasure tucked into dead ends and far corners).
// Key and valve hide in far dead ends, so detouring for them is a real
// risk/reward choice against the rising flood; oil bottles reward exploring.

import { bfsDistances, cellIndex, deadEndCells } from './maze.js';
import { shuffleInPlace } from './rng.js';

function sameCell(a, b) {
  return a && b && a.x === b.x && a.y === b.y;
}

export function placePickups(maze, rng, start, exit, pearlCount = 4) {
  const fromStart = bfsDistances(maze, start.x, start.y);
  const deadEnds = deadEndCells(maze)
    .filter((cell) => !sameCell(cell, start) && !sameCell(cell, exit))
    .sort((a, b) => fromStart[cellIndex(maze, b.x, b.y)] - fromStart[cellIndex(maze, a.x, a.y)]);

  // Key: a far dead end. Valve: another far dead end, preferably far from the
  // key as well so the two detours pull in different directions.
  const keyCell = deadEnds.length > 0 ? deadEnds[0] : { x: exit.x, y: exit.y };
  let valveCell = null;
  let bestValveScore = -1;
  for (const cell of deadEnds.slice(1, 14)) {
    const score = Math.abs(cell.x - keyCell.x) + Math.abs(cell.y - keyCell.y)
      + fromStart[cellIndex(maze, cell.x, cell.y)] * 0.35;
    if (score > bestValveScore) {
      bestValveScore = score;
      valveCell = cell;
    }
  }
  if (!valveCell) valveCell = deadEnds[1] || { x: start.x, y: start.y };

  // Oil bottles: spread over remaining dead ends and far cells, spaced apart.
  const bottleTarget = 5 + Math.floor(maze.cols / 9);
  const pool = shuffleInPlace(rng, deadEnds.slice(2).concat(
    Array.from({ length: maze.cols * maze.rows }, (_, i) => ({
      x: i % maze.cols,
      y: Math.floor(i / maze.cols),
    })).filter((cell) => fromStart[cellIndex(maze, cell.x, cell.y)] > 8),
  ));
  const oils = [];
  for (const cell of pool) {
    if (oils.length >= bottleTarget) break;
    if (sameCell(cell, keyCell) || sameCell(cell, valveCell) || sameCell(cell, exit)) continue;
    if (oils.some((oil) => Math.abs(oil.x - cell.x) + Math.abs(oil.y - cell.y) < 5)) continue;
    oils.push({ x: cell.x, y: cell.y, taken: false });
  }

  // Tide pearls: remaining dead ends first, then far cells, spaced apart and
  // never on top of the key, valve, exit or an oil bottle.
  const pearlPool = deadEnds.slice(2).concat(shuffleInPlace(rng,
    Array.from({ length: maze.cols * maze.rows }, (_, i) => ({
      x: i % maze.cols,
      y: Math.floor(i / maze.cols),
    })).filter((cell) => fromStart[cellIndex(maze, cell.x, cell.y)] > 10)));
  const pearls = [];
  for (const cell of pearlPool) {
    if (pearls.length >= pearlCount) break;
    if (sameCell(cell, keyCell) || sameCell(cell, valveCell) || sameCell(cell, exit)) continue;
    if (oils.some((oil) => sameCell(oil, cell))) continue;
    if (pearls.some((pearl) => Math.abs(pearl.x - cell.x) + Math.abs(pearl.y - cell.y) < 4)) continue;
    pearls.push({ x: cell.x, y: cell.y, taken: false });
  }

  return {
    key: { x: keyCell.x, y: keyCell.y, taken: false, seen: false },
    valve: { x: valveCell.x, y: valveCell.y, used: false, seen: false },
    oils,
    pearls,
  };
}
