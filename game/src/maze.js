// Maze generation (seeded recursive backtracker + a little braiding so there
// is more than one route), breadth-first distances/paths, dead-end finding,
// shortcut-gate placement and wall geometry for collision.

import { randomInt, shuffleInPlace } from './rng.js';

export const DIR_NORTH = 1;
export const DIR_EAST = 2;
export const DIR_SOUTH = 4;
export const DIR_WEST = 8;

export const DIRECTIONS = [
  { dx: 0, dy: -1, bit: DIR_NORTH, opposite: DIR_SOUTH },
  { dx: 1, dy: 0, bit: DIR_EAST, opposite: DIR_WEST },
  { dx: 0, dy: 1, bit: DIR_SOUTH, opposite: DIR_NORTH },
  { dx: -1, dy: 0, bit: DIR_WEST, opposite: DIR_EAST },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function insideMaze(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function generateMaze(cols, rows, rng, braidChance = 0.16) {
  const walls = new Uint8Array(cols * rows).fill(15);
  const visited = new Uint8Array(cols * rows);
  const maze = { cols, rows, walls };
  const stack = [{ x: 0, y: 0 }];
  visited[0] = 1;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRECTIONS.filter((dir) => {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      return insideMaze(maze, nx, ny) && !visited[cellIndex(maze, nx, ny)];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[randomInt(rng, options.length)];
    const nx = current.x + dir.dx;
    const ny = current.y + dir.dy;
    walls[cellIndex(maze, current.x, current.y)] &= ~dir.bit;
    walls[cellIndex(maze, nx, ny)] &= ~dir.opposite;
    visited[cellIndex(maze, nx, ny)] = 1;
    stack.push({ x: nx, y: ny });
  }
  // Braid: knock through some dead-end walls so wrong turns can loop back
  // instead of always forcing a full backtrack.
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (cellDegree(maze, x, y) !== 1 || rng() > braidChance) continue;
      const closed = DIRECTIONS.filter((dir) => {
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        return insideMaze(maze, nx, ny) && (walls[cellIndex(maze, x, y)] & dir.bit);
      });
      if (closed.length === 0) continue;
      const dir = closed[randomInt(rng, closed.length)];
      walls[cellIndex(maze, x, y)] &= ~dir.bit;
      walls[cellIndex(maze, x + dir.dx, y + dir.dy)] &= ~dir.opposite;
    }
  }
  return maze;
}

export function cellDegree(maze, x, y) {
  const bits = maze.walls[cellIndex(maze, x, y)];
  let degree = 0;
  for (const dir of DIRECTIONS) if (!(bits & dir.bit)) degree += 1;
  return degree;
}

function gateConnects(gate, x, y, nx, ny) {
  if (!gate || !gate.open) return false;
  return (
    (gate.ax === x && gate.ay === y && gate.bx === nx && gate.by === ny) ||
    (gate.bx === x && gate.by === y && gate.ax === nx && gate.ay === ny)
  );
}

export function openNeighbours(maze, x, y, gate = null) {
  const bits = maze.walls[cellIndex(maze, x, y)];
  const result = [];
  for (const dir of DIRECTIONS) {
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (!insideMaze(maze, nx, ny)) continue;
    if (!(bits & dir.bit) || gateConnects(gate, x, y, nx, ny)) result.push({ x: nx, y: ny });
  }
  return result;
}

export function bfsDistances(maze, startX, startY, gate = null) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [{ x: startX, y: startY }];
  dist[cellIndex(maze, startX, startY)] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    const d = dist[cellIndex(maze, current.x, current.y)];
    for (const next of openNeighbours(maze, current.x, current.y, gate)) {
      if (dist[cellIndex(maze, next.x, next.y)] === -1) {
        dist[cellIndex(maze, next.x, next.y)] = d + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

export function bfsPath(maze, startX, startY, goalX, goalY, gate = null) {
  if (startX === goalX && startY === goalY) return [{ x: startX, y: startY }];
  const prev = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [{ x: startX, y: startY }];
  prev[cellIndex(maze, startX, startY)] = -1;
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    for (const next of openNeighbours(maze, current.x, current.y, gate)) {
      const idx = cellIndex(maze, next.x, next.y);
      if (prev[idx] !== -2) continue;
      prev[idx] = cellIndex(maze, current.x, current.y);
      if (next.x === goalX && next.y === goalY) {
        const path = [];
        let cursor = idx;
        while (cursor !== -1) {
          path.push({ x: cursor % maze.cols, y: Math.floor(cursor / maze.cols) });
          cursor = prev[cursor];
        }
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return [];
}

export function deadEndCells(maze) {
  const result = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (cellDegree(maze, x, y) === 1) result.push({ x, y });
    }
  }
  return result;
}

// The keeper starts low in the maze and escapes UP: the flood rises from
// below, so the golden exit always sits in the top third, dry until the very
// end, and the compass never points down into the water. The exit is the
// farthest top-third cell from the start by walking distance, so every depth
// is still a real trek. Always solvable: the backtracker connects every cell.
export function chooseStartAndExit(maze, rng) {
  const band = Math.max(2, Math.floor(maze.rows / 3));
  const start = {
    x: randomInt(rng, maze.cols),
    y: maze.rows - band + randomInt(rng, band),
  };
  const dist = bfsDistances(maze, start.x, start.y);
  let exit = start;
  let best = -1;
  for (let y = 0; y < band; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const d = dist[cellIndex(maze, x, y)];
      if (d > best) {
        best = d;
        exit = { x, y };
      }
    }
  }
  return { start, exit, routeLength: best };
}

// The brass gate sits in a wall whose two sides are far apart on foot, so
// unlocking it is a genuine shortcut; the long way round stays open.
export function placeShortcutGate(maze, rng, start, exit) {
  const fromStart = bfsDistances(maze, start.x, start.y);
  const fromExit = bfsDistances(maze, exit.x, exit.y);
  const direct = fromStart[cellIndex(maze, exit.x, exit.y)];
  const candidates = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      for (const dir of [DIRECTIONS[1], DIRECTIONS[2]]) { // east, south
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        if (!insideMaze(maze, nx, ny)) continue;
        if (!(maze.walls[cellIndex(maze, x, y)] & dir.bit)) continue;
        const viaGate = Math.min(
          fromStart[cellIndex(maze, x, y)] + 1 + fromExit[cellIndex(maze, nx, ny)],
          fromStart[cellIndex(maze, nx, ny)] + 1 + fromExit[cellIndex(maze, x, y)],
        );
        const saving = direct - viaGate;
        if (saving >= 6) candidates.push({ ax: x, ay: y, bx: nx, by: ny, saving });
      }
    }
  }
  if (candidates.length === 0) return null;
  // Prefer a solid but not route-deleting shortcut (about a fifth of the
  // walk), so the key detour is tempting without making the long way silly.
  const targetSaving = direct * 0.22;
  shuffleInPlace(rng, candidates);
  candidates.sort((a, b) => Math.abs(a.saving - targetSaving) - Math.abs(b.saving - targetSaving));
  const chosen = candidates[0];
  return { ax: chosen.ax, ay: chosen.ay, bx: chosen.bx, by: chosen.by, open: false, saving: chosen.saving };
}

const WALL_HALF = 0.075;

// Wall rectangles (in cell units) around a cell, for circle collision. A
// closed gate keeps its wall; an open gate removes that one segment.
export function wallRectsNear(maze, centreX, centreY, gate = null) {
  const rects = [];
  for (let y = centreY - 1; y <= centreY + 1; y += 1) {
    for (let x = centreX - 1; x <= centreX + 1; x += 1) {
      if (!insideMaze(maze, x, y)) continue;
      const bits = maze.walls[cellIndex(maze, x, y)];
      if ((bits & DIR_NORTH) && !gateConnects(gate, x, y, x, y - 1)) {
        rects.push({ x: x - WALL_HALF, y: y - WALL_HALF, w: 1 + WALL_HALF * 2, h: WALL_HALF * 2 });
      }
      if ((bits & DIR_SOUTH) && !gateConnects(gate, x, y, x, y + 1)) {
        rects.push({ x: x - WALL_HALF, y: y + 1 - WALL_HALF, w: 1 + WALL_HALF * 2, h: WALL_HALF * 2 });
      }
      if ((bits & DIR_WEST) && !gateConnects(gate, x, y, x - 1, y)) {
        rects.push({ x: x - WALL_HALF, y: y - WALL_HALF, w: WALL_HALF * 2, h: 1 + WALL_HALF * 2 });
      }
      if ((bits & DIR_EAST) && !gateConnects(gate, x, y, x + 1, y)) {
        rects.push({ x: x + 1 - WALL_HALF, y: y - WALL_HALF, w: WALL_HALF * 2, h: 1 + WALL_HALF * 2 });
      }
    }
  }
  return rects;
}

export function circleHitsRects(px, py, radius, rects) {
  for (const rect of rects) {
    const nearestX = Math.max(rect.x, Math.min(px, rect.x + rect.w));
    const nearestY = Math.max(rect.y, Math.min(py, rect.y + rect.h));
    const dx = px - nearestX;
    const dy = py - nearestY;
    if (dx * dx + dy * dy < radius * radius) return true;
  }
  return false;
}
