// Sentries: violet tide-crabs that patrol, then hunt up close from Depth 3.
// Tide sentries patrol the corridors on real maze
// routes. They are the run's moving hazard — contact steals lantern oil,
// adds time and knocks the keeper back — so a corridor is never just a
// corridor: you time your crossing, sprint past, or take the long way round.
// Each sentry walks breadth-first paths between patrol cells, so it never
// crosses a wall and its route is always a route the keeper could take.

import { bfsDistances, bfsPath, cellIndex } from './maze.js';
import { createRng, randomInt, shuffleInPlace } from './rng.js';

// Spawn `count` sentries on cells well away from the entrance and each other,
// never on the exit/key/valve cells. Deterministic for a given seed.
export function placeSentries(maze, rng, start, exit, count, speed, avoidCells = []) {
  const fromStart = bfsDistances(maze, start.x, start.y);
  const avoid = new Set(avoidCells.map((c) => cellIndex(maze, c.x, c.y)));
  avoid.add(cellIndex(maze, start.x, start.y));
  avoid.add(cellIndex(maze, exit.x, exit.y));
  const pool = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const d = fromStart[cellIndex(maze, x, y)];
      if (d >= 9 && !avoid.has(cellIndex(maze, x, y))) pool.push({ x, y, d });
    }
  }
  shuffleInPlace(rng, pool);
  // Prefer the middle band of the maze: sentries guard the routes you must
  // actually walk, not the far corners you may never visit.
  pool.sort((a, b) => Math.abs(a.d - 20) - Math.abs(b.d - 20));
  const sentries = [];
  for (const cell of pool) {
    if (sentries.length >= count) break;
    if (sentries.some((s) => Math.abs(s.homeX - cell.x) + Math.abs(s.homeY - cell.y) < 7)) continue;
    sentries.push({
      x: cell.x + 0.5,
      y: cell.y + 0.5,
      homeX: cell.x,
      homeY: cell.y,
      cellX: cell.x,
      cellY: cell.y,
      path: [],
      speed: speed * (0.9 + rng() * 0.25),
      facing: 1,
      legPhase: rng() * Math.PI * 2,
      rng: createRng((cell.x * 73856093) ^ (cell.y * 19349663) ^ 0x5e17),
      stun: 0, // brief pause after a successful steal, so escape is possible
      hunting: false, // depth 3+: locked onto the keeper, repaths to them
      repath: 0,
    });
  }
  return sentries;
}

function choosePatrolTarget(sentry, maze, gate) {
  const dist = bfsDistances(maze, sentry.cellX, sentry.cellY, gate);
  const options = [];
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const d = dist[cellIndex(maze, x, y)];
      if (d >= 5 && d <= 11) options.push({ x, y });
    }
  }
  if (options.length === 0) return;
  const target = options[randomInt(sentry.rng, options.length)];
  sentry.path = bfsPath(maze, sentry.cellX, sentry.cellY, target.x, target.y, gate).slice(1);
}

// Advance every sentry. Patrols walk between random corridor cells; on
// hunting depths a sentry within `huntRadius` corridor-steps of the keeper
// locks on instead — it repaths to the keeper's cell twice a second and
// scuttles faster until the keeper breaks away beyond the radius. Contact
// is judged by the caller so penalties live in one place.
export function updateSentries(sentries, maze, gate, dt, player = null, huntRadius = 0, huntSpeed = 1) {
  for (const sentry of sentries) {
    sentry.legPhase += dt * (sentry.hunting ? 16 : 11);
    if (sentry.stun > 0) {
      sentry.stun -= dt;
      sentry.hunting = false;
      continue;
    }
    if (huntRadius > 0 && player) {
      sentry.repath -= dt;
      if (sentry.repath <= 0) {
        sentry.repath = 0.45;
        const dist = bfsDistances(maze, sentry.cellX, sentry.cellY, gate);
        const keeperDist = dist[cellIndex(maze, player.cellX, player.cellY)];
        sentry.hunting = keeperDist >= 0 && keeperDist <= huntRadius;
        if (sentry.hunting) {
          sentry.path = bfsPath(maze, sentry.cellX, sentry.cellY,
            player.cellX, player.cellY, gate).slice(1);
        }
      }
    } else {
      sentry.hunting = false;
    }
    if (sentry.path.length === 0 && !sentry.hunting) choosePatrolTarget(sentry, maze, gate);
    if (sentry.path.length === 0) continue;
    const target = sentry.path[0];
    const dx = target.x + 0.5 - sentry.x;
    const dy = target.y + 0.5 - sentry.y;
    const dist = Math.hypot(dx, dy);
    const step = sentry.speed * (sentry.hunting ? huntSpeed : 1) * dt;
    if (dist <= Math.max(step, 0.05)) {
      sentry.x = target.x + 0.5;
      sentry.y = target.y + 0.5;
      sentry.path.shift();
    } else {
      sentry.x += (dx / dist) * step;
      sentry.y += (dy / dist) * step;
      if (Math.abs(dx) > 0.05) sentry.facing = dx > 0 ? 1 : -1;
    }
    sentry.cellX = Math.floor(sentry.x);
    sentry.cellY = Math.floor(sentry.y);
  }
}
